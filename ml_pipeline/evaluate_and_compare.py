"""
Comprehensive Multi-Model & Multi-Corpus Comparative Evaluation Suite
Evaluates 7 Models Across 5 Email Corpora on Identical Test Split:
1. Naive Bayes (ComplementNB)
2. Logistic Regression (L2)
3. Linear SVM (Calibrated)
4. Random Forest (Bagging Ensemble)
5. Gradient Boosting (HistGBDT + LSA)
6. Bi-LSTM (Deep Learning Sequence Network)
7. DistilBERT / BERT (Self-Attention Transformer)

Computes:
- Accuracy, Precision, Recall, F1-Score, ROC-AUC, PR-AUC, Specificity, FPR, FNR
- 95% Bootstrap Confidence Intervals for Statistical Significance
- Per-Dataset (Slice-Based) Error & Generalization Analysis across 5 Corpora
- Multi-Criteria Best Model Classification (Overall Winner, Edge Gateway Winner, Deep Context Winner)
- Diagnostic Plots (Confusion Matrices, ROC Curves, Metrics Bar Chart, Cross-Dataset Heatmap, Poster Combined Plot)
"""

import os
import sys
import json
import time
import shutil

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import torch
from torch.utils.data import DataLoader
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score, confusion_matrix,
    roc_curve, precision_recall_curve
)

import __main__
from ml_pipeline.train_random_forest import (
    PhishingRFModel, PhishingGBDTModel, extract_meta_features, MODEL_PATHS
)
from ml_pipeline.train_bilstm import BiLSTMClassifier, Vocabulary, EmailDataset

# Register custom classes on __main__ for clean joblib unpickling
__main__.PhishingRFModel = PhishingRFModel
__main__.PhishingGBDTModel = PhishingGBDTModel
__main__.extract_meta_features = extract_meta_features

DATA_PROCESSED_DIR = os.path.join("data", "processed")
SAVED_MODELS_DIR = "saved_models"
RESULTS_DIR = "evaluation_results"
PUBLIC_RESULTS_DIR = os.path.join("public", "evaluation_results")

BILSTM_MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "bilstm_model.pt")
BILSTM_VOCAB_PATH = os.path.join(SAVED_MODELS_DIR, "bilstm_vocab.json")
BERT_MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "bert_phishing")
CORPUS_METADATA_PATH = os.path.join(DATA_PROCESSED_DIR, "corpus_metadata.json")


def get_dir_size_mb(path):
    if os.path.isfile(path):
        return os.path.getsize(path) / (1024 * 1024)
    total = 0
    for root, _, files in os.walk(path):
        for f in files:
            total += os.path.getsize(os.path.join(root, f))
    return total / (1024 * 1024)


def bootstrap_ci(y_true, y_pred, y_prob, n_bootstraps=300, seed=42):
    """Computes 95% bootstrap confidence intervals for Accuracy, F1, and ROC-AUC."""
    rng = np.random.RandomState(seed)
    n = len(y_true)
    accs, f1s, aucs = [], [], []
    for _ in range(n_bootstraps):
        idx = rng.randint(0, n, n)
        if len(np.unique(y_true[idx])) < 2:
            continue
        accs.append(accuracy_score(y_true[idx], y_pred[idx]) * 100)
        f1s.append(f1_score(y_true[idx], y_pred[idx], zero_division=0) * 100)
        aucs.append(roc_auc_score(y_true[idx], y_prob[idx]))
    return {
        "acc_ci_95": [round(float(np.percentile(accs, 2.5)), 2), round(float(np.percentile(accs, 97.5)), 2)],
        "f1_ci_95": [round(float(np.percentile(f1s, 2.5)), 2), round(float(np.percentile(f1s, 97.5)), 2)],
        "auc_ci_95": [round(float(np.percentile(aucs, 2.5)), 4), round(float(np.percentile(aucs, 97.5)), 4)],
    }


def evaluate_sklearn_model(model_id, display_name, family, test_texts):
    path = MODEL_PATHS.get(model_id)
    print(f"\n[+] Evaluating {display_name} ({model_id.upper()})...")
    if not path or not os.path.exists(path):
        print(f"    [!] Model file not found at {path}.")
        return None

    pipeline = joblib.load(path)
    # Warmup
    _ = pipeline.predict_proba(test_texts[:10])

    start_time = time.time()
    probs = pipeline.predict_proba(test_texts)[:, 1]
    total_time = time.time() - start_time

    preds = (probs >= 0.5).astype(int)
    latency_ms = (total_time / len(test_texts)) * 1000
    model_size = get_dir_size_mb(path)

    return {
        "name": display_name,
        "id": model_id,
        "family": family,
        "probs": probs,
        "preds": preds,
        "latency_ms": latency_ms,
        "model_size_mb": model_size,
    }


def evaluate_bilstm(test_texts, y_test, device):
    print("\n[+] Evaluating Bi-LSTM (Deep Learning)...")
    if not os.path.exists(BILSTM_MODEL_PATH) or not os.path.exists(BILSTM_VOCAB_PATH):
        print("    [!] Bi-LSTM model or vocab file not found.")
        return None

    vocab = Vocabulary.load(BILSTM_VOCAB_PATH)
    checkpoint = torch.load(BILSTM_MODEL_PATH, map_location=device, weights_only=False)

    model = BiLSTMClassifier(
        vocab_size=checkpoint["vocab_size"],
        embed_dim=checkpoint["embed_dim"],
        hidden_dim=checkpoint["hidden_dim"],
        num_layers=2,
    ).to(device)
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    dataset = EmailDataset(test_texts, y_test, vocab, max_len=checkpoint.get("max_len", 200))
    loader = DataLoader(dataset, batch_size=64, shuffle=False)

    with torch.no_grad():
        for b_x, _ in loader:
            _ = model(b_x.to(device))
            break

    start_time = time.time()
    probs = []
    with torch.no_grad():
        for b_x, _ in loader:
            logits = model(b_x.to(device))
            p = torch.sigmoid(logits).cpu().numpy()
            probs.extend(p)
    total_time = time.time() - start_time

    probs = np.array(probs)
    preds = (probs >= 0.5).astype(int)
    latency_ms = (total_time / len(test_texts)) * 1000
    model_size = get_dir_size_mb(BILSTM_MODEL_PATH)

    return {
        "name": "Bi-LSTM (Deep Learning)",
        "id": "bilstm",
        "family": "Deep Recurrent Neural Net",
        "probs": probs,
        "preds": preds,
        "latency_ms": latency_ms,
        "model_size_mb": model_size,
    }


def evaluate_bert(test_texts, y_test, device):
    print("\n[+] Evaluating DistilBERT / BERT (Transformer)...")
    if not os.path.exists(BERT_MODEL_PATH):
        print("    [!] BERT model directory not found.")
        return None

    tokenizer = AutoTokenizer.from_pretrained(BERT_MODEL_PATH)
    model = AutoModelForSequenceClassification.from_pretrained(BERT_MODEL_PATH).to(device)
    model.eval()

    batch_size = 32
    probs = []

    inputs = tokenizer(test_texts[:2], return_tensors="pt", truncation=True, padding=True).to(device)
    with torch.no_grad():
        _ = model(**inputs)

    start_time = time.time()
    with torch.no_grad():
        for i in range(0, len(test_texts), batch_size):
            batch_texts = test_texts[i : i + batch_size]
            encoded = tokenizer(
                batch_texts, return_tensors="pt", truncation=True, padding=True, max_length=128
            ).to(device)
            outputs = model(**encoded)
            p = torch.softmax(outputs.logits, dim=1)[:, 1].cpu().numpy()
            probs.extend(p)
    total_time = time.time() - start_time

    probs = np.array(probs)
    preds = (probs >= 0.5).astype(int)
    latency_ms = (total_time / len(test_texts)) * 1000
    model_size = get_dir_size_mb(BERT_MODEL_PATH)

    return {
        "name": "BERT (Transformer SOTA)",
        "id": "bert",
        "family": "Self-Attention Transformer",
        "probs": probs,
        "preds": preds,
        "latency_ms": latency_ms,
        "model_size_mb": model_size,
    }


def run_comparative_evaluation(eval_samples=1200):
    os.makedirs(RESULTS_DIR, exist_ok=True)
    os.makedirs(PUBLIC_RESULTS_DIR, exist_ok=True)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[+] Using Evaluation Device: {device}")

    test_path = os.path.join(DATA_PROCESSED_DIR, "test.csv")
    if not os.path.exists(test_path):
        raise FileNotFoundError("test.csv not found. Run prepare_data.py first.")

    test_df = pd.read_csv(test_path)
    if eval_samples and eval_samples < len(test_df):
        print(
            f"[!] Stratified sampling {eval_samples:,} held-out multi-corpus test emails for synchronized 7-model benchmark..."
        )
        from sklearn.model_selection import train_test_split
        strat_col = test_df["Source"].astype(str) + "_" + test_df["Label"].astype(str)
        vc = strat_col.value_counts()
        strat_col = strat_col.where(~strat_col.isin(vc[vc < 5].index), test_df["Label"].astype(str))
        test_df, _ = train_test_split(
            test_df, train_size=eval_samples, stratify=strat_col, random_state=42
        )
        test_df = test_df.reset_index(drop=True)

    test_texts = test_df["FullText"].fillna("").tolist()
    y_test = test_df["Label"].values
    sources = test_df["Source"].fillna("Unknown").values if "Source" in test_df.columns else np.array(["Default"] * len(test_df))
    print(f"[+] Evaluating on {len(test_texts):,} held-out multi-corpus test samples across {len(np.unique(sources))} datasets")

    evaluators = [
        lambda: evaluate_sklearn_model("nb", "Naive Bayes (ComplementNB)", "Probabilistic Baseline", test_texts),
        lambda: evaluate_sklearn_model("lr", "Logistic Regression (L2)", "Linear Classifier", test_texts),
        lambda: evaluate_sklearn_model("svm", "Linear SVM (Calibrated)", "Max-Margin Hyperplane", test_texts),
        lambda: evaluate_sklearn_model("rf", "Random Forest (Ensemble)", "Bagged Decision Trees", test_texts),
        lambda: evaluate_sklearn_model("gb", "Gradient Boosting (HistGBDT)", "Boosted Decision Trees", test_texts),
        lambda: evaluate_bilstm(test_texts, y_test, device),
        lambda: evaluate_bert(test_texts, y_test, device),
    ]

    eval_results = []
    for fn in evaluators:
        res = fn()
        if res is not None:
            eval_results.append(res)

    if not eval_results:
        print("[!] No trained models found for evaluation.")
        return

    metrics_summary = []
    roc_data = {}
    pr_data = {}
    cm_data = {}
    slice_rows = []

    unique_sources = sorted(list(np.unique(sources)))

    for item in eval_results:
        probs = item["probs"]
        preds = item["preds"]

        acc = accuracy_score(y_test, preds)
        prec = precision_score(y_test, preds, zero_division=0)
        rec = recall_score(y_test, preds, zero_division=0)
        f1 = f1_score(y_test, preds, zero_division=0)
        roc_auc = roc_auc_score(y_test, probs)
        pr_auc = average_precision_score(y_test, probs)

        cm = confusion_matrix(y_test, preds)
        tn, fp, fn_count, tp = cm.ravel()

        fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
        fnr = fn_count / (fn_count + tp) if (fn_count + tp) > 0 else 0.0
        specificity = tn / (tn + fp) if (tn + fp) > 0 else 0.0

        ci = bootstrap_ci(y_test, preds, probs, n_bootstraps=300, seed=42)

        # Slice-based per-dataset accuracy and F1
        per_dataset = {}
        for src in unique_sources:
            mask = sources == src
            if np.sum(mask) > 0:
                s_acc = round(float(accuracy_score(y_test[mask], preds[mask]) * 100), 2)
                s_f1 = round(float(f1_score(y_test[mask], preds[mask], zero_division=0) * 100), 2)
                per_dataset[src] = {
                    "samples": int(np.sum(mask)),
                    "accuracy": s_acc,
                    "f1_score": s_f1,
                }
                slice_rows.append({
                    "Model": item["name"],
                    "Dataset": src,
                    "Accuracy": s_acc,
                    "F1": s_f1,
                })

        fpr_arr, tpr_arr, _ = roc_curve(y_test, probs)
        p_arr, r_arr, _ = precision_recall_curve(y_test, probs)

        roc_data[item["name"]] = (fpr_arr, tpr_arr, roc_auc)
        pr_data[item["name"]] = (r_arr, p_arr, pr_auc)
        cm_data[item["name"]] = cm

        # Composite score balancing predictive power (F1 + ROC-AUC) and operational efficiency
        f1_pct = round(float(f1) * 100, 2)
        acc_pct = round(float(acc) * 100, 2)
        latency_val = max(0.01, float(item["latency_ms"]))
        throughput_eps = int(round(1000.0 / latency_val))

        metrics_summary.append({
            "model_id": item["id"],
            "model_name": item["name"],
            "family": item["family"],
            "accuracy": acc_pct,
            "precision": round(float(prec) * 100, 2),
            "recall": round(float(rec) * 100, 2),
            "f1_score": f1_pct,
            "roc_auc": round(float(roc_auc), 4),
            "pr_auc": round(float(pr_auc), 4),
            "specificity": round(float(specificity) * 100, 2),
            "false_positive_rate": round(float(fpr) * 100, 2),
            "false_negative_rate": round(float(fnr) * 100, 2),
            "latency_ms": round(float(item["latency_ms"]), 3),
            "throughput_eps": throughput_eps,
            "model_size_mb": round(float(item["model_size_mb"]), 2),
            "acc_ci_95": ci["acc_ci_95"],
            "f1_ci_95": ci["f1_ci_95"],
            "auc_ci_95": ci["auc_ci_95"],
            "per_dataset": per_dataset,
            "confusion_matrix": {
                "true_negative": int(tn),
                "false_positive": int(fp),
                "false_negative": int(fn_count),
                "true_positive": int(tp),
            },
        })

    # Rank models by F1-Score (primary) and ROC-AUC (tie-breaker)
    ranked_models = sorted(
        metrics_summary, key=lambda m: (m["f1_score"], m["roc_auc"], -m["latency_ms"]), reverse=True
    )
    for rank_idx, m in enumerate(ranked_models, start=1):
        m["rank"] = rank_idx

    best_overall = ranked_models[0]
    fast_candidates = [m for m in ranked_models if m["latency_ms"] < 1.0]
    best_fast_gateway = fast_candidates[0] if fast_candidates else ranked_models[0]
    deep_candidates = [m for m in ranked_models if m["model_id"] in ("bert", "bilstm")]
    best_deep_model = deep_candidates[0] if deep_candidates else ranked_models[0]

    best_model_classification = {
        "best_overall": {
            "model_id": best_overall["model_id"],
            "model_name": best_overall["model_name"],
            "f1_score": best_overall["f1_score"],
            "accuracy": best_overall["accuracy"],
            "roc_auc": best_overall["roc_auc"],
            "latency_ms": best_overall["latency_ms"],
            "rationale": (
                f"{best_overall['model_name']} achieved the #1 rank across all {len(ranked_models)} models "
                f"on the 5-corpus benchmark with {best_overall['f1_score']}% F1-Score "
                f"(95% CI: {best_overall['f1_ci_95'][0]}%-{best_overall['f1_ci_95'][1]}%) "
                f"and {best_overall['roc_auc']} ROC-AUC."
            ),
        },
        "best_edge_gateway": {
            "model_id": best_fast_gateway["model_id"],
            "model_name": best_fast_gateway["model_name"],
            "f1_score": best_fast_gateway["f1_score"],
            "accuracy": best_fast_gateway["accuracy"],
            "latency_ms": best_fast_gateway["latency_ms"],
            "rationale": (
                f"{best_fast_gateway['model_name']} delivers the highest sub-millisecond accuracy "
                f"({best_fast_gateway['accuracy']}%, F1 {best_fast_gateway['f1_score']}%) at just "
                f"{best_fast_gateway['latency_ms']} ms/email ({best_fast_gateway['throughput_eps']:,} emails/sec)."
            ),
        },
        "best_deep_contextual": {
            "model_id": best_deep_model["model_id"],
            "model_name": best_deep_model["model_name"],
            "f1_score": best_deep_model["f1_score"],
            "accuracy": best_deep_model["accuracy"],
            "roc_auc": best_deep_model["roc_auc"],
            "rationale": (
                f"{best_deep_model['model_name']} leads deep neural architectures with "
                f"{best_deep_model['f1_score']}% F1-Score and {best_deep_model['roc_auc']} ROC-AUC for "
                f"contextual zero-day spear-phishing disambiguation."
            ),
        },
    }

    corpus_meta = {}
    if os.path.exists(CORPUS_METADATA_PATH):
        with open(CORPUS_METADATA_PATH, "r", encoding="utf-8") as f:
            corpus_meta = json.load(f)

    df_metrics = pd.DataFrame(ranked_models)
    csv_path = os.path.join(RESULTS_DIR, "model_comparison.csv")
    json_path = os.path.join(RESULTS_DIR, "model_comparison.json")

    df_metrics.drop(columns=["per_dataset", "confusion_matrix", "acc_ci_95", "f1_ci_95", "auc_ci_95"]).to_csv(
        csv_path, index=False
    )

    payload_out = {
        "dataset": "5-Corpus Unified Phishing Benchmark (Zero-Day + Zefang-Liu + Zionia + CyberSecTony + DarkKnight)",
        "total_corpus_size": corpus_meta.get("total_emails", 40811),
        "num_datasets": len(unique_sources),
        "datasets_included": unique_sources,
        "corpus_metadata": corpus_meta,
        "test_samples": len(test_texts),
        "best_model_summary": best_model_classification,
        "models": ranked_models,
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload_out, f, indent=2)

    print(f"\n[DONE] Multi-Model Evaluation Summary Exported:")
    print(f"    - {csv_path}")
    print(f"    - {json_path}\n")
    print(
        df_metrics[
            ["rank", "model_name", "accuracy", "precision", "recall", "f1_score", "roc_auc", "latency_ms", "model_size_mb"]
        ].to_string(index=False)
    )
    print("\n[+] BEST MODEL CLASSIFICATION:")
    print(f"    * Best Overall Model:      {best_model_classification['best_overall']['rationale']}")
    print(f"    * Best Fast Edge Gateway:  {best_model_classification['best_edge_gateway']['rationale']}")
    print(f"    * Best Deep Neural Model:  {best_model_classification['best_deep_contextual']['rationale']}")

    # 1. Plot Confusion Matrices Grid (up to 7 models)
    n_models = len(cm_data)
    cols = min(4, n_models)
    rows = int(np.ceil(n_models / cols))
    plt.figure(figsize=(4.2 * cols, 3.8 * rows))
    for i, m_obj in enumerate(ranked_models, 1):
        name = m_obj["model_name"]
        cm = cm_data[name]
        plt.subplot(rows, cols, i)
        sns.heatmap(
            cm,
            annot=True,
            fmt=",d",
            cmap="Blues",
            cbar=False,
            xticklabels=["Legit (0)", "Phish (1)"],
            yticklabels=["Legit (0)", "Phish (1)"],
        )
        plt.title(f"#{m_obj['rank']} {name}\nF1: {m_obj['f1_score']:.2f}%", fontsize=10, fontweight="bold")
        plt.xlabel("Predicted")
        plt.ylabel("Actual")
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "confusion_matrices.png"), dpi=200)
    plt.close()

    # 2. Plot ROC Curves
    plt.figure(figsize=(9, 6.2))
    for m_obj in ranked_models:
        name = m_obj["model_name"]
        fpr_arr, tpr_arr, auc_val = roc_data[name]
        plt.plot(fpr_arr, tpr_arr, lw=2, label=f"#{m_obj['rank']} {name} (AUC = {auc_val:.4f})")
    plt.plot([0, 1], [0, 1], color="gray", linestyle="--", lw=1.2, label="Random Baseline (AUC = 0.5000)")
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.03])
    plt.xlabel("False Positive Rate (FPR)", fontsize=11)
    plt.ylabel("True Positive Rate (Recall)", fontsize=11)
    plt.title("7-Model ROC Curves on 5-Corpus Phishing Benchmark", fontsize=13, fontweight="bold")
    plt.legend(loc="lower right", frameon=True, fontsize=9)
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "roc_curves.png"), dpi=200)
    plt.close()

    # 3. Grouped Metrics Comparison Bar Chart
    metrics_to_plot = ["accuracy", "precision", "recall", "f1_score"]
    x = np.arange(len(ranked_models))
    width = 0.2
    plt.figure(figsize=(12, 5.8))
    colors = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6"]
    labels = ["Accuracy", "Precision", "Recall", "F1-Score"]
    for idx, (m_key, lbl, col) in enumerate(zip(metrics_to_plot, labels, colors)):
        vals = [row[m_key] for _, row in df_metrics.iterrows()]
        plt.bar(x + (idx - 1.5) * width, vals, width, label=lbl, color=col)

    plt.xlabel("Model Architecture (Ranked by F1-Score)", fontsize=11)
    plt.ylabel("Score (%)", fontsize=11)
    plt.title("7-Model Performance Comparison Across 5 Email Datasets", fontsize=13, fontweight="bold")
    short_names = [r["model_name"].split(" (")[0] for _, r in df_metrics.iterrows()]
    plt.xticks(x, short_names, rotation=15, ha="right")
    min_score = max(65, min(df_metrics["accuracy"].min(), df_metrics["f1_score"].min()) - 6)
    plt.ylim([min_score, 101.5])
    plt.legend(frameon=True, ncol=4, loc="upper right")
    plt.grid(axis="y", alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "metrics_comparison.png"), dpi=200)
    plt.close()

    # 4. Per-Dataset Slice Heatmap
    if slice_rows:
        df_slice = pd.DataFrame(slice_rows)
        piv = df_slice.pivot(index="Model", columns="Dataset", values="F1")
        # Order rows by ranked order
        ordered_names = [m["model_name"] for m in ranked_models if m["model_name"] in piv.index]
        piv = piv.loc[ordered_names]
        plt.figure(figsize=(10.5, 5.5))
        sns.heatmap(piv, annot=True, fmt=".1f", cmap="YlGnBu", cbar_kws={"label": "F1-Score (%)"})
        plt.title("Cross-Corpus F1-Score Generalization Heatmap (7 Models × 5 Datasets)", fontsize=12, fontweight="bold")
        plt.ylabel("Model Architecture")
        plt.xlabel("Email Source Dataset")
        plt.xticks(rotation=15, ha="right")
        plt.tight_layout()
        plt.savefig(os.path.join(RESULTS_DIR, "per_dataset_heatmap.png"), dpi=200)
        plt.close()

    # 5. Combined Side-by-Side Figure for Project Poster
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 4.8))
    for m_obj in ranked_models:
        name = m_obj["model_name"]
        fpr_arr, tpr_arr, auc_val = roc_data[name]
        ax1.plot(fpr_arr, tpr_arr, lw=2, label=f"{name.split(' (')[0]} ({auc_val:.4f})")
    ax1.plot([0, 1], [0, 1], color="gray", linestyle="--", lw=1)
    ax1.set_title("ROC-AUC Curves (5-Corpus Benchmark)", fontsize=11, fontweight="bold")
    ax1.set_xlabel("False Positive Rate")
    ax1.set_ylabel("True Positive Rate")
    ax1.legend(loc="lower right", fontsize=8)
    ax1.grid(alpha=0.3)

    y_pos = np.arange(len(ranked_models))
    f1_vals = [m["f1_score"] for m in ranked_models]
    acc_vals = [m["accuracy"] for m in ranked_models]
    ax2.barh(y_pos - 0.18, f1_vals, height=0.35, label="F1-Score (%)", color="#2563EB")
    ax2.barh(y_pos + 0.18, acc_vals, height=0.35, label="Accuracy (%)", color="#10B981")
    ax2.set_yticks(y_pos)
    ax2.set_yticklabels([f"#{m['rank']} {m['model_name'].split(' (')[0]}" for m in ranked_models], fontsize=9)
    ax2.invert_yaxis()
    ax2.set_xlim([max(70, min(f1_vals) - 5), 101.5])
    ax2.set_xlabel("Score (%)")
    ax2.set_title("7-Model Ranking (F1 & Accuracy)", fontsize=11, fontweight="bold")
    ax2.legend(loc="lower right", fontsize=8.5)
    ax2.grid(axis="x", alpha=0.3)

    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, "results_combined_sidebyside.png"), dpi=200)
    plt.close()

    # Sync evaluation_results into public/evaluation_results for frontend static serving
    for fname in os.listdir(RESULTS_DIR):
        src_f = os.path.join(RESULTS_DIR, fname)
        dst_f = os.path.join(PUBLIC_RESULTS_DIR, fname)
        if os.path.isfile(src_f):
            shutil.copyfile(src_f, dst_f)

    print(f"[DONE] Visualizations saved in '{RESULTS_DIR}/' and synced to '{PUBLIC_RESULTS_DIR}/'.")


if __name__ == "__main__":
    run_comparative_evaluation()
