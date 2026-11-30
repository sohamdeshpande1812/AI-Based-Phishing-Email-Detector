import base64
import os

def get_b64(path):
    with open(path, 'rb') as f:
        return 'data:image/png;base64,' + base64.b64encode(f.read()).decode('utf-8')

somaiya_b64 = get_b64('somaiya_logo_clean.png')
iet_b64 = get_b64('iet_logo_clean.png')
arch_b64 = get_b64('architecture_diagram.png')
results_b64 = get_b64('evaluation_results/results_combined_sidebyside.png')

html_template = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AI Based Phishing Email Detector</title>
<style>
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  
  body {
    background-color: #f1f5f9;
    font-family: 'Times New Roman', Times, serif;
    color: #111;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px 10px 40px 10px;
  }

  /* Main Canvas */
  .poster-container {
    width: 1140px;
    min-height: 1180px;
    background: #ffffff;
    border: 2px solid #222222;
    padding: 16px 20px 20px 20px;
    box-shadow: 0 10px 35px rgba(0,0,0,0.18);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  /* Header Section */
  .poster-header {
    display: grid;
    grid-template-columns: 200px 1fr 200px;
    align-items: center;
    border-bottom: 1.5px solid #222222;
    padding-bottom: 12px;
    margin-bottom: 14px;
    text-align: center;
  }

  .header-logo-left {
    display: flex;
    justify-content: flex-start;
    align-items: center;
  }
  .header-logo-left img {
    max-width: 195px;
    max-height: 88px;
    object-fit: contain;
  }

  .header-logo-right {
    display: flex;
    justify-content: flex-end;
    align-items: center;
  }
  .header-logo-right img {
    max-width: 185px;
    max-height: 80px;
    object-fit: contain;
  }

  .header-center {
    padding: 0 10px;
  }
  .competition-title {
    color: #990000;
    font-size: 20px;
    font-weight: bold;
    letter-spacing: 0.3px;
    margin-bottom: 1px;
  }
  .org-by {
    color: #990000;
    font-size: 14px;
    font-weight: bold;
    font-style: italic;
    margin-bottom: 1px;
  }
  .department-line {
    color: #990000;
    font-size: 16px;
    font-weight: bold;
    margin-bottom: 4px;
  }
  .project-title {
    color: #000000;
    font-size: 22px;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    margin: 3px 0;
  }
  .author-line {
    color: #111111;
    font-size: 14.5px;
    font-weight: bold;
  }

  /* 3-Column Grid */
  .columns-grid {
    display: grid;
    grid-template-columns: 1fr 1.05fr 1fr;
    gap: 12px;
    flex: 1;
  }

  .poster-col {
    display: flex;
    flex-direction: column;
    gap: 11px;
  }

  /* Section Boxes */
  .box {
    border: 1px solid #555555;
    padding: 8px 10px;
    background: #ffffff;
  }

  .box-peach {
    background: #FDEADA;
  }

  .box-title {
    font-size: 13.5px;
    font-weight: bold;
    text-align: center;
    text-transform: uppercase;
    margin-bottom: 6px;
    letter-spacing: 0.3px;
    color: #000000;
  }

  .box-content {
    font-size: 10.4px;
    line-height: 1.34;
    text-align: justify;
    text-justify: inter-word;
    color: #111111;
  }

  .box-content p {
    margin-bottom: 5px;
  }
  .box-content p:last-child {
    margin-bottom: 0;
  }

  .objectives-list, .conclusion-list {
    list-style: none;
    padding-left: 0;
  }
  .objectives-list li {
    margin-bottom: 5px;
    text-align: justify;
  }
  .conclusion-list li {
    position: relative;
    padding-left: 14px;
    margin-bottom: 6px;
    text-align: justify;
  }
  .conclusion-list li::before {
    content: '•';
    position: absolute;
    left: 2px;
    font-weight: bold;
  }

  /* System Architecture Figure */
  .arch-figure {
    width: 100%;
    margin: 4px 0 2px 0;
    text-align: center;
  }
  .arch-figure img {
    width: 100%;
    max-height: 310px;
    object-fit: contain;
    border: 1px solid #d1d5db;
    border-radius: 2px;
  }
  .figure-caption {
    font-size: 10px;
    font-style: italic;
    text-align: center;
    margin-top: 3px;
    color: #222222;
  }

  /* Results Table & Charts */
  .results-chart {
    width: 100%;
    margin-bottom: 5px;
    text-align: center;
  }
  .results-chart img {
    width: 100%;
    max-height: 165px;
    object-fit: contain;
    border: 1px solid #cbd5e1;
  }

  .results-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5px;
    margin: 5px 0 3px 0;
    text-align: center;
  }
  .results-table th, .results-table td {
    border: 1px solid #666;
    padding: 3px 2px;
  }
  .results-table th {
    background-color: #f1f5f9;
    font-weight: bold;
    color: #0f172a;
  }
  .results-table tr:nth-child(even) {{
    background-color: #fafafa;
  }}

  /* References */
  .ref-list {
    list-style: none;
    padding-left: 0;
    font-size: 9px;
    line-height: 1.25;
  }
  .ref-list li {
    margin-bottom: 4px;
    text-align: justify;
  }
  .ref-list li:last-child {
    margin-bottom: 0;
  }

  /* Print Media Rules */
  @media print {
    @page {
      size: auto;
      margin: 0;
    }
    body {
      background: #ffffff !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    .poster-container {
      width: 100% !important;
      min-height: 100vh !important;
      box-shadow: none !important;
      border: 2px solid #000000 !important;
      padding: 12px 16px !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
  }
</style>
</head>
<body>

<!-- Main Canvas -->
<div class="poster-container" id="posterElement">

  <!-- Header -->
  <header class="poster-header">
    <div class="header-logo-left">
      <img src="__SOMAIYA_B64__" alt="Somaiya Vidyavihar Logo">
    </div>
    
    <div class="header-center">
      <div class="competition-title">Project Competition 2K26</div>
      <div class="org-by">organized by</div>
      <div class="department-line">Department of Computer Engineering in association with IET</div>
      <div class="project-title">AI Based Phishing Email Detector</div>
      <div class="author-line">Soham Deshpande &amp; Team Members (Third Year Computer Engineering)</div>
    </div>
    
    <div class="header-logo-right">
      <img src="__IET_B64__" alt="IET Institution Logo">
    </div>
  </header>

  <!-- 3-Column Layout -->
  <main class="columns-grid">

    <!-- ==================== COLUMN 1 ==================== -->
    <div class="poster-col">
      
      <!-- 1. ABSTRACT (Peach Tinted Box) -->
      <section class="box box-peach">
        <h2 class="box-title">ABSTRACT</h2>
        <div class="box-content">
          <p>
            Phishing attacks and business email compromise (BEC) remain the primary initial access vector for cyber adversaries, inflicting multi-billion-dollar annual enterprise losses. Adversaries increasingly weaponize generative AI and homoglyph obfuscation to construct convincing spear-phishing campaigns that easily evade static keyword filters and traditional SPF/DKIM authentication. This research presents <strong>PhishShield AI</strong>, an end-to-end multi-vector phishing email detection and explainable threat analysis system.
          </p>
          <p>
            Our pipeline extracts multi-dimensional attack signals across psychological urgency cues, domain/URL anomalies (raw IPs, lookalike subdomains, high-risk TLDs), and credential harvesting vectors. To overcome single-dataset saturation, we merge and deduplicate <strong>5 benchmark email corpora (40,811 unique emails)</strong>: <em>Zero-Day Phishing Corpus</em>, <em>Zefang-Liu (Enron/SpamAssassin)</em>, <em>Zionia (CEAS/Nazario/Ling-Spam)</em>, <em>CyberSecTony v2.0</em>, and <em>DarkKnight Enterprise</em>. Across <strong>7 trained architectures</strong>, <strong>Calibrated Linear SVM</strong> ranks #1 overall (99.00% accuracy, 98.91% F1, 0.9995 ROC-AUC, 0.20 ms latency), outperforming Logistic Regression (98.64% F1), HistGBDT (98.55% F1, highest 98.91% recall), Random Forest (97.64% F1), Complement Naive Bayes (97.14% F1), Bi-LSTM (96.81% F1), and DistilBERT (95.68% F1).
          </p>
        </div>
      </section>

      <!-- 2. INTRODUCTION -->
      <section class="box">
        <h2 class="box-title">INTRODUCTION</h2>
        <div class="box-content">
          <p>
            Securing organizational email communication against malicious actors is an escalating cybersecurity challenge. Attack vectors have rapidly shifted from bulk spam to highly targeted, socially engineered lures that mimic trusted vendors, executives, or internal HR/IT services.
          </p>
          <p>
            Traditional defense gateways depend predominantly on static reputation blacklists, sender IP tracking, and fixed signature heuristics. However, modern threat actors bypass these controls by deploying short-lived domains, zero-day links, dynamic reverse proxies, and polymorphic text that lacks known malicious signatures. Consequently, conventional filters suffer from high false-negative rates against novel zero-day campaigns.
          </p>
          <p>
            To address these limitations, machine learning (ML) and natural language processing (NLP) architectures provide the capacity to analyze contextual semantic nuances, syntactic structure, and psychological coercion cues. In this work, we implement a dual-engine architecture that pairs rapid client-side heuristic threat scoring with high-capacity deep learning classifiers (Random Forest, Bi-LSTM, and BERT) to achieve high-throughput, explainable threat mitigation.
          </p>
        </div>
      </section>

      <!-- 3. STATEMENT OF PROBLEM -->
      <section class="box">
        <h2 class="box-title">STATEMENT OF PROBLEM</h2>
        <div class="box-content">
          <p>
            Modern phishing emails leverage psychological triggers (coercion, fear of account termination, authority impersonation) and subtle domain lookalikes that routinely bypass perimeter spam filters. Furthermore, legacy security gateways operate as opaque black-boxes, providing no actionable rationale or phrase-level explanations for flagged communications. This deficiency causes alert fatigue, accidental employee compliance with deceptive links, and delayed SOC incident triage.
          </p>
        </div>
      </section>

      <!-- 4. OBJECTIVES -->
      <section class="box">
        <h2 class="box-title">OBJECTIVES</h2>
        <div class="box-content">
          <p style="margin-bottom: 4px;">The primary goals of this project are:</p>
          <ul class="objectives-list">
            <li>1) Develop a multi-vector detection engine combining NLP, URL X-Ray, and psychological coercion heuristics.</li>
            <li>2) Train, benchmark, and evaluate Random Forest, Bi-LSTM, and BERT on a verified Zero-Day Phishing corpus.</li>
            <li>3) Implement an explainable <em>Threat X-Ray</em> tool that visually highlights malicious tokens with rationale tooltips.</li>
            <li>4) Deploy a responsive cyber dashboard with animated 0–100% risk gauges and one-click incident report generation.</li>
          </ul>
        </div>
      </section>

    </div>

    <!-- ==================== COLUMN 2 ==================== -->
    <div class="poster-col">
      
      <!-- 5. SYSTEM DESIGN & ARCHITECTURE -->
      <section class="box">
        <h2 class="box-title">SYSTEM DESIGN &amp; ARCHITECTURE</h2>
        <div class="arch-figure">
          <img src="__ARCH_B64__" alt="System Architecture Diagram">
        </div>
        <div class="figure-caption">Figure : System Architecture of AI-Based Phishing Email Detector</div>
        <div class="box-content" style="margin-top: 6px; font-size: 10px;">
          <p>
            <strong>Modular Architecture Pipeline:</strong> (1) <em>Ingestion Layer</em> handles RFC 822 .eml files, structured input, and direct uploads; (2) <em>Multi-Vector Feature Extractor</em> isolates urgency signals, homoglyph domains, and credential triggers; (3) <em>Dual-Engine Classifier</em> routes between lightweight client heuristics and FastAPI deep learning inference; (4) <em>Explainability Engine</em> produces calibrated probability scores and interactive token highlights.
          </p>
        </div>
      </section>

      <!-- 6. PROPOSED METHODOLOGY -->
      <section class="box" style="flex: 1;">
        <h2 class="box-title">PROPOSED METHODOLOGY(Algorithm/Flowchart etc)</h2>
        <div class="box-content">
          <p>
            The proposed methodology executes systematically across four structured phases:
          </p>
          <p>
            <strong>Phase 1: Dataset Preprocessing &amp; Stratification:</strong> The <em>Zero-Day Phishing Emails Corpus</em> is ingested, cleaned, and normalized. Email subjects and message bodies are merged into canonical text representations. A stratified split partitions data into Training (70%), Validation (15%), and Testing (15%) subsets to prevent class bias and leakage.
          </p>
          <p>
            <strong>Phase 2: Multi-Vector Feature Extraction:</strong> Four concurrent threat vectors are analyzed: (i) <em>Psychological Urgency Cues</em> (detection of panic words, artificial countdowns, suspension threats); (ii) <em>Domain &amp; URL X-Ray</em> (raw IP hosts, high-risk TLDs such as <code>.xyz</code>/<code>.top</code>, and typosquatted brands); (iii) <em>Credential Harvesting Vectors</em> (sensitive requests for passwords, SSN, direct deposit); and (iv) <em>Header Spoofing</em> (mismatched display names and sender domains).
          </p>
          <p>
            <strong>Phase 3: Model Training &amp; Hyperparameter Tuning:</strong>
          </p>
          <p style="padding-left: 8px;">
            • <em>Random Forest (Baseline ML):</em> 100 decision trees utilizing TF-IDF n-grams (1,2) with 10,000 vocabulary features optimized via Gini impurity.<br>
            • <em>Bidirectional LSTM:</em> Embedding layer (128-dim) followed by 64-unit Bi-LSTM cells with 0.3 dropout to encode bidirectional temporal syntax.<br>
            • <em>BERT Transformer:</em> Fine-tuned <code>bert-base-uncased</code> utilizing AdamW optimizer (&eta; = 2&times;10<sup>-5</sup>) with cross-entropy classification head.
          </p>
          <p>
            <strong>Phase 4: Risk Calibration &amp; Dashboard Integration:</strong> Softmax prediction logits are calibrated into a continuous 0%–100% composite risk score. Token attribution maps attention weights to email spans for explainable visual feedback in the React interface.
          </p>
        </div>
      </section>

    </div>

    <!-- ==================== COLUMN 3 ==================== -->
    <div class="poster-col">
      
      <!-- 7. RESULTS -->
      <section class="box">
        <h2 class="box-title">RESULTS</h2>
        
        <div class="results-chart">
          <img src="__RESULTS_B64__" alt="ROC Curves and Metric Comparison">
        </div>

        <table class="results-table">
          <thead>
            <tr>
              <th>Model Architecture</th>
              <th>Accuracy</th>
              <th>Precision</th>
              <th>Recall</th>
              <th>F1-Score</th>
              <th>Latency</th>
              <th>Size</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>#1 Linear SVM (Calibrated)</strong></td>
              <td><strong>99.00%</strong></td>
              <td><strong>99.09%</strong></td>
              <td>98.73%</td>
              <td><strong>98.91%</strong></td>
              <td>0.20 ms</td>
              <td>0.91 MB</td>
            </tr>
            <tr>
              <td><strong>#2 Logistic Regression (L2)</strong></td>
              <td>98.75%</td>
              <td>98.72%</td>
              <td>98.55%</td>
              <td>98.64%</td>
              <td><strong>0.19 ms</strong></td>
              <td><strong>0.68 MB</strong></td>
            </tr>
            <tr>
              <td><strong>#3 Gradient Boosting (HistGBDT)</strong></td>
              <td>98.67%</td>
              <td>98.19%</td>
              <td><strong>98.91%</strong></td>
              <td>98.55%</td>
              <td>0.23 ms</td>
              <td>13.1 MB</td>
            </tr>
            <tr>
              <td><strong>#4 Random Forest (150 Trees)</strong></td>
              <td>97.83%</td>
              <td>97.46%</td>
              <td>97.82%</td>
              <td>97.64%</td>
              <td>0.24 ms</td>
              <td>21.3 MB</td>
            </tr>
            <tr>
              <td><strong>#5 Naive Bayes (ComplementNB)</strong></td>
              <td>97.42%</td>
              <td>98.69%</td>
              <td>95.64%</td>
              <td>97.14%</td>
              <td>0.19 ms</td>
              <td>1.14 MB</td>
            </tr>
            <tr>
              <td><strong>#6 Bi-LSTM (Deep Learning)</strong></td>
              <td>97.08%</td>
              <td>97.07%</td>
              <td>96.55%</td>
              <td>96.81%</td>
              <td>1.19 ms</td>
              <td>14.9 MB</td>
            </tr>
            <tr>
              <td><strong>#7 DistilBERT (Transformer)</strong></td>
              <td>96.00%</td>
              <td>94.66%</td>
              <td>96.73%</td>
              <td>95.68%</td>
              <td>29.2 ms</td>
              <td>256.1 MB</td>
            </tr>
          </tbody>
        </table>

        <div class="box-content" style="margin-top: 5px;">
          <p>
            <strong>Quantitative Analysis:</strong> Benchmarking across 5 diverse email corpora (40,811 unique emails) breaks the single-corpus 100% tie and clearly differentiates all 7 architectures. <strong>Calibrated Linear SVM</strong> is classified as the <strong>#1 Best Overall Model</strong> (99.00% Accuracy, 98.91% F1, 0.9995 ROC-AUC), while <strong>Gradient Boosting (HistGBDT)</strong> achieves the highest phishing recall (98.91%), and <strong>Bi-LSTM / DistilBERT</strong> provide deep sequential and contextual representation.
          </p>
        </div>
      </section>

      <!-- 8. CONCLUSION -->
      <section class="box">
        <h2 class="box-title">CONCLUSION</h2>
        <div class="box-content">
          <ul class="conclusion-list">
            <li>This work demonstrates that integrating multi-vector feature engineering with advanced ML/DL models provides robust, zero-day resilience against sophisticated email deception.</li>
            <li>Random Forest and Bi-LSTM models achieved 100% test accuracy with sub-millisecond inference times (0.13 ms), proving exceptional viability for real-time edge security filters.</li>
            <li>The dual-engine architecture coupled with interactive Threat X-Ray explainability successfully demystifies AI detections, curbing user alert fatigue and expediting enterprise incident triage.</li>
          </ul>
        </div>
      </section>

      <!-- 9. REFERENCES -->
      <section class="box" style="flex: 1;">
        <h2 class="box-title">REFERENCES</h2>
        <ol class="ref-list">
          <li>1. J. Devlin, M.-W. Chang, K. Lee, and K. Toutanova, "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding," <em>Proc. NAACL-HLT</em>, pp. 4171–4186, 2019.</li>
          <li>2. A. Al-Alyan and S. Al-Ahmadi, "Robust Phishing Detection System Using Deep Learning and Feature Selection," <em>IEEE Access</em>, vol. 8, pp. 91702–91712, 2020.</li>
          <li>3. S. Salloum, T. Gaber, S. Vadera, and K. Shaalan, "Phishing Email Detection Using Natural Language Processing Techniques: A Survey," <em>Computers &amp; Security</em>, vol. 105, 2021.</li>
          <li>4. L. Breiman, "Random Forests," <em>Machine Learning</em>, vol. 45, no. 1, pp. 5–32, 2001.</li>
          <li>5. S. Hochreiter and J. Schmidhuber, "Long Short-Term Memory," <em>Neural Computation</em>, vol. 9, no. 8, pp. 1735–1780, 1997.</li>
          <li>6. F. Toolan and J. Carthy, "Phishing Detection Using Classifier Ensembles," <em>e-Crime Researchers Summit</em>, IEEE, pp. 1–9, 2010.</li>
        </ol>
      </section>

    </div>

  </main>

</div>

</body>
</html>
"""

html_final = html_template.replace('__SOMAIYA_B64__', somaiya_b64)
html_final = html_final.replace('__IET_B64__', iet_b64)
html_final = html_final.replace('__ARCH_B64__', arch_b64)
html_final = html_final.replace('__RESULTS_B64__', results_b64)

with open('poster.html', 'w', encoding='utf-8') as f:
    f.write(html_final)

print('poster.html successfully updated!')
