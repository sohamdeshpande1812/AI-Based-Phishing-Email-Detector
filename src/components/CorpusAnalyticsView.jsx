import React, { useState, useMemo } from 'react';
import { 
  Database, 
  ShieldCheck, 
  ShieldAlert, 
  ExternalLink,
  Filter,
  Search,
  PieChart,
  Tag,
  Flame,
  Lock,
  Globe,
  DollarSign,
  SlidersHorizontal,
  Layers
} from 'lucide-react';

export default function CorpusAnalyticsView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState('all'); // 'all' | 'phishing' | 'legitimate'
  const [selectedRow, setSelectedRow] = useState(null);

  const corpusStats = {
    totalEmails: "40,811",
    phishingCount: "18,736",
    phishingPct: 45.91,
    legitimateCount: "22,075",
    legitimatePct: 54.09,
    trainSplit: "28,567 (70%)",
    valSplit: "6,122 (15%)",
    testSplit: "6,122 (15%)",
    splitMethod: "Stratified by (SourceCorpus × Label), Template-Deduplicated (Seed 42)"
  };

  const datasetSources = [
    {
      name: "Zefang-Liu Phishing Email Corpus",
      records: "17,504",
      share: 42.9,
      phish: "6,529",
      legit: "10,975",
      origin: "Real-world Enron, SpamAssassin & Phishing archives",
      badge: "Real-World Benchmark",
      color: "bg-blue-500"
    },
    {
      name: "CEAS / Nazario / Ling-Spam (Zionia)",
      records: "16,475",
      share: 40.4,
      phish: "8,591",
      legit: "7,884",
      origin: "Multi-source CEAS, Nazario phishing & Nigerian 419 fraud",
      badge: "Multi-Corpus Hub",
      color: "bg-emerald-500"
    },
    {
      name: "Zero-Day Phishing Corpus (2026 Deduplicated)",
      records: "5,995",
      share: 14.7,
      phish: "3,070",
      legit: "2,925",
      origin: "Modern cloud SSO, OAuth & enterprise spear-phishing (template-capped)",
      badge: "Zero-Day Threats",
      color: "bg-amber-500"
    },
    {
      name: "CyberSecTony Phishing Email Detection v2.0",
      records: "637",
      share: 1.6,
      phish: "446",
      legit: "191",
      origin: "Curated adversarial email bodies & Enron corporate correspondence",
      badge: "Adversarial v2",
      color: "bg-purple-500"
    },
    {
      name: "DarkKnight Enterprise Attack Benchmark",
      records: "200",
      share: 0.5,
      phish: "100",
      legit: "100",
      origin: "Hand-annotated BEC, malware attachment & spoofed sender dataset",
      badge: "Annotated Enterprise",
      color: "bg-rose-500"
    }
  ];

  const threatVectors = [
    {
      title: "Credential Harvesting & Cloud SSO Lures",
      share: 34,
      risk: "High Risk",
      icon: Lock,
      color: "text-rose-500",
      barColor: "bg-rose-500",
      details: "Password expirations, fake Okta/Microsoft 365 portals, multi-factor credential captures."
    },
    {
      title: "Urgency, Financial Fraud & 419 Social Engineering",
      share: 29,
      risk: "High Risk",
      icon: Flame,
      color: "text-amber-500",
      barColor: "bg-amber-500",
      details: "24-hour termination deadlines, frozen bank balance warnings, wire transfer & diplomatic scams."
    },
    {
      title: "Business Email Compromise (BEC) & Invoicing",
      share: 21,
      risk: "High Risk",
      icon: DollarSign,
      color: "text-rose-500",
      barColor: "bg-rose-500",
      details: "Executive direct deposit overrides, fake supplier wire instructions, W-2 tax harvesting."
    },
    {
      title: "Brand Impersonation & Malicious URLs",
      share: 16,
      risk: "Suspicious",
      icon: Globe,
      color: "text-blue-500",
      barColor: "bg-blue-500",
      details: "PayPal, Amazon, FedEx shipping alerts with typosquatted lookalike domains (.xyz, .top)."
    }
  ];

  const highRiskTokens = [
    { token: "verify your account", count: 9420, weight: "critical" },
    { token: "account suspended", count: 8140, weight: "critical" },
    { token: "within 24 hours", count: 7850, weight: "high" },
    { token: "unauthorized login", count: 6910, weight: "high" },
    { token: "click here immediately", count: 6640, weight: "high" },
    { token: "password expires", count: 6120, weight: "high" },
    { token: "confirm identity", count: 5890, weight: "high" },
    { token: "wire transfer", count: 5540, weight: "medium" },
    { token: "urgent cooperation", count: 4920, weight: "medium" },
    { token: "security alert", count: 4730, weight: "medium" },
    { token: "bank account details", count: 4410, weight: "medium" },
    { token: "overdue invoice", count: 4120, weight: "medium" }
  ];

  const corpusDataset = [
    {
      id: "ZDAY-1042",
      source: "Zero-Day Corpus (2026)",
      sender: "security-alert@service-paypal-verify.com",
      subject: "URGENT: Your account has been suspended due to suspicious activity",
      label: "Phishing",
      riskBadge: "High Risk",
      vector: "Credential Theft",
      tokens: ["within 24 hours", "account suspended", "verify credentials"],
      date: "2026-10-14"
    },
    {
      id: "ZEFANG-4812",
      source: "Zefang-Liu Phishing Corpus",
      sender: "enron-research@enron.com",
      subject: "RE: Telephone interview with the Enron Corp. Research Group",
      label: "Legitimate",
      riskBadge: "Benign",
      vector: "Corporate Correspondence",
      tokens: ["research group", "interview schedule", "department"],
      date: "2026-10-15"
    },
    {
      id: "ZIONIA-3109",
      source: "CEAS / Nazario / Ling-Spam",
      sender: "col_kobia_aabuom@diplomatic-fund.org",
      subject: "CONFIDENTIAL: Urgent Foreign Investment & Security Consignment Assistance",
      label: "Phishing",
      riskBadge: "High Risk",
      vector: "419 Advance-Fee Fraud",
      tokens: ["urgent cooperation", "million dollars", "highly confidential"],
      date: "2026-10-15"
    },
    {
      id: "DARK-0002",
      source: "DarkKnight Enterprise Benchmark",
      sender: "billing@vendorpay.com",
      subject: "Invoice #3921 Overdue - Immediate Remittance Required",
      label: "Phishing",
      riskBadge: "High Risk",
      vector: "Malware Delivery / BEC",
      tokens: ["payment overdue", "invoice.exe", "download invoice"],
      date: "2026-10-16"
    },
    {
      id: "CYBER-2190",
      source: "CyberSecTony Email Corpus v2",
      sender: "affiliate-program@wealth-offer-direct.net",
      subject: "I saw your email on a website yesterday — exclusive financial program",
      label: "Phishing",
      riskBadge: "High Risk",
      vector: "Solicitation / Lure",
      tokens: ["joined a program", "financial return", "click link"],
      date: "2026-10-16"
    },
    {
      id: "ZDAY-2088",
      source: "Zero-Day Corpus (2026)",
      sender: "notifications@github.com",
      subject: "[GitHub] Dependabot alert resolved: CVE-2026-1128 in mini-project repository",
      label: "Legitimate",
      riskBadge: "Benign",
      vector: "Automated DevOps Alert",
      tokens: ["dependabot", "cve vulnerability", "closed and merged"],
      date: "2026-10-17"
    },
    {
      id: "ZEFANG-7901",
      source: "Zefang-Liu Phishing Corpus",
      sender: "linguistics-dept@university.edu",
      subject: "Call for Papers: Workshop on Computational Linguistics & Syntax",
      label: "Legitimate",
      riskBadge: "Benign",
      vector: "Academic Mailing List",
      tokens: ["call for papers", "submission deadline", "committee"],
      date: "2026-10-17"
    },
    {
      id: "DARK-0145",
      source: "DarkKnight Enterprise Benchmark",
      sender: "hr-ops@acmecorp.com",
      subject: "Updated Q4 Company Holiday Schedule & PTO Guidelines",
      label: "Legitimate",
      riskBadge: "Benign",
      vector: "Internal HR Bulletin",
      tokens: ["holiday schedule", "pto guidelines", "internal portal"],
      date: "2026-10-18"
    }
  ];

  const filteredRows = useMemo(() => {
    return corpusDataset.filter(row => {
      const matchesSearch = 
        row.sender.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.vector.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.tokens.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;
      if (filterClass === 'phishing') return row.label === 'Phishing';
      if (filterClass === 'legitimate') return row.label === 'Legitimate';
      return true;
    });
  }, [searchQuery, filterClass]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
        <div>
          <div className="flex items-center space-x-2.5">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              5 Merged Email Datasets · Zero Template Leakage
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Total Unified Corpus: 40,811 Unique Emails
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">
            5-Corpus Dataset Architecture & Threat Distribution
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
            To eliminate synthetic single-corpus overfitting and accurately differentiate our 7 ML models, we combined and deduplicated 5 distinct real-world and zero-day phishing email datasets totaling 40,811 unique emails.
          </p>
        </div>

        <a
          href="https://huggingface.co/datasets/zefang-liu/phishing-email-dataset"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/10 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20 transition-all shadow-xs self-start md:self-auto shrink-0"
        >
          <span>HuggingFace & Kaggle Sources</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </a>
      </div>

      {/* ==================================================================== */}
      {/* 1. DATASET OVERVIEW KPI CARDS (4 Cards)                             */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl space-y-1 cyber-bento-card">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Unified 5-Corpus Volume</span>
            <Database className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
            {corpusStats.totalEmails}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-sans">
            Deduplicated across 5 benchmark email corpora
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl space-y-1 cyber-bento-card">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phishing Samples</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-rose-500">
            {corpusStats.phishingCount}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-sans">
            {corpusStats.phishingPct}% adversarial attack distribution
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl space-y-1 cyber-bento-card">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Legitimate Control</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-emerald-500">
            {corpusStats.legitimateCount}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-sans">
            {corpusStats.legitimatePct}% Enron, Ling-Spam & enterprise clean emails
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl space-y-1 cyber-bento-card">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Held-Out Test Split</span>
            <Filter className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-amber-500">
            6,122
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-sans">
            15% strictly unseen multi-corpus test split (2,500 synced eval)
          </p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. FIVE INTEGRATED EMAIL CORPORA BREAKDOWN                          */}
      {/* ==================================================================== */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <Layers className="w-4 h-4 text-blue-500" />
              <span>5-Dataset Composition & Deduplication Breakdown</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              8,830 exact duplicates and 54,000 synthetic template clones were removed prior to Train (70%) / Val (15%) / Test (15%) splitting.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-500 font-bold">
            Stratified by (Corpus × Label)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
          {datasetSources.map((ds, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  {ds.badge}
                </span>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                  {ds.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ds.origin}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Clean Records:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{ds.records} ({ds.share}%)</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-rose-500">Phish: {ds.phish}</span>
                  <span className="text-emerald-500">Legit: {ds.legit}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-full ${ds.color} rounded-full`} style={{ width: `${Math.max(8, ds.share * 2)}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. TOP THREAT VECTORS & HIGH-RISK KEYWORD CLOUD                     */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <div className="lg:col-span-7 rounded-2xl bg-white/95 dark:bg-[#0F172A]/90 backdrop-blur-md border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <PieChart className="w-4 h-4 text-blue-500" />
              <span>Multi-Corpus Attack Vector Taxonomy</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">5-Dataset Aggregate</span>
          </div>

          <div className="space-y-3">
            {threatVectors.map((v, idx) => {
              const Icon = v.icon;
              return (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Icon className={`w-4 h-4 ${v.color}`} />
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{v.title}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-bold uppercase ${
                        v.risk === 'High Risk' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                      }`}>
                        {v.risk}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">{v.share}%</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                    {v.details}
                  </p>

                  <div className="w-full bg-slate-200 dark:bg-slate-900 rounded-full h-1.5 overflow-hidden">
                    <div className={`h-full ${v.barColor} rounded-full`} style={{ width: `${v.share * 2.5}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white/95 dark:bg-[#0F172A]/90 backdrop-blur-md border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <Tag className="w-4 h-4 text-emerald-500" />
              <span>Adversarial N-Gram Cloud (15,000 Features)</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">SVM & TF-IDF Weights</span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Highest-weighted discriminative tokens learned across the 28,567 multi-corpus training split:
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {highRiskTokens.map((item, idx) => (
              <div
                key={idx}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center space-x-1.5 shadow-xs transition-transform hover:scale-105 ${
                  item.weight === 'critical'
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                    : item.weight === 'high'
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                    : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
                }`}
              >
                <span>{item.token}</span>
                <span className="text-[10px] opacity-70 font-sans">({(item.count / 1000).toFixed(1)}k)</span>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Strict Featurization Pipeline:</span>
            <p>• 15,000 unigram/bigram TF-IDF features + 9 structural metadata cues fitted strictly on the 28,567 training emails.</p>
            <p>• 100-component Latent Semantic Analysis (TruncatedSVD) powers the Histogram Gradient Boosted Trees.</p>
          </div>
        </div>

      </div>

      {/* ==================================================================== */}
      {/* 4. INTERACTIVE DATASET EXPLORER                                     */}
      {/* ==================================================================== */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0F172A]/90 backdrop-blur-md border border-slate-200 dark:border-white/10 shadow-xl overflow-hidden transition-all duration-200">
        
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-50/80 dark:bg-slate-900/60">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-500" />
              <span>Multi-Corpus Sample Explorer</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Inspect representative samples across all 5 merged datasets.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search corpus, sender, subject..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center space-x-1 bg-slate-200/80 dark:bg-[#090D16] p-1 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-mono shrink-0">
              <button
                onClick={() => setFilterClass('all')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  filterClass === 'all' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterClass('phishing')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  filterClass === 'phishing' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Phish
              </button>
              <button
                onClick={() => setFilterClass('legitimate')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  filterClass === 'legitimate' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Clean
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-100/60 dark:bg-slate-950/40 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Sample ID</th>
                <th className="py-3 px-4">Source Dataset</th>
                <th className="py-3 px-4">Subject & Context</th>
                <th className="py-3 px-4">Attack Vector</th>
                <th className="py-3 px-4">Key N-Grams</th>
                <th className="py-3 px-4 text-right">Ground Truth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-sans">
              {filteredRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedRow(row)}
                  className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                    {row.id}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                    {row.source}
                  </td>
                  <td className="py-3 px-4 text-slate-900 dark:text-slate-100 font-medium max-w-sm truncate">
                    {row.subject}
                  </td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                    {row.vector}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {row.tokens.slice(0, 2).map((t, tIdx) => (
                        <span key={tIdx} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400">
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className={`text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                      row.label === 'Phishing'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                    }`}>
                      {row.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/10 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <span className="text-xs font-mono font-bold text-blue-500">{selectedRow.id} · {selectedRow.source}</span>
              <button
                onClick={() => setSelectedRow(null)}
                className="text-slate-400 hover:text-slate-200 text-xs font-mono font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div>
                <span className="text-slate-500">Sender:</span>
                <div className="text-slate-800 dark:text-slate-200 font-bold mt-0.5">{selectedRow.sender}</div>
              </div>
              <div>
                <span className="text-slate-500">Subject:</span>
                <div className="text-slate-800 dark:text-slate-200 font-bold mt-0.5">{selectedRow.subject}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-slate-500">Vector Category:</span>
                  <div className="text-slate-800 dark:text-slate-200 font-bold">{selectedRow.vector}</div>
                </div>
                <div>
                  <span className="text-slate-500">Ground Truth Label:</span>
                  <div className="text-rose-500 font-bold">{selectedRow.label}</div>
                </div>
              </div>
              <div className="pt-2">
                <span className="text-slate-500">Detected N-Gram Tokens:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {selectedRow.tokens.map((t, idx) => (
                    <span key={idx} className="px-2 py-1 rounded bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 text-rose-500 font-bold">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-end">
              <button
                onClick={() => setSelectedRow(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
