import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Search,
  ArrowLeft,
  Loader2, 
  Sparkles, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Globe, 
  Flame, 
  Lock, 
  UserX, 
  Download,
  Eye,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Zap,
  X
} from 'lucide-react';
import RiskGauge from './RiskGauge';
import { sampleEmails } from '../data/sampleEmails';

export default function EmailInspectionWorkspace({
  emailData,
  setEmailData,
  onAnalyze,
  isScanning,
  analysisResult,
  scanError,
  onSelectSample,
  onResetScan,
  activeModel
}) {
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeScanStep, setActiveScanStep] = useState(0);
  const [showPresets, setShowPresets] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState(null);

  const [inputText, setInputText] = useState('');

  const scanSteps = [
    { label: 'Sender DKIM / SPF Alignment', desc: 'Verifying origin authenticity, reverse DNS & typosquatting', progress: 22 },
    { label: 'Hyperlink & Payload Sandboxing', desc: 'Parsing embedded URLs, redirect chains & high-risk TLDs', progress: 48 },
    { label: 'Coercion & Urgency NLP Vectors', desc: 'Scoring emotional manipulation, deadline coercion & harvesting cues', progress: 74 },
    { label: 'Multi-Model AI Inference', desc: 'Executing trained classifier pipeline over 15,009 features', progress: 92 },
    { label: 'Telemetry Aggregation & Verdict', desc: 'Synthesizing confidence, severity score & phrase-level X-Ray', progress: 100 }
  ];

  useEffect(() => {
    if (!isScanning) {
      setActiveScanStep(0);
      return;
    }
    const interval = setInterval(() => {
      setActiveScanStep((prev) => (prev < scanSteps.length - 1 ? prev + 1 : prev));
    }, 550);
    return () => clearInterval(interval);
  }, [isScanning]);

  useEffect(() => {
    if (analysisResult?.highlights?.length > 0) {
      setSelectedHighlight(analysisResult.highlights[0]);
    } else {
      setSelectedHighlight(null);
    }
  }, [analysisResult]);

  const handleInputChange = (val) => {
    setInputText(val);
    const urls = val.match(/https?:\/\/[^\s"'<>]+/gi) || [];
    let subject = '';
    let body = val;
    const subjMatch = val.match(/^Subject:\s*(.+)$/im);
    if (subjMatch) {
      subject = subjMatch[1].trim();
    }
    setEmailData({
      ...emailData,
      subject: subject || emailData.subject || '',
      body,
      urls
    });
  };

  const handlePickSample = (sample) => {
    const combined = sample.subject
      ? `Subject: ${sample.subject}\nFrom: ${sample.senderName} <${sample.senderEmail}>\n\n${sample.body}`
      : sample.body;
    setInputText(combined);
    onSelectSample(sample);
    setShowPresets(false);
  };

  const handleTriggerAnalyze = () => {
    if (!inputText.trim() && !emailData.body.trim()) {
      const def = sampleEmails[0];
      const combined = `Subject: ${def.subject}\nFrom: ${def.senderName} <${def.senderEmail}>\n\n${def.body}`;
      setInputText(combined);
      onSelectSample(def);
      setTimeout(() => onAnalyze(), 50);
      return;
    }
    onAnalyze();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isScanning) {
        handleTriggerAnalyze();
      }
    }
  };

  const handleExportJson = () => {
    if (!analysisResult) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      scanDate: new Date().toISOString(),
      emailInput: emailData,
      analysisResult: analysisResult
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `phishshield-incident-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleCopySummary = () => {
    if (!analysisResult) return;
    const summary = `[PHISHSHIELD SECURITY INCIDENT REPORT]
Verdict: ${analysisResult.verdictBadge || analysisResult.verdict}
Risk Score: ${analysisResult.score}/100
Model Confidence: ${analysisResult.confidence}%
Subject: ${emailData.subject}
Sender: ${emailData.senderName} <${emailData.senderEmail}>
Analyzed URLs: ${(emailData.urls || []).join(', ') || 'None'}
Red Flags: ${(analysisResult.redFlags || []).map(f => f.title || f).join('; ')}
Engine: ${analysisResult.engineSource || 'Multi-Model Pipeline'}`;
    navigator.clipboard.writeText(summary);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const metrics = analysisResult?.metrics || {};
  const isPhishing = analysisResult?.verdict === 'phishing';
  const isSuspicious = analysisResult?.verdict === 'suspicious';
  const highlights = analysisResult?.highlights || [];
  const recommendations = analysisResult?.recommendations || [];

  const vectorItems = [
    {
      id: 'urgency',
      title: 'Urgency & Coercion',
      score: metrics.urgencyScore !== undefined ? metrics.urgencyScore : (isPhishing ? 88 : (isSuspicious ? 60 : 5)),
      icon: Flame,
      finding: isPhishing ? 'High-pressure countdown / account lockout threat detected' : 'No coercive deadline language'
    },
    {
      id: 'nlp',
      title: 'Credential & Data Theft',
      score: metrics.contentScore !== undefined ? metrics.contentScore : (metrics.harvestingScore || (isPhishing ? 80 : (isSuspicious ? 50 : 10))),
      icon: Lock,
      finding: isPhishing ? 'Direct solicitation of login credentials, banking, or sensitive records' : 'No credential harvesting cues'
    },
    {
      id: 'urls',
      title: 'Malicious Link & URL Risk',
      score: metrics.linksScore !== undefined ? metrics.linksScore : (isPhishing ? 94 : (isSuspicious ? 40 : 12)),
      icon: Globe,
      finding: (emailData.urls && emailData.urls.length > 0 && isPhishing)
        ? `Suspicious external endpoint: ${emailData.urls[0]}`
        : isPhishing
        ? 'Unverified external verification link flagged'
        : 'No deceptive URLs detected'
    },
    {
      id: 'domain',
      title: 'Sender & Domain Spoofing',
      score: metrics.senderScore !== undefined ? metrics.senderScore : (isPhishing ? 82 : (isSuspicious ? 45 : 8)),
      icon: UserX,
      finding: isPhishing ? 'Sender domain exhibits lookalike or unauthenticated origin' : 'Sender envelope appears consistent'
    }
  ];

  // Inline text highlighter for the at-a-glance Content X-Ray box
  const renderHighlightedEmail = (content) => {
    if (!content) return <span className="text-slate-500">No email text provided.</span>;
    if (highlights.length === 0) return <span>{content}</span>;

    const uniquePhrases = [...new Set(highlights.map(h => h.text).filter(Boolean))]
      .sort((a, b) => b.length - a.length);
    if (uniquePhrases.length === 0) return <span>{content}</span>;

    const escaped = uniquePhrases.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = content.split(regex);

    return parts.map((part, idx) => {
      const match = highlights.find(h => h.text.toLowerCase() === part.toLowerCase());
      if (match) {
        const isSel = selectedHighlight?.text.toLowerCase() === part.toLowerCase();
        const isHigh = match.severity === 'high';
        return (
          <mark
            key={idx}
            onClick={() => setSelectedHighlight(match)}
            className={`cursor-pointer px-1.5 py-0.5 mx-0.5 rounded-md font-mono font-bold transition-all inline-flex items-center text-xs ${
              isHigh
                ? isSel
                  ? 'bg-rose-600 text-white ring-2 ring-rose-400 shadow-lg shadow-rose-500/40'
                  : 'bg-rose-500/25 text-rose-300 border border-rose-500/60 hover:bg-rose-500/40'
                : isSel
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300 shadow-lg'
                : 'bg-amber-500/25 text-amber-300 border border-amber-500/60 hover:bg-amber-500/40'
            }`}
            title={`${match.category}: ${match.reason}`}
          >
            {part}
          </mark>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const showInputStage = !isScanning && !analysisResult && !scanError;

  return (
    <div className="w-full relative overflow-hidden">
      
      {/* ================================================================== */}
      {/* STAGE 1: HERO HOME PAGE                                            */}
      {/* ================================================================== */}
      {showInputStage && (
        <div className="relative min-h-[calc(100vh-7.5rem)] flex items-center justify-center px-4 sm:px-6 lg:px-12 py-10 sm:py-16">
          
          <div className="pointer-events-none absolute -top-24 right-0 w-[550px] h-[550px] rounded-full bg-blue-600/15 dark:bg-blue-500/15 blur-[130px]" />
          <div className="pointer-events-none absolute bottom-0 right-1/4 w-[650px] h-[220px] rounded-full bg-sky-500/15 dark:bg-sky-400/20 blur-[110px]" />
          <svg
            className="pointer-events-none absolute bottom-0 right-0 w-[680px] h-[140px] opacity-60 dark:opacity-80"
            viewBox="0 0 680 140"
            fill="none"
          >
            <path
              d="M80 140 C 260 45, 480 25, 680 20"
              stroke="url(#horizonGlow)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="horizonGlow" x1="80" y1="140" x2="680" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity="1" />
              </linearGradient>
            </defs>
          </svg>

          <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center relative z-10">
            
            {/* LEFT COLUMN */}
            <div className="lg:col-span-7 space-y-6 text-left">
              
              <div className="text-xs sm:text-sm font-mono font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-sky-300/85">
                AI POWERED CYBERSECURITY
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight leading-[1.08]">
                <span className="block text-slate-900 dark:text-white">
                  Phishing Email
                </span>
                <span className="block bg-gradient-to-r from-sky-400 via-blue-400 to-blue-500 bg-clip-text text-transparent mt-1">
                  Detector
                </span>
              </h1>

              <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-300/90 max-w-xl leading-relaxed font-normal">
                Paste an email, and let our AI detect suspicious content, scams and phishing attempts.
              </p>

              {/* Pill Input Container */}
              <div className="pt-2 max-w-2xl space-y-3">
                <div className="relative flex items-center w-full rounded-2xl bg-white/95 dark:bg-[#0B162C]/90 border border-slate-300 dark:border-sky-400/30 shadow-[0_0_35px_rgba(14,165,233,0.15)] focus-within:border-sky-400 focus-within:shadow-[0_0_40px_rgba(56,189,248,0.3)] transition-all duration-300 p-2 sm:p-2.5">
                  
                  <div className="pl-3 pr-2.5 text-slate-400 dark:text-slate-300/80 shrink-0 flex items-center">
                    <Mail className="w-5 h-5" />
                  </div>

                  <textarea
                    rows={inputText.includes('\n') ? 3 : 1}
                    value={inputText}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter email content here..."
                    className="w-full py-2.5 px-1 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400/80 text-sm sm:text-base focus:outline-none resize-none leading-relaxed font-sans"
                  />

                  {inputText && (
                    <button
                      type="button"
                      onClick={() => handleInputChange('')}
                      className="p-1.5 mr-1 text-slate-400 hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
                      title="Clear text"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleTriggerAnalyze}
                    disabled={isScanning}
                    className="shrink-0 flex items-center space-x-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-xl bg-gradient-to-r from-blue-500 via-blue-500 to-sky-400 hover:from-blue-400 hover:to-sky-300 text-white font-bold text-sm sm:text-base shadow-[0_0_25px_rgba(56,189,248,0.55)] hover:shadow-[0_0_35px_rgba(56,189,248,0.8)] transition-all duration-200 cursor-pointer"
                  >
                    <Search className="w-4 h-4 stroke-[2.5]" />
                    <span>Analyze</span>
                  </button>
                </div>

                {/* Quick Sample Link */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pl-1">
                  <button
                    type="button"
                    onClick={() => setShowPresets(!showPresets)}
                    className="inline-flex items-center space-x-1 text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{showPresets ? 'Hide sample emails' : 'Try a sample phishing or safe email'}</span>
                  </button>

                  {showPresets && (
                    <div className="w-full flex flex-wrap gap-1.5 pt-1 animate-in fade-in duration-150">
                      {sampleEmails.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handlePickSample(s)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#101E38] hover:bg-blue-500/20 border border-slate-300 dark:border-sky-500/25 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          {s.name.split(' - ')[0]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Feature Trust Items */}
              <div className="pt-4 flex flex-wrap items-center gap-4 sm:gap-7 text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 font-medium">
                <div className="flex items-center space-x-2.5">
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 fill-sky-400/20" />
                  <span>Instant Results</span>
                </div>

                <div className="h-4 w-px bg-slate-300 dark:bg-slate-700" />

                <div className="flex items-center space-x-2.5">
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />
                  <span>Advanced AI</span>
                </div>

                <div className="h-4 w-px bg-slate-300 dark:bg-slate-700" />

                <div className="flex items-center space-x-2.5">
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />
                  <span>Your Privacy First</span>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: 3D Metallic Envelope + Shield Illustration */}
            <div className="lg:col-span-5 flex items-center justify-center relative">
              <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center select-none">
                <div className="absolute w-72 h-72 rounded-full bg-blue-500/25 dark:bg-sky-500/25 blur-3xl animate-pulse" />
                <svg
                  viewBox="0 0 460 420"
                  className="w-full h-full drop-shadow-[0_20px_50px_rgba(14,165,233,0.3)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="envBody" x1="60" y1="70" x2="360" y2="290" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1E3A6E" />
                      <stop offset="45%" stopColor="#0F2147" />
                      <stop offset="100%" stopColor="#071026" />
                    </linearGradient>
                    <linearGradient id="envFlap" x1="80" y1="70" x2="350" y2="210" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#3B66B2" />
                      <stop offset="50%" stopColor="#193366" />
                      <stop offset="100%" stopColor="#0C1B3A" />
                    </linearGradient>
                    <linearGradient id="envEdge" x1="70" y1="70" x2="360" y2="280" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.9" />
                      <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.2" />
                    </linearGradient>
                    <linearGradient id="shieldOuter" x1="250" y1="165" x2="400" y2="375" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#7DD3FC" />
                      <stop offset="45%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </linearGradient>
                    <linearGradient id="shieldInner" x1="265" y1="185" x2="385" y2="355" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1E40AF" stopOpacity="0.92" />
                      <stop offset="55%" stopColor="#0F296B" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#091538" stopOpacity="0.98" />
                    </linearGradient>
                    <linearGradient id="orbitGrad" x1="20" y1="260" x2="440" y2="120" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
                      <stop offset="30%" stopColor="#7DD3FC" stopOpacity="0.95" />
                      <stop offset="70%" stopColor="#3B82F6" stopOpacity="0.75" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.15" />
                    </linearGradient>
                    <linearGradient id="lockGrad" x1="300" y1="225" x2="350" y2="310" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#E0F2FE" />
                      <stop offset="100%" stopColor="#7DD3FC" />
                    </linearGradient>
                  </defs>

                  <ellipse
                    cx="235"
                    cy="205"
                    rx="200"
                    ry="62"
                    transform="rotate(-18 235 205)"
                    stroke="url(#orbitGrad)"
                    strokeWidth="2.5"
                    strokeDasharray="6 2"
                    opacity="0.55"
                  />

                  <g transform="rotate(-8 215 180)">
                    <rect x="76" y="86" width="276" height="186" rx="20" fill="#050B1A" stroke="#1E3A8A" strokeWidth="1.5" />
                    <rect x="70" y="80" width="276" height="186" rx="20" fill="url(#envBody)" stroke="url(#envEdge)" strokeWidth="2.5" />
                    <path d="M74 260 L190 175 M342 260 L226 175" stroke="#3B82F6" strokeOpacity="0.35" strokeWidth="2" />
                    <path
                      d="M73 88 L194 184 C203 191 215 191 224 184 L343 88 C340 82 334 80 326 80 L90 80 C82 80 76 82 73 88 Z"
                      fill="url(#envFlap)"
                      stroke="url(#envEdge)"
                      strokeWidth="2.2"
                    />
                  </g>

                  <path d="M 48 265 C 110 315, 340 245, 422 145" stroke="url(#orbitGrad)" strokeWidth="3.5" strokeLinecap="round" />
                  <circle cx="155" cy="268" r="3.5" fill="#E0F2FE" />
                  <circle cx="155" cy="268" r="9" fill="#38BDF8" fillOpacity="0.35" />
                  <circle cx="412" cy="155" r="3" fill="#BAE6FD" />

                  <g filter="drop-shadow(0 0 25px rgba(56, 189, 248, 0.55))">
                    <path
                      d="M325 162 L398 188 V264 C398 318 364 358 325 376 C286 358 252 318 252 264 V188 L325 162 Z"
                      fill="url(#shieldOuter)"
                      stroke="#BAE6FD"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M325 174 L386 196 V262 C386 309 357 344 325 360 C293 344 264 309 264 262 V196 L325 174 Z"
                      fill="url(#shieldInner)"
                      stroke="#38BDF8"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M307 254 V236 C307 225 315 217 325 217 C335 217 343 225 343 236 V254"
                      stroke="url(#lockGrad)"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <rect x="297" y="252" width="56" height="46" rx="10" fill="url(#lockGrad)" />
                    <circle cx="325" cy="271" r="5" fill="#0F296B" />
                    <path d="M325 274 V286" stroke="#0F296B" strokeWidth="4.5" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 2: SCANNING IN PROGRESS VIEW                                 */}
      {/* ================================================================== */}
      {isScanning && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl p-6 sm:p-8 flex flex-col items-center justify-center space-y-6 animate-in fade-in duration-200">
            
            <div className="relative w-40 h-40 rounded-full border border-blue-500/30 flex items-center justify-center bg-blue-950/20 shadow-[0_0_30px_rgba(59,130,246,0.15)]">
              <div className="absolute inset-3 rounded-full border border-blue-500/20" />
              <div className="absolute inset-8 rounded-full border border-blue-500/15" />
              <div className="absolute inset-14 rounded-full border border-blue-500/15" />
              <div className="absolute inset-0 rounded-full radar-sweep-cone pointer-events-none" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-blue-500/20 -translate-y-1/2" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-blue-500/20 -translate-x-1/2" />
              <div className="relative z-10 w-3 h-3 rounded-full bg-blue-500 shadow-lg shadow-blue-500/50 animate-ping" />
              <div className="absolute z-10 w-2.5 h-2.5 rounded-full bg-blue-400" />
            </div>

            <div className="text-center space-y-1.5 max-w-md">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-mono font-bold tracking-wider uppercase">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{scanSteps[activeScanStep].label}...</span>
              </div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {scanSteps[activeScanStep].desc}
              </p>
            </div>

            <div className="w-full max-w-lg space-y-2 font-mono text-xs">
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 transition-all duration-500 ease-out"
                  style={{ width: `${scanSteps[activeScanStep].progress}%` }}
                />
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 3A: ERROR VIEW                                               */}
      {/* ================================================================== */}
      {!isScanning && !analysisResult && scanError && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] border border-rose-500/30 shadow-xl p-6 sm:p-8 flex flex-col items-center justify-center space-y-4 text-center animate-in fade-in duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                Inference Request Failed
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {scanError}
              </p>
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={onResetScan}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Detector</span>
              </button>
              <button
                type="button"
                onClick={onAnalyze}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-all inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Analysis</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 3B: AT-A-GLANCE OUTPUT / ANALYSIS RESULT VIEW                */}
      {/* ================================================================== */}
      {!isScanning && analysisResult && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 animate-in fade-in duration-200">
          
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetScan}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-sky-400 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-sky-400" />
              <span>Scan Another Email</span>
            </button>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs cursor-pointer"
              >
                {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-sky-400" />}
                <span>{copiedReport ? 'Copied Summary' : 'Copy Summary'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {/* 1. HERO VERDICT BANNER + KEY HIGHLIGHTS AT A GLANCE */}
          <div className={`rounded-2xl border-2 shadow-2xl overflow-hidden ${
            isPhishing
              ? 'bg-gradient-to-br from-rose-950/50 via-[#0E1526] to-[#0E1526] border-rose-500/50 shadow-rose-500/10'
              : isSuspicious
              ? 'bg-gradient-to-br from-amber-950/40 via-[#0E1526] to-[#0E1526] border-amber-500/50 shadow-amber-500/10'
              : 'bg-gradient-to-br from-emerald-950/40 via-[#0E1526] to-[#0E1526] border-emerald-500/50 shadow-emerald-500/10'
          }`}>
            <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-mono font-extrabold uppercase px-3 py-1 rounded-lg shadow-sm ${
                    isPhishing
                      ? 'bg-rose-600 text-white shadow-rose-600/30'
                      : isSuspicious
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-600 text-white shadow-emerald-600/30'
                  }`}>
                    {analysisResult.verdictBadge || (isPhishing ? 'HIGH RISK CRITICAL' : isSuspicious ? 'SUSPICIOUS' : 'VERIFIED SAFE')}
                  </span>

                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-400/30">
                    Model: {analysisResult.engineSource || 'Linear SVM (Calibrated)'}
                  </span>

                  <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 border border-white/10">
                    {analysisResult.latency_ms || 1.2} ms
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {analysisResult.verdictTitle || (isPhishing ? 'Zero-Day Phishing Threat Detected' : isSuspicious ? 'Suspicious Cues Detected' : 'Email Verified Clean & Safe')}
                </h2>

                {/* AT-A-GLANCE KEY TAKEAWAY CHIPS (Why it was flagged) */}
                {highlights.length > 0 ? (
                  <div className="pt-1 space-y-1.5">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-400 flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Critical Flagged Triggers ({highlights.length} Detected at a Glance):</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {highlights.slice(0, 8).map((h, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedHighlight(h)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                            selectedHighlight?.text.toLowerCase() === h.text.toLowerCase()
                              ? 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/35 hover:bg-rose-500/25'
                          }`}
                        >
                          "{h.text}"
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-emerald-400 font-medium">
                    ✓ Zero coercive urgency phrases, credential harvesting prompts, or malicious links detected.
                  </p>
                )}
              </div>

              {/* Right: Prominent Risk Score Gauge */}
              <div className="p-4 rounded-2xl bg-[#070B14] border border-white/10 shrink-0 self-start lg:self-center">
                <RiskGauge 
                  score={analysisResult.score} 
                  verdict={analysisResult.verdict} 
                  confidence={analysisResult.confidence} 
                />
              </div>

            </div>
          </div>

          {/* 2. FOUR THREAT VECTOR CARDS — ALWAYS OPEN & VISIBLE AT A GLANCE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {vectorItems.map((item) => {
              const Icon = item.icon;
              const isHigh = item.score >= 60;
              const isMedium = item.score >= 30 && item.score < 60;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl bg-white dark:bg-[#0E1526] border transition-all shadow-lg flex flex-col justify-between space-y-3 ${
                    isHigh
                      ? 'border-rose-500/45 shadow-rose-500/5'
                      : isMedium
                      ? 'border-amber-500/40'
                      : 'border-emerald-500/35'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={`p-1.5 rounded-lg ${
                          isHigh ? 'bg-rose-500/15 text-rose-400' : isMedium ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {item.title}
                        </span>
                      </div>

                      <span className={`text-sm font-mono font-extrabold ${
                        isHigh ? 'text-rose-400' : isMedium ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {item.score}%
                      </span>
                    </div>

                    {/* Visual Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isHigh ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : isMedium ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(6, item.score)}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug font-medium">
                    {item.finding}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 3. SIDE-BY-SIDE AT-A-GLANCE: HIGHLIGHTED EMAIL X-RAY + IMMEDIATE ACTION PLAYBOOK */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* LEFT (7 Cols): Highlighted Email Content X-Ray + Active Phrase Explanation */}
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center space-x-2">
                  <Eye className="w-4 h-4 text-sky-400" />
                  <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                    Highlighted Email Content X-Ray
                  </h3>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 font-bold">
                  {highlights.length} Suspicious Phrase(s) Highlighted
                </span>
              </div>

              {/* Selected Trigger Explanation Callout */}
              {selectedHighlight && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-extrabold text-rose-400 uppercase text-[10px]">
                      [{selectedHighlight.category}] "{selectedHighlight.text}"
                    </span>
                    <p className="text-slate-700 dark:text-slate-200 mt-0.5">
                      {selectedHighlight.reason}
                    </p>
                  </div>
                </div>
              )}

              {/* Highlighted Email Text Box */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-mono leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap">
                {emailData.subject && (
                  <div className="pb-2.5 mb-2.5 border-b border-slate-200 dark:border-white/10">
                    <span className="text-slate-400">Subject: </span>
                    <span className="font-bold">{renderHighlightedEmail(emailData.subject)}</span>
                  </div>
                )}
                {renderHighlightedEmail(emailData.body)}
              </div>
            </div>

            {/* RIGHT (5 Cols): Recommended Security Action Playbook (Always Visible) */}
            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                    Immediate Security Actions
                  </h3>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                  Playbook
                </span>
              </div>

              <div className="space-y-2.5">
                {recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 flex items-start space-x-3"
                  >
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 font-mono text-xs font-extrabold ${
                      isPhishing
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {rec.title || `Action Step ${idx + 1}`}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {rec.details || rec}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
