"""
Master Orchestration Script for 7-Model Multi-Corpus Phishing Detection Pipeline
Prepares 5 email datasets, trains Naive Bayes, Logistic Regression, Linear SVM,
Random Forest, Gradient Boosting, Bi-LSTM, and BERT, and runs statistical evaluation.
"""

import argparse
import time

from ml_pipeline.prepare_data import run_preparation
from ml_pipeline.train_random_forest import train_classical_suite
from ml_pipeline.train_bilstm import train_bilstm
from ml_pipeline.train_bert import train_bert
from ml_pipeline.evaluate_and_compare import run_comparative_evaluation


def main():
    parser = argparse.ArgumentParser(description="Master 7-Model ML Training & Evaluation Orchestrator")
    parser.add_argument("--sample-size", type=int, default=None, help="Downsample total dataset size")
    parser.add_argument("--bert-subset", type=int, default=3000, help="Subset size for BERT fine-tuning")
    parser.add_argument("--skip-data", action="store_true", help="Skip dataset preparation if already prepared")
    parser.add_argument(
        "--models",
        type=str,
        default="nb,lr,svm,rf,gb,bilstm,bert",
        help="Comma-separated models: nb, lr, svm, rf, gb, bilstm, bert",
    )
    args = parser.parse_args()

    models_to_run = [m.strip().lower() for m in args.models.split(",") if m.strip()]
    start_total = time.time()
    print("=" * 72)
    print(" 🛡️  PHISHSHIELD AI: 7-MODEL × 5-CORPUS PHISHING ML BENCHMARK PIPELINE")
    print("=" * 72)

    if not args.skip_data:
        print("\n>>> STEP 1: PREPARING 5-CORPUS DATASET & STRATIFIED SPLITS <<<")
        run_preparation(sample_size=args.sample_size)
    else:
        print("\n>>> STEP 1: SKIPPING DATA PREPARATION (Using existing splits) <<<")

    classical_requested = [m for m in models_to_run if m in ("nb", "lr", "svm", "rf", "gb")]
    if classical_requested:
        print(f"\n>>> STEP 2: TRAINING CLASSICAL & ENSEMBLE ML MODELS ({', '.join(classical_requested).upper()}) <<<")
        train_classical_suite(selected_models=classical_requested)

    if "bilstm" in models_to_run or "bi-lstm" in models_to_run:
        print("\n>>> STEP 3: TRAINING DEEP LEARNING MODEL 6 - BI-LSTM <<<")
        train_bilstm(epochs=4, batch_size=64)

    if "bert" in models_to_run or "distilbert" in models_to_run:
        print("\n>>> STEP 4: TRAINING TRANSFORMER MODEL 7 - DISTILBERT <<<")
        train_bert(epochs=2, batch_size=16, max_len=160, train_subset_limit=args.bert_subset)

    print("\n>>> STEP 5: 7-MODEL COMPARATIVE EVALUATION & STATISTICAL RANKING <<<")
    run_comparative_evaluation()

    total_time = time.time() - start_total
    print("\n" + "=" * 72)
    print(f" [DONE] PIPELINE COMPLETE IN {total_time/60:.2f} MINUTES")
    print("=" * 72)


if __name__ == "__main__":
    main()
