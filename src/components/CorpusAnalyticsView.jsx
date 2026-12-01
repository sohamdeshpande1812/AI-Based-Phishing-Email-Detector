import React, { useEffect, useState } from 'react';
import {
  Database,
  ShieldAlert,
  ShieldCheck,
  Layers,
  Filter,
  GitBranch
} from 'lucide-react';

const DATASET_INFO = {
  'Zefang-Liu Phishing Corpus': {
    displayName: 'Zefang-Liu Phishing Corpus',
    rawRecords: 18650,
    description: 'Real-world Enron, SpamAssassin, and phishing archive emails',
    note: 'Removed nulls & short/empty bodies'
  },
  'CEAS / Nazario / Ling-Spam (Zionia)': {
    displayName: 'CEAS / Nazario / Ling-Spam (Zionia)',
    rawRecords: 16498,
    description: 'Multi-source phishing, spam, and 419 fraud collections',
    note: 'Cleaned short/invalid rows'
  },
  'Zero-Day Corpus (2026)': {
    displayName: 'Zero-Day Phishing Emails Corpus (2026)',
    rawRecords: 60000,
    description: 'Modern cloud SSO, OAuth, and spear-phishing email dataset',
    note: 'Template-deduplicated & capped (max 3/template) to prevent leakage'
  },
  'CyberSecTony Email Corpus v2': {
    displayName: 'CyberSecTony Email Corpus v2.0',
    rawRecords: 80000,
    description: 'Curated adversarial phishing and corporate emails',
    note: 'Filtered out URL-only rows; kept email records'
  },
  'DarkKnight Enterprise Benchmark': {
    displayName: 'DarkKnight Enterprise Benchmark',
    rawRecords: 200,
    description: 'Hand-annotated enterprise BEC and spoofed sender benchmark',
    note: '100% retained (balanced 50/50)'
  }
};

const DEFAULT_METADATA = {
  total_emails: 40811,
  phishing_count: 18736,
  legitimate_count: 22075,
  phishing_pct: 45.91,
  legitimate_pct: 54.09,
  train_samples: 28567,
  val_samples: 6122,
  test_samples: 6122,
  num_datasets: 5,
  sources: [
    { source: 'Zefang-Liu Phishing Corpus', total: 17504, phishing: 6529, legitimate: 10975, phishing_pct: 37.3 },
    { source: 'CEAS / Nazario / Ling-Spam (Zionia)', total: 16475, phishing: 8591, legitimate: 7884, phishing_pct: 52.15 },
    { source: 'Zero-Day Corpus (2026)', total: 5995, phishing: 3070, legitimate: 2925, phishing_pct: 51.21 },
    { source: 'CyberSecTony Email Corpus v2', total: 637, phishing: 446, legitimate: 191, phishing_pct: 70.02 },
    { source: 'DarkKnight Enterprise Benchmark', total: 200, phishing: 100, legitimate: 100, phishing_pct: 50.0 }
  ]
};

export default function CorpusAnalyticsView() {
  const [meta, setMeta] = useState(DEFAULT_METADATA);

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const res = await fetch('/evaluation_results/model_comparison.json');
        if (res.ok) {
          const json = await res.json();
          if (json?.corpus_metadata?.sources?.length) {
            setMeta(json.corpus_metadata);
          }
        }
      } catch {
        // Use built-in verified metadata
      }
    };
    loadMetadata();
  }, []);

  const sources = [...meta.sources]
    .sort((a, b) => b.total - a.total)
    .map((s) => {
      const info = DATASET_INFO[s.source] || {
        displayName: s.source,
        rawRecords: s.total,
        description: 'Merged email benchmark dataset',
        note: 'Deduplicated'
      };
      return {
        ...s,
        ...info,
        sharePct: ((s.total / Math.max(1, meta.total_emails)) * 100).toFixed(1)
      };
    });

  const totalRaw = sources.reduce((sum, s) => sum + s.rawRecords, 0);

  const splits = [
    { label: 'Training Split', count: meta.train_samples, pct: 70, bar: 'from-blue-500 to-sky-400' },
    { label: 'Validation Split', count: meta.val_samples, pct: 15, bar: 'from-sky-400 to-cyan-400' },
    { label: 'Held-Out Test Split', count: meta.test_samples, pct: 15, bar: 'from-emerald-500 to-teal-400' }
  ];

  return (
    <div className="w-full flex-1 relative overflow-hidden">
      {/* Subtle Ambient Glow matching Home Page */}
      <div className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-blue-600/12 dark:bg-blue-500/12 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 -left-24 w-[420px] h-[420px] rounded-full bg-sky-500/10 dark:bg-sky-400/10 blur-[120px]" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-12 space-y-8 relative z-10">
        {/* Clean Hero Header */}
        <div className="space-y-3">
          <div className="text-xs font-mono font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-sky-300/85">
            TRAINING DATA OVERVIEW
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white">
            Dataset{' '}
            <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-blue-500 bg-clip-text text-transparent">
              Analytics
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 max-w-2xl leading-relaxed">
            Five real-world and zero-day phishing email datasets cleaned, deduplicated, and combined into a single balanced corpus.
          </p>
        </div>

        {/* 1. Core KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Clean Emails</span>
              <Database className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
              {meta.total_emails.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              From {totalRaw.toLocaleString()} raw records
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Phishing Emails</span>
              <ShieldAlert className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-3xl font-extrabold font-mono text-rose-500">
              {meta.phishing_count.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {meta.phishing_pct}% of unified dataset
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Legitimate Emails</span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-3xl font-extrabold font-mono text-emerald-500">
              {meta.legitimate_count.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {meta.legitimate_pct}% of unified dataset
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Datasets Merged</span>
              <Layers className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-extrabold font-mono text-sky-500 dark:text-sky-400">
              {meta.num_datasets}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              70% Train · 15% Val · 15% Test
            </p>
          </div>
        </div>

        {/* 2. All 5 Merged Datasets Table */}
        <div className="rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-sky-400/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                Integrated Datasets (5 Sources)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Raw record counts compared against deduplicated clean emails used for model training and testing.
              </p>
            </div>
            <span className="text-xs font-mono text-sky-600 dark:text-sky-400 font-semibold">
              {totalRaw.toLocaleString()} raw → {meta.total_emails.toLocaleString()} clean
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-sky-400/15 bg-slate-50/80 dark:bg-[#071022]/70 text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Dataset</th>
                  <th className="py-3.5 px-4">Raw Rows</th>
                  <th className="py-3.5 px-4">Clean Used</th>
                  <th className="py-3.5 px-4">Phishing / Safe</th>
                  <th className="py-3.5 px-5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-sky-400/10 text-sm">
                {sources.map((ds) => {
                  const phishPct = Math.round((ds.phishing / Math.max(1, ds.total)) * 100);
                  return (
                    <tr key={ds.source} className="hover:bg-slate-50 dark:hover:bg-sky-500/5 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {ds.displayName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {ds.description} · <span className="text-slate-600 dark:text-sky-300/80">{ds.note}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {ds.rawRecords.toLocaleString()}
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {ds.total.toLocaleString()}
                      </td>
                      <td className="py-4 px-4 min-w-[170px]">
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                          <span className="text-rose-500 font-semibold">{ds.phishing.toLocaleString()} phish</span>
                          <span className="text-emerald-500 font-semibold">{ds.legitimate.toLocaleString()} safe</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-emerald-500/30 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full"
                            style={{ width: `${phishPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right font-mono font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                        {ds.sharePct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Split & Deduplication Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Stratified Data Split */}
          <div className="rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-sky-400/15">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <GitBranch className="w-4 h-4 text-sky-400" />
                <span>Stratified Split</span>
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Seed 42 · No Leakage
              </span>
            </div>

            <div className="space-y-4">
              {splits.map((s) => (
                <div key={s.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{s.label}</span>
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">{s.count.toLocaleString()}</strong> ({s.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#071022] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${s.bar}`}
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
              Every dataset and class label is proportionally balanced across Train, Validation, and Test splits before feature extraction.
            </p>
          </div>

          {/* Right: Cleaning & Deduplication Summary */}
          <div className="rounded-2xl bg-white/95 dark:bg-[#0B162C]/85 backdrop-blur-md border border-slate-200 dark:border-sky-400/20 shadow-[0_8px_30px_rgba(2,132,199,0.06)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-sky-400/15">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                <Filter className="w-4 h-4 text-sky-400" />
                <span>Why Raw Rows Were Filtered</span>
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Data Hygiene
              </span>
            </div>

            <ul className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <li className="p-3 rounded-xl bg-slate-50 dark:bg-[#071022]/85 border border-slate-200/80 dark:border-sky-400/15 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Zero-Day Template Capping (60,000 → 5,995):</strong>{' '}
                Limited repeated synthetic email templates to at most 3 variations each so clones cannot leak between training and test splits.
              </li>
              <li className="p-3 rounded-xl bg-slate-50 dark:bg-[#071022]/85 border border-slate-200/80 dark:border-sky-400/15 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Email-Only Filtering (CyberSecTony 80,000 → 637):</strong>{' '}
                Removed standalone URL entries and kept only full email records, along with dropping empty bodies from Zefang-Liu.
              </li>
              <li className="p-3 rounded-xl bg-slate-50 dark:bg-[#071022]/85 border border-slate-200/80 dark:border-sky-400/15 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Cross-Dataset Deduplication:</strong>{' '}
                Normalized whitespace and removed exact duplicate emails across all 5 sources to produce 40,811 unique messages.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
