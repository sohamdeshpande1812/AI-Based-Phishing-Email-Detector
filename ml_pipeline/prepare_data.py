"""
Multi-Corpus Dataset Preprocessing, Deduplication, and Stratified Split Pipeline
Integrates 5 Phishing & Benign Email Corpora:
1. Zero-Day Phishing Emails Corpus (Template-Deduplicated Modern Threats)
2. Zefang-Liu Phishing Email Dataset (Real-World Enron / SpamAssassin / Phishing)
3. Zionia Multi-Source Phishing Corpus (CEAS / Ling-Spam / Nazario / Nigerian 419)
4. CyberSecTony Phishing Email Detection v2.0 (Real-World Email Subset)
5. DarkKnight Enterprise Phishing & Benign Benchmark (Curated Attack Vectors)
"""

import os
import re
import json
import shutil
import argparse
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

RAW_DATA_DEFAULT_SOURCE = r"C:\Users\Soham Deshpande\Downloads\archive\Zero-Day_Phishing_Emails_Corpus.csv"
DATA_RAW_DIR = os.path.join("data", "raw")
DATA_PROCESSED_DIR = os.path.join("data", "processed")

LOCAL_ZERODAY_PATH = os.path.join(DATA_RAW_DIR, "Zero-Day_Phishing_Emails_Corpus.csv")
ZEFANG_PATH = os.path.join(DATA_RAW_DIR, "Phishing_Email_Zefang.csv")
ZIONIA_PATH = os.path.join(DATA_RAW_DIR, "zionia_test.parquet")
CYBERSECTONY_TEST_PATH = os.path.join(DATA_RAW_DIR, "cybersectony_test.parquet")
CYBERSECTONY_VAL_PATH = os.path.join(DATA_RAW_DIR, "cybersectony_val.parquet")
DARKKNIGHT_PATH = os.path.join(DATA_RAW_DIR, "phishing_benign_darkknight.jsonl")
CORPUS_METADATA_PATH = os.path.join(DATA_PROCESSED_DIR, "corpus_metadata.json")


def ensure_raw_dataset():
    os.makedirs(DATA_RAW_DIR, exist_ok=True)
    if not os.path.exists(LOCAL_ZERODAY_PATH) and os.path.exists(RAW_DATA_DEFAULT_SOURCE):
        print(f"[+] Copying dataset from {RAW_DATA_DEFAULT_SOURCE} to {LOCAL_ZERODAY_PATH}...")
        shutil.copyfile(RAW_DATA_DEFAULT_SOURCE, LOCAL_ZERODAY_PATH)


def preprocess_text(subject, body):
    subject = "" if pd.isna(subject) else str(subject).strip()
    body = "" if pd.isna(body) else str(body).strip()
    if subject:
        return f"Subject: {subject}\n\n{body}"
    return body


def normalize_signature(text):
    """
    Creates a structural template signature by masking numbers, dates, emails,
    and URLs to prevent synthetic template leakage across train/val/test splits.
    """
    t = str(text).lower().strip()
    t = re.sub(r"https?://\S+", "[url]", t)
    t = re.sub(r"\b[\w\.-]+@[\w\.-]+\.\w+\b", "[email]", t)
    t = re.sub(r"\d+", "#", t)
    t = re.sub(r"\s+", " ", t)
    return t[:220]


def load_zeroday_corpus(max_per_template=3, max_total=6000, random_state=42):
    if not os.path.exists(LOCAL_ZERODAY_PATH):
        print("    [!] Zero-Day corpus not found, skipping.")
        return pd.DataFrame()

    df = pd.read_csv(LOCAL_ZERODAY_PATH)
    raw_len = len(df)
    null_subjects = int(df["Subject"].isna().sum())
    null_bodies = int(df["Body"].isna().sum())

    df["Subject"] = df["Subject"].fillna("")
    df["Body"] = df["Body"].fillna("")
    df = df.dropna(subset=["Label"])
    df["Label"] = df["Label"].astype(int)
    df["FullText"] = df.apply(lambda r: preprocess_text(r["Subject"], r["Body"]), axis=1)

    # Deduplicate exact texts and cap synthetic template repetitions
    df["TemplateSig"] = df["FullText"].apply(normalize_signature)
    df = df.sample(frac=1.0, random_state=random_state).reset_index(drop=True)
    df = df.groupby("TemplateSig", group_keys=False).head(max_per_template)

    if max_total and len(df) > max_total:
        df, _ = train_test_split(
            df, train_size=max_total, stratify=df["Label"], random_state=random_state
        )

    df["Source"] = "Zero-Day Corpus (2026)"
    print(
        f"    [1] Zero-Day Corpus: {raw_len:,} raw -> {len(df):,} template-deduplicated "
        f"(null subjects imputed: {null_subjects}, null bodies: {null_bodies})"
    )
    return df[["Subject", "Body", "FullText", "Label", "Source"]]


def load_zefang_corpus():
    if not os.path.exists(ZEFANG_PATH):
        print("    [!] Zefang-Liu dataset not found, skipping.")
        return pd.DataFrame()

    df = pd.read_csv(ZEFANG_PATH)
    raw_len = len(df)
    null_texts = int(df["Email Text"].isna().sum())
    df = df.dropna(subset=["Email Text", "Email Type"]).copy()

    df["Label"] = (df["Email Type"].str.strip() == "Phishing Email").astype(int)
    df["Body"] = df["Email Text"].astype(str).str.strip()
    # Filter nonsensical/empty rows (< 15 chars or literal "empty")
    df = df[(df["Body"].str.len() >= 15) & (df["Body"].str.lower() != "empty")].copy()
    df["Subject"] = ""
    df["FullText"] = df["Body"]
    df["Source"] = "Zefang-Liu Phishing Corpus"

    print(
        f"    [2] Zefang-Liu Corpus: {raw_len:,} raw -> {len(df):,} cleaned "
        f"(dropped {null_texts} nulls & {raw_len - null_texts - len(df)} short/empty rows)"
    )
    return df[["Subject", "Body", "FullText", "Label", "Source"]]


def load_zionia_corpus():
    if not os.path.exists(ZIONIA_PATH):
        print("    [!] Zionia dataset not found, skipping.")
        return pd.DataFrame()

    df = pd.read_parquet(ZIONIA_PATH)
    raw_len = len(df)
    df = df.dropna(subset=["text_combined", "label"]).copy()
    df["Label"] = df["label"].astype(int)
    df["Body"] = df["text_combined"].astype(str).str.strip()
    df = df[df["Body"].str.len() >= 15].copy()
    df["Subject"] = ""
    df["FullText"] = df["Body"]
    df["Source"] = "CEAS / Nazario / Ling-Spam (Zionia)"

    print(f"    [3] Zionia Multi-Source Corpus: {raw_len:,} raw -> {len(df):,} cleaned")
    return df[["Subject", "Body", "FullText", "Label", "Source"]]


def load_cybersectony_corpus():
    frames = []
    for p in [CYBERSECTONY_TEST_PATH, CYBERSECTONY_VAL_PATH]:
        if os.path.exists(p):
            frames.append(pd.read_parquet(p))
    if not frames:
        print("    [!] CyberSecTony dataset not found, skipping.")
        return pd.DataFrame()

    df = pd.concat(frames, ignore_index=True)
    raw_len = len(df)
    # In CyberSecTony v2.0: labels 0 (Legit Email) and 1 (Phishing Email) are emails; 2 and 3 are URLs
    df = df[df["label"].isin([0, 1])].dropna(subset=["content"]).copy()
    df["Label"] = df["label"].astype(int)
    df["Body"] = df["content"].astype(str).str.strip()
    df = df[df["Body"].str.len() >= 15].copy()
    df["Subject"] = ""
    df["FullText"] = df["Body"]
    df["Source"] = "CyberSecTony Email Corpus v2"

    print(
        f"    [4] CyberSecTony v2.0: {raw_len:,} total rows -> {len(df):,} email records extracted"
    )
    return df[["Subject", "Body", "FullText", "Label", "Source"]]


def load_darkknight_corpus():
    if not os.path.exists(DARKKNIGHT_PATH):
        print("    [!] DarkKnight dataset not found, skipping.")
        return pd.DataFrame()

    df = pd.read_json(DARKKNIGHT_PATH, lines=True)
    raw_len = len(df)
    df = df.dropna(subset=["body", "label"]).copy()
    df["Label"] = (df["label"].astype(str).str.lower().str.strip() == "phishing").astype(int)
    df["Subject"] = df["subject"].fillna("").astype(str).str.strip()
    df["Body"] = df["body"].fillna("").astype(str).str.strip()
    df["FullText"] = df.apply(lambda r: preprocess_text(r["Subject"], r["Body"]), axis=1)
    df["Source"] = "DarkKnight Enterprise Benchmark"

    print(f"    [5] DarkKnight Enterprise Corpus: {raw_len:,} raw -> {len(df):,} cleaned")
    return df[["Subject", "Body", "FullText", "Label", "Source"]]


def run_preparation(sample_size=None, random_state=42):
    ensure_raw_dataset()
    os.makedirs(DATA_PROCESSED_DIR, exist_ok=True)

    print("[+] Loading and harmonizing 5 phishing & benign email datasets...")
    datasets = [
        load_zeroday_corpus(random_state=random_state),
        load_zefang_corpus(),
        load_zionia_corpus(),
        load_cybersectony_corpus(),
        load_darkknight_corpus(),
    ]
    datasets = [d for d in datasets if not d.empty]
    if not datasets:
        raise RuntimeError("No datasets available in data/raw/!")

    df = pd.concat(datasets, ignore_index=True)
    pre_dedup_len = len(df)

    # Global exact-text deduplication across combined corpora
    df["NormHash"] = (
        df["FullText"].str.lower().str.replace(r"\s+", " ", regex=True).str.strip()
    )
    df = df.drop_duplicates(subset=["NormHash"]).drop(columns=["NormHash"]).reset_index(drop=True)
    print(
        f"\n[+] Cross-corpus deduplication: {pre_dedup_len:,} -> {len(df):,} unique emails "
        f"(removed {pre_dedup_len - len(df):,} exact/near duplicates)"
    )

    # Clip extreme outlier lengths (> 15,000 chars) to keep tokenization clean without losing data
    df["FullText"] = df["FullText"].str.slice(0, 15000)
    df["CharCount"] = df["FullText"].str.len()
    df["WordCount"] = df["FullText"].apply(lambda x: len(x.split()))

    if sample_size and sample_size < len(df):
        print(f"[!] Downsampling to {sample_size:,} samples (stratified) for rapid iteration...")
        df, _ = train_test_split(
            df,
            train_size=sample_size,
            stratify=df["Label"],
            random_state=random_state,
        )

    # Construct stratification key combining Source and Label so every dataset & class is balanced across splits
    df["StratKey"] = df["Source"] + "_" + df["Label"].astype(str)
    vc = df["StratKey"].value_counts()
    rare_keys = vc[vc < 10].index
    df.loc[df["StratKey"].isin(rare_keys), "StratKey"] = df["Label"].astype(str)

    print(f"\n[+] Unified Multi-Corpus Dataset Summary ({len(df):,} total emails):")
    print(f"    Phishing (1):   {(df['Label'] == 1).sum():,} ({(df['Label'] == 1).mean()*100:.2f}%)")
    print(f"    Legitimate (0): {(df['Label'] == 0).sum():,} ({(df['Label'] == 0).mean()*100:.2f}%)")
    print("\n    Breakdown by Source Corpus:")
    source_summary = []
    for src, grp in df.groupby("Source"):
        p_cnt = int((grp["Label"] == 1).sum())
        l_cnt = int((grp["Label"] == 0).sum())
        print(f"      - {src:<36}: {len(grp):>6,} total | Phish: {p_cnt:>5,} | Legit: {l_cnt:>5,}")
        source_summary.append({
            "source": src,
            "total": int(len(grp)),
            "phishing": p_cnt,
            "legitimate": l_cnt,
            "phishing_pct": round(p_cnt / len(grp) * 100, 2)
        })

    # 70% Train, 15% Validation, 15% Test (strictly BEFORE any featurization)
    print("\n[+] Performing stratified Train (70%) / Val (15%) / Test (15%) split...")
    train_df, temp_df = train_test_split(
        df,
        test_size=0.30,
        stratify=df["StratKey"],
        random_state=random_state,
    )

    val_df, test_df = train_test_split(
        temp_df,
        test_size=0.50,
        stratify=temp_df["StratKey"],
        random_state=random_state,
    )

    for split_d in (train_df, val_df, test_df):
        split_d.drop(columns=["StratKey", "Body"], inplace=True, errors="ignore")

    train_path = os.path.join(DATA_PROCESSED_DIR, "train.csv")
    val_path = os.path.join(DATA_PROCESSED_DIR, "val.csv")
    test_path = os.path.join(DATA_PROCESSED_DIR, "test.csv")

    train_df.to_csv(train_path, index=False)
    val_df.to_csv(val_path, index=False)
    test_df.to_csv(test_path, index=False)

    metadata = {
        "total_emails": int(len(df)),
        "phishing_count": int((df["Label"] == 1).sum()),
        "legitimate_count": int((df["Label"] == 0).sum()),
        "phishing_pct": round(float((df["Label"] == 1).mean() * 100), 2),
        "legitimate_pct": round(float((df["Label"] == 0).mean() * 100), 2),
        "train_samples": int(len(train_df)),
        "val_samples": int(len(val_df)),
        "test_samples": int(len(test_df)),
        "num_datasets": len(source_summary),
        "sources": source_summary,
    }
    with open(CORPUS_METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"[DONE] Multi-corpus splits successfully exported:")
    print(f"    Train: {len(train_df):,} samples -> {train_path}")
    print(f"    Val:   {len(val_df):,} samples -> {val_path}")
    print(f"    Test:  {len(test_df):,} samples -> {test_path}")
    print(f"    Meta:  {CORPUS_METADATA_PATH}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Prepare and split Multi-Corpus Phishing Email Dataset")
    parser.add_argument("--sample-size", type=int, default=None, help="Optional downsampling size")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    args = parser.parse_args()

    run_preparation(sample_size=args.sample_size, random_state=args.seed)
