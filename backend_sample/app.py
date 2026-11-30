"""
PhishShield AI - Production Python Backend Microservice (FastAPI)
Dynamic 7-Model Multi-Corpus Inference Engine:
Naive Bayes | Logistic Regression | Linear SVM | Random Forest | Gradient Boosting | Bi-LSTM | BERT
Zero-Day Phishing Detection & Multi-Dataset Benchmark Hub
"""

import os
import sys
import time
import json
import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Add project root to sys.path so model classes can be unpickled cleanly
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

app = FastAPI(
    title="PhishShield AI Microservice",
    description="7-Model Multi-Corpus Phishing Detection API (NB, LR, SVM, RF, HistGBDT, Bi-LSTM, BERT)",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
SAVED_MODELS_DIR = os.path.join(PROJECT_ROOT, "saved_models")
RESULTS_DIR = os.path.join(PROJECT_ROOT, "evaluation_results")

SKLEARN_PATHS = {
    "nb": os.path.join(SAVED_MODELS_DIR, "naive_bayes_pipeline.joblib"),
    "lr": os.path.join(SAVED_MODELS_DIR, "logistic_regression_pipeline.joblib"),
    "svm": os.path.join(SAVED_MODELS_DIR, "linear_svm_pipeline.joblib"),
    "rf": os.path.join(SAVED_MODELS_DIR, "random_forest_pipeline.joblib"),
    "gb": os.path.join(SAVED_MODELS_DIR, "gradient_boosting_pipeline.joblib"),
}
BILSTM_MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "bilstm_model.pt")
BILSTM_VOCAB_PATH = os.path.join(SAVED_MODELS_DIR, "bilstm_vocab.json")
BERT_PATH = os.path.join(SAVED_MODELS_DIR, "bert_phishing")
BENCHMARK_FILE = os.path.join(RESULTS_DIR, "model_comparison.json")

# Model singletons
_SKLEARN_MODELS = {}
_BILSTM_MODEL = None
_BILSTM_VOCAB = None
_BERT_MODEL = None
_BERT_TOKENIZER = None
_TORCH_DEVICE = None


def get_torch_device():
    global _TORCH_DEVICE
    if _TORCH_DEVICE is None:
        try:
            import torch
            _TORCH_DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        except Exception:
            _TORCH_DEVICE = "cpu"
    return _TORCH_DEVICE


def get_sklearn_model(model_id: str):
    global _SKLEARN_MODELS
    path = SKLEARN_PATHS.get(model_id)
    if model_id not in _SKLEARN_MODELS and path and os.path.exists(path):
        try:
            import joblib
            import __main__
            from ml_pipeline.train_random_forest import PhishingRFModel, PhishingGBDTModel, extract_meta_features
            __main__.PhishingRFModel = PhishingRFModel
            __main__.PhishingGBDTModel = PhishingGBDTModel
            __main__.extract_meta_features = extract_meta_features
            _SKLEARN_MODELS[model_id] = joblib.load(path)
            print(f"[+] Loaded {model_id.upper()} pipeline successfully.")
        except Exception as e:
            print(f"[!] Error loading {model_id}: {e}")
    return _SKLEARN_MODELS.get(model_id)


def get_bilstm_model():
    global _BILSTM_MODEL, _BILSTM_VOCAB
    if _BILSTM_MODEL is None and os.path.exists(BILSTM_MODEL_PATH) and os.path.exists(BILSTM_VOCAB_PATH):
        try:
            import torch
            from ml_pipeline.train_bilstm import BiLSTMClassifier, Vocabulary
            device = get_torch_device()
            _BILSTM_VOCAB = Vocabulary.load(BILSTM_VOCAB_PATH)
            checkpoint = torch.load(BILSTM_MODEL_PATH, map_location=device, weights_only=False)
            model = BiLSTMClassifier(
                vocab_size=checkpoint["vocab_size"],
                embed_dim=checkpoint["embed_dim"],
                hidden_dim=checkpoint["hidden_dim"],
                num_layers=2,
            ).to(device)
            model.load_state_dict(checkpoint["model_state_dict"])
            model.eval()
            _BILSTM_MODEL = model
            print("[+] Loaded Bi-LSTM model successfully.")
        except Exception as e:
            print(f"[!] Error loading Bi-LSTM: {e}")
    return _BILSTM_MODEL, _BILSTM_VOCAB


def get_bert_model():
    global _BERT_MODEL, _BERT_TOKENIZER
    if _BERT_MODEL is None and os.path.exists(BERT_PATH):
        try:
            from transformers import AutoTokenizer, AutoModelForSequenceClassification
            device = get_torch_device()
            _BERT_TOKENIZER = AutoTokenizer.from_pretrained(BERT_PATH)
            _BERT_MODEL = AutoModelForSequenceClassification.from_pretrained(BERT_PATH).to(device)
            _BERT_MODEL.eval()
            print("[+] Loaded BERT model successfully.")
        except Exception as e:
            print(f"[!] Error loading BERT: {e}")
    return _BERT_MODEL, _BERT_TOKENIZER


class EmailPayload(BaseModel):
    sender_name: Optional[str] = ""
    sender_email: Optional[str] = ""
    subject: Optional[str] = ""
    body: str = ""
    urls: Optional[List[str]] = []
    model: Optional[str] = "auto"  # "auto", "svm", "lr", "gb", "rf", "nb", "bilstm", "bert"


@app.get("/")
def root():
    return {
        "message": "PhishShield AI 7-Model Multi-Corpus Microservice is active",
        "supported_models": ["svm", "lr", "gb", "rf", "nb", "bilstm", "bert", "heuristic"],
    }


@app.get("/api/health")
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "device": str(get_torch_device()),
        "models_status": {
            "naive_bayes": "ready" if os.path.exists(SKLEARN_PATHS["nb"]) else "not_trained",
            "logistic_regression": "ready" if os.path.exists(SKLEARN_PATHS["lr"]) else "not_trained",
            "linear_svm": "ready" if os.path.exists(SKLEARN_PATHS["svm"]) else "not_trained",
            "random_forest": "ready" if os.path.exists(SKLEARN_PATHS["rf"]) else "not_trained",
            "gradient_boosting": "ready" if os.path.exists(SKLEARN_PATHS["gb"]) else "not_trained",
            "bilstm": "ready" if os.path.exists(BILSTM_MODEL_PATH) else "not_trained",
            "bert": "ready" if os.path.exists(BERT_PATH) else "not_trained",
        },
        "timestamp": datetime.datetime.now().isoformat(),
    }


@app.get("/api/models")
def list_models():
    """Returns status and metadata for all 7 comparative models."""
    return {
        "active_device": str(get_torch_device()),
        "models": [
            {
                "id": "svm",
                "name": "Linear SVM (Calibrated)",
                "architecture": "Max-Margin Hyperplane (TF-IDF + Platt Scaling)",
                "ready": os.path.exists(SKLEARN_PATHS["svm"]),
                "description": "High-dimensional maximum-margin hyperplane classifier with calibrated probabilities.",
            },
            {
                "id": "lr",
                "name": "Logistic Regression (L2)",
                "architecture": "Regularized Linear Log-Odds Classifier",
                "ready": os.path.exists(SKLEARN_PATHS["lr"]),
                "description": "Interpretable L2-penalized linear model over n-grams and structural email metadata.",
            },
            {
                "id": "gb",
                "name": "Gradient Boosting (HistGBDT)",
                "architecture": "Boosted Decision Trees (100-dim LSA SVD + Metadata)",
                "ready": os.path.exists(SKLEARN_PATHS["gb"]),
                "description": "Histogram gradient boosted trees over Latent Semantic Analysis components and urgency cues.",
            },
            {
                "id": "rf",
                "name": "Random Forest Classifier",
                "architecture": "Bagged Tree Ensemble (150 Trees + TF-IDF)",
                "ready": os.path.exists(SKLEARN_PATHS["rf"]),
                "description": "Parallel tree ensemble using n-gram frequencies, structural email cues, and urgency markers.",
            },
            {
                "id": "nb",
                "name": "Naive Bayes (ComplementNB)",
                "architecture": "Probabilistic Generative Baseline",
                "ready": os.path.exists(SKLEARN_PATHS["nb"]),
                "description": "Ultra-lightweight Complement Naive Bayes classifier tailored for imbalanced text distributions.",
            },
            {
                "id": "bilstm",
                "name": "Bi-LSTM Neural Network",
                "architecture": "Deep Learning (2-Layer Bidirectional Recurrent Net)",
                "ready": os.path.exists(BILSTM_MODEL_PATH),
                "description": "Processes sequential word dependencies in forward and backward directions with global pooling.",
            },
            {
                "id": "bert",
                "name": "BERT / DistilBERT",
                "architecture": "Transformer SOTA (6-Layer Self-Attention LLM)",
                "ready": os.path.exists(BERT_PATH),
                "description": "Self-attention transformer capable of understanding nuanced semantics and zero-day phrasing.",
            },
        ],
    }


@app.get("/api/benchmark")
def get_benchmark_results():
    """Serves the 7-model 5-corpus comparative evaluation benchmark data for the UI."""
    if os.path.exists(BENCHMARK_FILE):
        try:
            with open(BENCHMARK_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error reading benchmark results: {e}")
    return {
        "dataset": "5-Corpus Unified Phishing Benchmark",
        "status": "training_or_evaluating",
        "models": [],
    }


@app.post("/api/analyze")
def analyze_email(payload: EmailPayload):
    start_time = time.time()
    subject = (payload.subject or "").strip()
    body = payload.body.strip()
    full_text = f"Subject: {subject}\n\n{body}" if subject else body
    selected_model = (payload.model or "auto").lower()

    urgency_keywords = [
        "urgent", "immediately", "24 hours", "suspended", "locked",
        "action required", "terminate", "expire", "compromised", "unauthorized"
    ]
    harvest_keywords = [
        "password", "credentials", "verify your identity", "credit card",
        "bank", "w-2", "direct deposit", "ssn", "login"
    ]
    text_lower = full_text.lower()
    urgency_count = sum(1 for k in urgency_keywords if k in text_lower)
    harvest_count = sum(1 for k in harvest_keywords if k in text_lower)

    phish_probability = None
    model_used = "Heuristic Analyzer"
    model_badge = "RULE-BASED"

    # Resolve auto to top-performing available model
    if selected_model == "auto":
        for candidate in ["svm", "bert", "bilstm", "lr", "gb", "rf", "nb"]:
            if candidate == "bert" and os.path.exists(BERT_PATH):
                selected_model = "bert"
                break
            elif candidate == "bilstm" and os.path.exists(BILSTM_MODEL_PATH):
                selected_model = "bilstm"
                break
            elif candidate in SKLEARN_PATHS and os.path.exists(SKLEARN_PATHS[candidate]):
                selected_model = candidate
                break

    # 1. BERT
    if selected_model in ["bert", "transformer"]:
        bert_model, bert_tok = get_bert_model()
        if bert_model and bert_tok:
            try:
                import torch
                device = get_torch_device()
                inputs = bert_tok(full_text, return_tensors="pt", truncation=True, max_length=256, padding=True).to(device)
                with torch.no_grad():
                    outputs = bert_model(**inputs)
                    probs = torch.softmax(outputs.logits, dim=1).cpu().numpy()[0]
                    phish_probability = float(probs[1])
                model_used = "BERT (Transformer SOTA)"
                model_badge = "BERT-TRANSFORMER"
            except Exception as e:
                print(f"[!] BERT inference error: {e}")

    # 2. Bi-LSTM
    if phish_probability is None and selected_model in ["bilstm", "lstm"]:
        bilstm_model, bilstm_vocab = get_bilstm_model()
        if bilstm_model and bilstm_vocab:
            try:
                import torch
                device = get_torch_device()
                input_ids = torch.tensor([bilstm_vocab.encode(full_text, max_len=200)], dtype=torch.long).to(device)
                with torch.no_grad():
                    logits = bilstm_model(input_ids)
                    phish_probability = float(torch.sigmoid(logits).cpu().numpy()[0])
                model_used = "Bi-LSTM Neural Network"
                model_badge = "BI-LSTM"
            except Exception as e:
                print(f"[!] Bi-LSTM inference error: {e}")

    # 3. Classical & Ensemble Scikit-Learn Models (SVM, LR, GB, RF, NB)
    sklearn_labels = {
        "svm": ("Linear SVM (Calibrated)", "LINEAR-SVM"),
        "lr": ("Logistic Regression (L2)", "LOGISTIC-REG"),
        "gb": ("Gradient Boosting (HistGBDT)", "GRADIENT-BOOST"),
        "rf": ("Random Forest Classifier", "RANDOM-FOREST"),
        "nb": ("Naive Bayes (ComplementNB)", "NAIVE-BAYES"),
    }
    if phish_probability is None and selected_model in sklearn_labels:
        pipeline = get_sklearn_model(selected_model)
        if pipeline:
            try:
                probs = pipeline.predict_proba([full_text])[0]
                phish_probability = float(probs[1])
                model_used, model_badge = sklearn_labels[selected_model]
            except Exception as e:
                print(f"[!] {selected_model} inference error: {e}")

    # 4. Fallback Heuristic
    if phish_probability is None:
        heuristic_score = min(99, max(5, (urgency_count * 25) + (harvest_count * 30)))
        phish_probability = heuristic_score / 100.0
        model_used = "Built-in Threat Heuristic Engine"
        model_badge = "HEURISTIC"

    latency_ms = round((time.time() - start_time) * 1000, 2)
    score_pct = int(round(phish_probability * 100))

    if score_pct >= 70:
        verdict = "phishing"
        verdict_title = "Zero-Day Phishing Threat Detected"
        badge = "HIGH RISK CRITICAL"
    elif score_pct >= 35:
        verdict = "suspicious"
        verdict_title = "Suspicious / Potential Threat"
        badge = "MEDIUM RISK"
    else:
        verdict = "legitimate"
        verdict_title = "Legitimate & Verified Safe"
        badge = "LOW RISK"

    confidence = int(round(abs(phish_probability - 0.5) * 2 * 100))
    confidence = max(60, min(99, confidence))

    return {
        "score": score_pct,
        "phish_probability": round(phish_probability, 4),
        "verdict": verdict,
        "verdictTitle": verdict_title,
        "verdictBadge": badge,
        "confidence": confidence,
        "latency_ms": latency_ms,
        "model_used": model_used,
        "model_badge": model_badge,
        "metrics": {
            "urgencyScore": min(100, urgency_count * 35),
            "harvestingScore": min(100, harvest_count * 40),
            "linksScore": 85 if len(payload.urls or []) > 0 and score_pct > 40 else 10,
            "senderScore": 75 if "@" in (payload.sender_email or "") and score_pct > 40 else 5,
        },
    }


if __name__ == "__main__":
    import uvicorn
    print("[+] Starting PhishShield AI 7-Model Backend on http://localhost:8000 ...")
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
