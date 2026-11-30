"""
Classical & Ensemble Machine Learning Training Pipeline
Trains 5 distinct ML architectures on TF-IDF + Structural Meta-Features:
1. Naive Bayes (ComplementNB) - Probabilistic Baseline
2. Logistic Regression (L2-Regularized) - Linear Baseline
3. Linear SVM (Calibrated LinearSVC) - Max-Margin Hyperplane Classifier
4. Random Forest (Bagged Tree Ensemble) - Non-Linear High-Speed Filter
5. Gradient Boosting (HistGradientBoosting + LSA SVD) - Boosted Decision Trees
"""

import os
import time
import argparse
import joblib
import numpy as np
import pandas as pd
from scipy.sparse import hstack, csr_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.naive_bayes import ComplementNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix
)

DATA_PROCESSED_DIR = os.path.join("data", "processed")
SAVED_MODELS_DIR = "saved_models"

MODEL_PATHS = {
    "nb": os.path.join(SAVED_MODELS_DIR, "naive_bayes_pipeline.joblib"),
    "lr": os.path.join(SAVED_MODELS_DIR, "logistic_regression_pipeline.joblib"),
    "svm": os.path.join(SAVED_MODELS_DIR, "linear_svm_pipeline.joblib"),
    "rf": os.path.join(SAVED_MODELS_DIR, "random_forest_pipeline.joblib"),
    "gb": os.path.join(SAVED_MODELS_DIR, "gradient_boosting_pipeline.joblib"),
}

URGENCY_KEYWORDS = [
    "urgent", "immediately", "immediate", "suspended", "lock", "locked",
    "unauthorized", "verify", "action required", "compromised", "security alert",
    "password", "expire", "expiration", "terminate", "risk", "attention",
    "bank", "account", "invoice", "wire", "transfer", "confirm", "click"
]


def extract_meta_features(texts):
    """
    Extracts 9 numerical structural & psychological metadata cues from raw email text:
    - Character count
    - Word count
    - Average word length
    - Uppercase character ratio
    - Exclamation mark count
    - Question mark count
    - Digit count
    - URL token count ([URL] or http/https links)
    - Urgency & credential cue count
    """
    feats = []
    for text in texts:
        t = str(text)
        length = len(t)
        words = t.split()
        num_words = max(1, len(words))

        avg_word_len = length / num_words
        upper_ratio = sum(1 for c in t if c.isupper()) / max(1, length)
        exclamation_count = t.count("!")
        question_count = t.count("?")
        digit_count = sum(1 for c in t if c.isdigit())
        url_token_count = (
            t.count("[URL]") + t.count("[url]") + t.count("http://") + t.count("https://") + t.count("www.")
        )

        lower_t = t.lower()
        urgency_count = sum(1 for kw in URGENCY_KEYWORDS if kw in lower_t)

        feats.append([
            length,
            num_words,
            avg_word_len,
            upper_ratio,
            exclamation_count,
            question_count,
            digit_count,
            url_token_count,
            urgency_count,
        ])
    return np.array(feats, dtype=np.float32)


class PhishingRFModel:
    """
    Unified sparse TF-IDF + standardized meta-feature wrapper used by
    Random Forest, Logistic Regression, Linear SVM, and Naive Bayes.
    """
    def __init__(self, tfidf_vectorizer, meta_scaler_mean, meta_scaler_std, rf_model, non_negative=False, meta_min=None, meta_max=None):
        self.vectorizer = tfidf_vectorizer
        self.meta_mean = meta_scaler_mean
        self.meta_std = meta_scaler_std
        self.rf = rf_model
        self.non_negative = non_negative
        self.meta_min = meta_min
        self.meta_max = meta_max

    def featurize(self, texts):
        X_tfidf = self.vectorizer.transform(texts)
        X_meta = extract_meta_features(texts)
        if getattr(self, "non_negative", False) and self.meta_min is not None:
            X_meta_norm = np.clip((X_meta - self.meta_min) / (self.meta_max - self.meta_min + 1e-7), 0.0, 5.0)
        else:
            X_meta_norm = (X_meta - self.meta_mean) / (self.meta_std + 1e-7)
        return hstack([X_tfidf, csr_matrix(X_meta_norm)])

    def predict_proba(self, texts):
        X = self.featurize(texts)
        return self.rf.predict_proba(X)

    def predict(self, texts):
        X = self.featurize(texts)
        return self.rf.predict(X)


class PhishingGBDTModel:
    """
    Dense LSA (TruncatedSVD on TF-IDF) + standardized meta-feature wrapper
    for Histogram Gradient Boosted Decision Trees (HistGradientBoostingClassifier).
    """
    def __init__(self, tfidf_vectorizer, svd_model, meta_scaler_mean, meta_scaler_std, gb_model):
        self.vectorizer = tfidf_vectorizer
        self.svd = svd_model
        self.meta_mean = meta_scaler_mean
        self.meta_std = meta_scaler_std
        self.gb = gb_model

    def featurize(self, texts):
        X_tfidf = self.vectorizer.transform(texts)
        X_svd = self.svd.transform(X_tfidf)
        X_meta = extract_meta_features(texts)
        X_meta_norm = (X_meta - self.meta_mean) / (self.meta_std + 1e-7)
        return np.hstack([X_svd, X_meta_norm])

    def predict_proba(self, texts):
        X = self.featurize(texts)
        return self.gb.predict_proba(X)

    def predict(self, texts):
        X = self.featurize(texts)
        return self.gb.predict(X)


def _evaluate_and_save(name, model_id, estimator, wrapper_obj, X_test_feat, y_test, train_duration, cv_f1=None):
    filepath = MODEL_PATHS[model_id]
    start_infer = time.time()
    y_pred_proba = estimator.predict_proba(X_test_feat)[:, 1]
    total_infer_time = time.time() - start_infer
    y_pred = (y_pred_proba >= 0.5).astype(int)

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    roc_auc = roc_auc_score(y_test, y_pred_proba)
    cm = confusion_matrix(y_test, y_pred)
    latency_ms = (total_infer_time / len(y_test)) * 1000

    joblib.dump(wrapper_obj, filepath)
    model_size_mb = os.path.getsize(filepath) / (1024 * 1024)

    print(f"--- {name.upper()} TEST METRICS ---")
    if cv_f1 is not None:
        print(f"5-Fold CV F1:    {cv_f1*100:.2f}%")
    print(f"Test Accuracy:   {acc*100:.2f}%")
    print(f"Precision:       {prec*100:.2f}%")
    print(f"Recall:          {rec*100:.2f}%")
    print(f"F1-Score:        {f1*100:.2f}%")
    print(f"ROC-AUC:         {roc_auc:.4f}")
    print(f"Avg Latency:     {latency_ms:.3f} ms / email")
    print(f"Saved Pipeline:  {filepath} ({model_size_mb:.2f} MB)\n")

    return {
        "model_id": model_id,
        "model": name,
        "cv_f1": float(cv_f1) if cv_f1 is not None else float(f1),
        "accuracy": float(acc),
        "precision": float(prec),
        "recall": float(rec),
        "f1_score": float(f1),
        "roc_auc": float(roc_auc),
        "latency_ms": float(latency_ms),
        "model_size_mb": float(model_size_mb),
        "train_time_sec": float(train_duration),
        "confusion_matrix": cm.tolist(),
    }


def train_classical_suite(max_features=15000, random_state=42, selected_models=None):
    """
    Trains Naive Bayes, Logistic Regression, Linear SVM, Random Forest, and Gradient Boosting
    using strictly train-fitted TF-IDF and meta-feature scalers.
    """
    os.makedirs(SAVED_MODELS_DIR, exist_ok=True)
    if selected_models is None:
        selected_models = ["nb", "lr", "svm", "rf", "gb"]

    train_path = os.path.join(DATA_PROCESSED_DIR, "train.csv")
    test_path = os.path.join(DATA_PROCESSED_DIR, "test.csv")
    if not os.path.exists(train_path) or not os.path.exists(test_path):
        raise FileNotFoundError("Processed datasets not found. Run prepare_data.py first.")

    print("[+] Loading multi-corpus train and test splits...")
    train_df = pd.read_csv(train_path)
    test_df = pd.read_csv(test_path)

    train_texts = train_df["FullText"].fillna("").tolist()
    y_train = train_df["Label"].values
    test_texts = test_df["FullText"].fillna("").tolist()
    y_test = test_df["Label"].values

    print(f"    Training samples: {len(train_texts):,}")
    print(f"    Test samples:     {len(test_texts):,}")

    # 1. Fit TF-IDF strictly on training texts
    print(f"\n[+] Fitting TF-IDF Vectorizer (n-grams (1,2), max_features={max_features:,})...")
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        sublinear_tf=True,
        max_features=max_features,
        min_df=2,
        max_df=0.95,
        stop_words="english",
    )
    X_train_tfidf = vectorizer.fit_transform(train_texts)
    X_test_tfidf = vectorizer.transform(test_texts)

    # 2. Extract & Standardize Meta-Features (strictly fitted on training data)
    print("[+] Extracting 9 structural & urgency meta-features...")
    X_train_meta = extract_meta_features(train_texts)
    meta_mean = np.mean(X_train_meta, axis=0)
    meta_std = np.std(X_train_meta, axis=0)
    meta_min = np.min(X_train_meta, axis=0)
    meta_max = np.max(X_train_meta, axis=0)

    X_train_meta_norm = (X_train_meta - meta_mean) / (meta_std + 1e-7)
    X_test_meta = extract_meta_features(test_texts)
    X_test_meta_norm = (X_test_meta - meta_mean) / (meta_std + 1e-7)

    # Non-negative meta features for ComplementNB
    X_train_meta_pos = np.clip((X_train_meta - meta_min) / (meta_max - meta_min + 1e-7), 0.0, 5.0)
    X_test_meta_pos = np.clip((X_test_meta - meta_min) / (meta_max - meta_min + 1e-7), 0.0, 5.0)

    X_train_all = hstack([X_train_tfidf, csr_matrix(X_train_meta_norm)])
    X_test_all = hstack([X_test_tfidf, csr_matrix(X_test_meta_norm)])

    X_train_pos = hstack([X_train_tfidf, csr_matrix(X_train_meta_pos)])
    X_test_pos = hstack([X_test_tfidf, csr_matrix(X_test_meta_pos)])

    print(f"    Combined sparse feature matrix shape: {X_train_all.shape}\n")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=random_state)
    results = {}

    # MODEL 1: Complement Naive Bayes
    if "nb" in selected_models:
        print("[+] Training Model 1/5: Complement Naive Bayes (Probabilistic Baseline)...")
        t0 = time.time()
        nb = ComplementNB(alpha=0.5)
        cv_scores = cross_val_score(nb, X_train_pos, y_train, cv=cv, scoring="f1", n_jobs=-1)
        nb.fit(X_train_pos, y_train)
        dur = time.time() - t0
        wrapper = PhishingRFModel(
            vectorizer, meta_mean, meta_std, nb, non_negative=True, meta_min=meta_min, meta_max=meta_max
        )
        results["nb"] = _evaluate_and_save(
            "Naive Bayes (ComplementNB)", "nb", nb, wrapper, X_test_pos, y_test, dur, cv_f1=np.mean(cv_scores)
        )

    # MODEL 2: Logistic Regression
    if "lr" in selected_models:
        print("[+] Training Model 2/5: Logistic Regression (L2-Regularized Linear Model)...")
        t0 = time.time()
        lr = LogisticRegression(C=2.0, max_iter=1000, random_state=random_state, n_jobs=-1)
        cv_scores = cross_val_score(lr, X_train_all, y_train, cv=cv, scoring="f1", n_jobs=-1)
        lr.fit(X_train_all, y_train)
        dur = time.time() - t0
        wrapper = PhishingRFModel(vectorizer, meta_mean, meta_std, lr)
        results["lr"] = _evaluate_and_save(
            "Logistic Regression (L2)", "lr", lr, wrapper, X_test_all, y_test, dur, cv_f1=np.mean(cv_scores)
        )

    # MODEL 3: Calibrated Linear SVM
    if "svm" in selected_models:
        print("[+] Training Model 3/5: Calibrated Linear SVM (Max-Margin Hyperplane)...")
        t0 = time.time()
        base_svm = LinearSVC(C=1.0, random_state=random_state, max_iter=2000)
        svm = CalibratedClassifierCV(base_svm, cv=3)
        cv_scores = cross_val_score(base_svm, X_train_all, y_train, cv=cv, scoring="f1", n_jobs=-1)
        svm.fit(X_train_all, y_train)
        dur = time.time() - t0
        wrapper = PhishingRFModel(vectorizer, meta_mean, meta_std, svm)
        results["svm"] = _evaluate_and_save(
            "Linear SVM (Calibrated)", "svm", svm, wrapper, X_test_all, y_test, dur, cv_f1=np.mean(cv_scores)
        )

    # MODEL 4: Random Forest
    if "rf" in selected_models:
        print("[+] Training Model 4/5: Random Forest (150 Trees, Bagging Ensemble)...")
        t0 = time.time()
        rf = RandomForestClassifier(
            n_estimators=150,
            max_depth=40,
            min_samples_split=4,
            n_jobs=-1,
            random_state=random_state,
        )
        rf.fit(X_train_all, y_train)
        dur = time.time() - t0
        wrapper = PhishingRFModel(vectorizer, meta_mean, meta_std, rf)
        results["rf"] = _evaluate_and_save(
            "Random Forest (Ensemble)", "rf", rf, wrapper, X_test_all, y_test, dur, cv_f1=None
        )

    # MODEL 5: Gradient Boosting (HistGradientBoosting on 100-dim LSA SVD + 9 Meta-Features)
    if "gb" in selected_models:
        print("[+] Training Model 5/5: Gradient Boosting (HistGBDT + 100-dim LSA SVD)...")
        t0 = time.time()
        svd = TruncatedSVD(n_components=100, random_state=random_state)
        X_train_svd = svd.fit_transform(X_train_tfidf)
        X_test_svd = svd.transform(X_test_tfidf)

        X_train_dense = np.hstack([X_train_svd, X_train_meta_norm])
        X_test_dense = np.hstack([X_test_svd, X_test_meta_norm])

        gb = HistGradientBoostingClassifier(
            max_iter=250,
            max_depth=8,
            learning_rate=0.08,
            l2_regularization=1.0,
            random_state=random_state,
        )
        gb.fit(X_train_dense, y_train)
        dur = time.time() - t0
        wrapper = PhishingGBDTModel(vectorizer, svd, meta_mean, meta_std, gb)
        results["gb"] = _evaluate_and_save(
            "Gradient Boosting (HistGBDT)", "gb", gb, wrapper, X_test_dense, y_test, dur, cv_f1=None
        )

    return results


def train_rf(n_estimators=150, max_depth=40, max_features=15000, random_state=42):
    """Backwards-compatible entrypoint that trains the full 5-model classical & ensemble suite."""
    res = train_classical_suite(max_features=max_features, random_state=random_state)
    return res.get("rf")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train Classical & Ensemble ML Suite for Phishing Detection")
    parser.add_argument("--max_features", type=int, default=15000)
    parser.add_argument("--models", type=str, default="nb,lr,svm,rf,gb", help="Comma-separated models to train")
    args = parser.parse_args()
    selected = [m.strip().lower() for m in args.models.split(",") if m.strip()]
    train_classical_suite(max_features=args.max_features, selected_models=selected)
