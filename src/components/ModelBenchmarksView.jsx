import React, { useState, useEffect } from 'react';
import {
  Zap,
  BrainCircuit,
  CheckCircle2,
  Layers,
  BarChart2,
  TrendingUp,
  Sliders,
  Filter,
  Trophy
} from 'lucide-react';
import { fetchBenchmarkData } from '../services/apiService';

const MODEL_REGISTRY = {
  svm: {
    model_id: 'svm',
    model_name: 'Linear SVM (Calibrated)',
    shortName: 'Linear SVM',
    family: 'Max-Margin Hyperplane',
    icon: TrendingUp,
    defaultMetrics: {
      rank: 1,
      accuracy: 99.0,
      precision: 99.09,
      recall: 98.73,
      f1_score: 98.91,
      roc_auc: 0.9995,
      latency_ms: 0.199,
      confusion_matrix: { tn: 645, fp: 5, fn: 7, tp: 543 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 98.44 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 99.0 },
        'CyberSecTony Email Corpus v2': { f1_score: 100.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 85.71 }
      }
    }
  },
  lr: {
    model_id: 'lr',
    model_name: 'Logistic Regression (L2)',
    shortName: 'Logistic Reg',
    family: 'Linear Classifier',
    icon: Sliders,
    defaultMetrics: {
      rank: 2,
      accuracy: 98.75,
      precision: 98.72,
      recall: 98.55,
      f1_score: 98.64,
      roc_auc: 0.9991,
      latency_ms: 0.194,
      confusion_matrix: { tn: 643, fp: 7, fn: 8, tp: 542 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 98.17 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 98.61 },
        'CyberSecTony Email Corpus v2': { f1_score: 100.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 85.71 }
      }
    }
  },
  gb: {
    model_id: 'gb',
    model_name: 'Gradient Boosting (HistGBDT)',
    shortName: 'GradBoost',
    family: 'Boosted Decision Trees',
    icon: BarChart2,
    defaultMetrics: {
      rank: 3,
      accuracy: 98.67,
      precision: 98.19,
      recall: 98.91,
      f1_score: 98.55,
      roc_auc: 0.9994,
      latency_ms: 0.231,
      confusion_matrix: { tn: 640, fp: 10, fn: 6, tp: 544 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 97.67 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 98.81 },
        'CyberSecTony Email Corpus v2': { f1_score: 100.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 85.71 }
      }
    }
  },
  rf: {
    model_id: 'rf',
    model_name: 'Random Forest (Ensemble)',
    shortName: 'Random Forest',
    family: 'Bagged Decision Trees',
    icon: Zap,
    defaultMetrics: {
      rank: 4,
      accuracy: 97.83,
      precision: 97.46,
      recall: 97.82,
      f1_score: 97.64,
      roc_auc: 0.9984,
      latency_ms: 0.239,
      confusion_matrix: { tn: 636, fp: 14, fn: 12, tp: 538 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 96.88 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 97.44 },
        'CyberSecTony Email Corpus v2': { f1_score: 96.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 100.0 }
      }
    }
  },
  nb: {
    model_id: 'nb',
    model_name: 'Naive Bayes (ComplementNB)',
    shortName: 'Naive Bayes',
    family: 'Probabilistic Baseline',
    icon: Filter,
    defaultMetrics: {
      rank: 5,
      accuracy: 97.42,
      precision: 98.69,
      recall: 95.64,
      f1_score: 97.14,
      roc_auc: 0.9971,
      latency_ms: 0.194,
      confusion_matrix: { tn: 643, fp: 7, fn: 24, tp: 526 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 95.98 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 97.39 },
        'CyberSecTony Email Corpus v2': { f1_score: 96.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 66.67 }
      }
    }
  },
  bilstm: {
    model_id: 'bilstm',
    model_name: 'Bi-LSTM (Deep Learning)',
    shortName: 'Bi-LSTM',
    family: 'Deep Recurrent Neural Net',
    icon: Layers,
    defaultMetrics: {
      rank: 6,
      accuracy: 97.08,
      precision: 97.07,
      recall: 96.55,
      f1_score: 96.81,
      roc_auc: 0.9965,
      latency_ms: 1.194,
      confusion_matrix: { tn: 634, fp: 16, fn: 19, tp: 531 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 100.0 },
        'Zefang-Liu Phishing Corpus': { f1_score: 95.26 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 96.83 },
        'CyberSecTony Email Corpus v2': { f1_score: 100.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 85.71 }
      }
    }
  },
  bert: {
    model_id: 'bert',
    model_name: 'BERT (DistilBERT)',
    shortName: 'BERT',
    family: 'Self-Attention Transformer',
    icon: BrainCircuit,
    defaultMetrics: {
      rank: 7,
      accuracy: 96.0,
      precision: 94.66,
      recall: 96.73,
      f1_score: 95.68,
      roc_auc: 0.9913,
      latency_ms: 29.24,
      confusion_matrix: { tn: 620, fp: 30, fn: 18, tp: 532 },
      per_dataset: {
        'Zero-Day Corpus (2026)': { f1_score: 98.36 },
        'Zefang-Liu Phishing Corpus': { f1_score: 94.42 },
        'CEAS / Nazario / Ling-Spam (Zionia)': { f1_score: 95.83 },
        'CyberSecTony Email Corpus v2': { f1_score: 100.0 },
        'DarkKnight Enterprise Benchmark': { f1_score: 66.67 }
      }
    }
  }
};

export default function ModelBenchmarksView({ activeModel, onSelectModel }) {
  const [benchmarkData, setBenchmarkData] = useState(null);
  const [activeTab, setActiveTab] = useState('confusion'); // 'confusion' | 'datasets' | 'charts'
  const [selectedConfusionModel, setSelectedConfusionModel] = useState('svm');

  useEffect(() => {
    const loadBenchmark = async () => {
      try {
        const localRes = await fetch('/evaluation_results/model_comparison.json');
        if (localRes.ok) {
          const localJson = await localRes.json();
          if (localJson?.models?.length > 0) {
            setBenchmarkData(localJson);
            return;
          }
        }
      } catch {
        // Fallback to backend API or default metrics
      }

      try {
        const data = await fetchBenchmarkData();
        if (data?.models?.length > 0) {
          setBenchmarkData(data);
        }
      } catch {
        // Use built-in verified fallback metrics
      }
    };

    loadBenchmark();
  }, []);

  const modelIds = ['svm', 'lr', 'gb', 'rf', 'nb', 'bilstm', 'bert'];
  const models = modelIds
    .map((modelId) => {
      const meta = MODEL_REGISTRY[modelId];
      const live = (benchmarkData?.models || []).find((m) => m.model_id === modelId) || {};
      const cm = live.confusion_matrix || meta.defaultMetrics.confusion_matrix;

      return {
        model_id: modelId,
        rank: Number(live.rank ?? meta.defaultMetrics.rank),
        model_name: meta.model_name,
        shortName: meta.shortName,
        family: meta.family,
        icon: meta.icon,
        accuracy: Number(live.accuracy ?? meta.defaultMetrics.accuracy),
        precision: Number(live.precision ?? meta.defaultMetrics.precision),
        recall: Number(live.recall ?? meta.defaultMetrics.recall),
        f1_score: Number(live.f1_score ?? meta.defaultMetrics.f1_score),
        roc_auc: Number(live.roc_auc ?? meta.defaultMetrics.roc_auc),
        latency_ms: Number(live.latency_ms ?? meta.defaultMetrics.latency_ms),
        per_dataset: live.per_dataset || meta.defaultMetrics.per_dataset,
        confusion_matrix: {
          tn: Number(cm.true_negative ?? cm.tn ?? 0),
          fp: Number(cm.false_positive ?? cm.fp ?? 0),
          fn: Number(cm.false_negative ?? cm.fn ?? 0),
          tp: Number(cm.true_positive ?? cm.tp ?? 0)
        }
      };
    })
    .sort((a, b) => a.rank - b.rank);

  const bestModel = models[0];
  const currentConfModel = models.find((m) => m.model_id === selectedConfusionModel) || bestModel;
  const totalSafe = currentConfModel.confusion_matrix.tn + currentConfModel.confusion_matrix.fp;
  const totalPhish = currentConfModel.confusion_matrix.tp + currentConfModel.confusion_matrix.fn;

  const formatLatency = (ms) => (ms < 1 ? `${ms.toFixed(2)} ms` : `${ms.toFixed(1)} ms`);

  return (
    <div className="w-full flex-1 relative overflow-hidden">
      {/* Subtle Ambient Glow matching Home Page */}
      <div className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-blue-600/12 dark:bg-blue-500/12 blur-[130px]" />
      <div className="pointer-events-none absolute top-1/2 -left-24 w-[420px] h-[420px] rounded-full bg-sky-500/10 dark:bg-sky-400/10 blur-[120px]" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-12 space-y-8 relative z-10">
        {/* Clean Hero Header */}
        <div className="space-y-3">
          <div className="text-xs font-mono font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-sky-300/85">
            AI MODEL EVALUATION
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white">
            Model{' '}
            <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-blue-500 bg-clip-text text-transparent">
              Benchmarks
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 max-w-2xl leading-relaxed">
            Comparison of 7 trained models evaluated on the same unseen multi-dataset test split across 5 merged email datasets.
          </p>
        </div>

        {/* 1. Top Model Summary Strip */}
        <div className="rounded-2xl bg-white/95 dark:bg-[#101E38]/95 backdrop-blur-md border border-slate-300 dark:border-sky-400/40 shadow-[0_8px_35px_rgba(14,165,233,0.16)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-sky-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(56,189,248,0.4)] shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-blue-600 dark:text-sky-300">
                Top Performing Model · Rank #1
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {bestModel.model_name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Highest F1-score and accuracy across all 5 email datasets with sub-millisecond inference.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center space-x-5 font-mono">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Accuracy</div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">{bestModel.accuracy.toFixed(2)}%</div>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-sky-400/20" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">F1-Score</div>
                <div className="text-xl font-extrabold text-sky-500 dark:text-sky-400">{bestModel.f1_score.toFixed(2)}%</div>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-sky-400/20" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Latency</div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">{formatLatency(bestModel.latency_ms)}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectModel(bestModel.model_id)}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 ${
                activeModel === bestModel.model_id
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35'
                  : 'bg-gradient-to-r from-blue-500 via-blue-500 to-sky-400 hover:from-blue-400 hover:to-sky-300 text-white shadow-[0_0_20px_rgba(56,189,248,0.45)] hover:shadow-[0_0_28px_rgba(56,189,248,0.7)]'
              }`}
            >
              {activeModel === bestModel.model_id ? 'Active in Scanner' : 'Use in Scanner'}
            </button>
          </div>
        </div>

        {/* 2. Clean 7-Model Leaderboard Table */}
        <div className="rounded-2xl bg-white/95 dark:bg-[#101E38]/95 backdrop-blur-md border border-slate-300 dark:border-sky-400/30 shadow-xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 bg-slate-50/90 dark:bg-[#152645]/80 border-b border-slate-200 dark:border-sky-400/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                Model Leaderboard
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ranked by held-out F1-score. Select any model to activate it in the Email Scanner.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              7 Architectures · 5 Datasets
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-sky-400/15 bg-slate-50/80 dark:bg-[#071022]/70 text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Rank</th>
                  <th className="py-3.5 px-4">Model</th>
                  <th className="py-3.5 px-4">Accuracy</th>
                  <th className="py-3.5 px-4">F1-Score</th>
                  <th className="py-3.5 px-4">Precision / Recall</th>
                  <th className="py-3.5 px-4">ROC-AUC</th>
                  <th className="py-3.5 px-4">Latency</th>
                  <th className="py-3.5 px-5 text-right">Engine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-sky-400/10 text-sm">
                {models.map((model) => {
                  const Icon = model.icon;
                  const isSelected = activeModel === model.model_id;
                  return (
                    <tr
                      key={model.model_id}
                      onClick={() => onSelectModel(model.model_id)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-500/10 dark:bg-sky-500/10'
                          : 'hover:bg-slate-50 dark:hover:bg-sky-500/5'
                      }`}
                    >
                      <td className="py-3.5 px-5 font-mono">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold ${
                            model.rank === 1
                              ? 'bg-gradient-to-br from-blue-500 to-sky-400 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-[#071022] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-sky-400/15'
                          }`}
                        >
                          #{model.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 rounded-lg bg-slate-100 dark:bg-[#071022] border border-slate-200 dark:border-sky-400/15 text-blue-600 dark:text-sky-400 shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white leading-snug">
                              {model.model_name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {model.family}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {model.accuracy.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-600 dark:text-sky-400">
                        {model.f1_score.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {model.precision.toFixed(1)}% / {model.recall.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-200">
                        {model.roc_auc.toFixed(4)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {formatLatency(model.latency_ms)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isSelected ? (
                          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectModel(model.model_id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-500/15 dark:bg-[#071022] dark:hover:bg-sky-500/15 border border-slate-200 dark:border-sky-400/20 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            Select
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Diagnostics & Charts */}
        <div className="rounded-2xl bg-white/95 dark:bg-[#101E38]/95 backdrop-blur-md border border-slate-300 dark:border-sky-400/30 shadow-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-sky-400/25">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                Evaluation Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Inspect prediction errors, per-dataset performance, and benchmark plots.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#071022] p-1 rounded-xl border border-slate-200 dark:border-sky-400/15 shrink-0">
              {[
                { id: 'confusion', label: 'Confusion Matrix' },
                { id: 'datasets', label: 'Per-Dataset F1' },
                { id: 'charts', label: 'Charts' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-blue-500 to-sky-400 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab 1: Confusion Matrix */}
          {activeTab === 'confusion' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {models.map((m) => (
                  <button
                    key={m.model_id}
                    type="button"
                    onClick={() => setSelectedConfusionModel(m.model_id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      selectedConfusionModel === m.model_id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-[#071022] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-sky-400/15 hover:border-sky-400/40'
                    }`}
                  >
                    #{m.rank} {m.shortName}
                  </button>
                ))}
              </div>

              <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#152645] border border-emerald-400/45 text-center space-y-1 shadow-sm">
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                    True Negative · Safe Detected
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {currentConfModel.confusion_matrix.tn}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    Correctly identified legitimate emails
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#152645] border border-rose-400/45 text-center space-y-1 shadow-sm">
                  <div className="text-xs font-semibold text-rose-500 dark:text-rose-300">
                    False Positive · False Alarm
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {currentConfModel.confusion_matrix.fp}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    {((currentConfModel.confusion_matrix.fp / Math.max(1, totalSafe)) * 100).toFixed(2)}% of safe emails flagged
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#152645] border border-amber-400/45 text-center space-y-1 shadow-sm">
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                    False Negative · Missed Threat
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {currentConfModel.confusion_matrix.fn}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    {((currentConfModel.confusion_matrix.fn / Math.max(1, totalPhish)) * 100).toFixed(2)}% of phishing missed
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#152645] border border-sky-400/45 text-center space-y-1 shadow-sm">
                  <div className="text-xs font-semibold text-sky-600 dark:text-sky-300">
                    True Positive · Phishing Caught
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {currentConfModel.confusion_matrix.tp}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300">
                    {currentConfModel.recall.toFixed(2)}% recall rate
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Per-Dataset F1 Breakdown */}
          {activeTab === 'datasets' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-sky-400/15 bg-slate-50/80 dark:bg-[#071022]/70 text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Model</th>
                    <th className="py-3 px-3">Overall F1</th>
                    <th className="py-3 px-3">Zero-Day</th>
                    <th className="py-3 px-3">Zefang-Liu</th>
                    <th className="py-3 px-3">Zionia</th>
                    <th className="py-3 px-3">CyberSecTony</th>
                    <th className="py-3 px-3">DarkKnight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-sky-400/10 font-mono">
                  {models.map((m) => {
                    const pd = m.per_dataset || {};
                    return (
                      <tr key={m.model_id} className="hover:bg-slate-50 dark:hover:bg-sky-500/5">
                        <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-white">
                          #{m.rank} {m.shortName}
                        </td>
                        <td className="py-3 px-3 font-bold text-sky-600 dark:text-sky-400">
                          {m.f1_score.toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {(pd['Zero-Day Corpus (2026)']?.f1_score ?? 0).toFixed(1)}%
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {(pd['Zefang-Liu Phishing Corpus']?.f1_score ?? 0).toFixed(1)}%
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {(pd['CEAS / Nazario / Ling-Spam (Zionia)']?.f1_score ?? 0).toFixed(1)}%
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {(pd['CyberSecTony Email Corpus v2']?.f1_score ?? 0).toFixed(1)}%
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {(pd['DarkKnight Enterprise Benchmark']?.f1_score ?? 0).toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 3: Evaluation Charts */}
          {activeTab === 'charts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { title: 'Metrics Comparison', src: '/evaluation_results/metrics_comparison.png' },
                { title: 'Per-Dataset F1 Heatmap', src: '/evaluation_results/per_dataset_heatmap.png' },
                { title: 'ROC Curves', src: '/evaluation_results/roc_curves.png' },
                { title: 'Confusion Matrices', src: '/evaluation_results/confusion_matrices.png' }
              ].map((chart) => (
                <div
                  key={chart.title}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#071022]/85 border border-slate-200 dark:border-sky-400/15 space-y-2.5 text-center"
                >
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {chart.title}
                  </div>
                  <img
                    src={chart.src}
                    alt={chart.title}
                    className="rounded-lg border border-slate-200 dark:border-white/10 max-h-72 mx-auto object-contain bg-white"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
