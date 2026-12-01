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
  X,
  ChevronDown,
  ChevronUp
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
  const [showKnowMore, setShowKnowMore] = useState(false);

  const [inputText, setInputText] = useState('');

  const scanSteps = [
    { label: 'Checking Sender & Links', desc: 'Scanning for fake domains and unsafe links', progress: 30 },
    { label: 'Analyzing Email Language', desc: 'Detecting urgency traps and password requests', progress: 68 },
    { label: 'Running AI Detection Model', desc: 'Calculating final safety score and verdict', progress: 100 }
  ];

  useEffect(() => {
    if (!isScanning) {
      setActiveScanStep(0);
      return;
    }
    setShowKnowMore(false);
    const interval = setInterval(() => {
      setActiveScanStep((prev) => (prev < scanSteps.length - 1 ? prev + 1 : prev));
    }, 650);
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
    const summary = `[PHISHSHIELD EMAIL CHECK]
Result: ${analysisResult.verdictBadge || analysisResult.verdict}
Risk Score: ${analysisResult.score}%
Model: ${analysisResult.engineSource || 'AI Detector'}`;
    navigator.clipboard.writeText(summary);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const metrics = analysisResult?.metrics || {};
  const isPhishing = analysisResult?.verdict === 'phishing';
  const isSuspicious = analysisResult?.verdict === 'suspicious';
  const highlights = analysisResult?.highlights || [];

  // Plain-English Reasons for Everyday Users
  const simpleReasons = isPhishing
    ? [
        'Uses urgent or threatening language (e.g., "account suspended" or "within 24 hours") to make you panic.',
        'Asks you to click a link or confirm private information like your password, bank, or account details.',
        highlights.length > 0
          ? `Contains ${highlights.length} suspicious trigger phrase(s): ${highlights.slice(0, 4).map(h => `"${h.text}"`).join(', ')}.`
          : 'Matches known phishing and scam email patterns.'
      ]
    : isSuspicious
    ? [
        'Contains unusual urgency or unfamiliar links that need extra caution.',
        'The sender address or request looks unusual compared to normal messages.'
      ]
    : [
        'No panic traps, fake urgency deadlines, or threats were found.',
        'Does not ask for passwords, banking details, or sensitive personal data.',
        'Language and structure match normal, safe email communication.'
      ];

  // Plain-English Next Steps for Everyday Users
  const simpleActions = isPhishing
    ? [
        'Do NOT click any links or download attachments in this email.',
        'Never enter your password, OTP, or bank details on the linked page.',
        'Delete this email or mark it as Spam / Phishing in your inbox.'
      ]
    : isSuspicious
    ? [
        'Double-check who sent this email before clicking any links.',
        'If it claims to be from a company or colleague, contact them directly through their official website or phone.'
      ]
    : [
        'This email looks safe to read and respond to normally.',
        'As always, avoid sharing passwords or private codes over email.'
      ];

  const vectorItems = [
    {
      id: 'urgency',
      title: 'Urgency & Pressure Tactics',
      score: metrics.urgencyScore !== undefined ? metrics.urgencyScore : (isPhishing ? 88 : (isSuspicious ? 60 : 5)),
      icon: Flame,
      finding: isPhishing ? 'High-pressure countdown or account lockout threat detected' : 'No pressure tactics found'
    },
    {
      id: 'nlp',
      title: 'Password & Data Request',
      score: metrics.contentScore !== undefined ? metrics.contentScore : (metrics.harvestingScore || (isPhishing ? 80 : (isSuspicious ? 50 : 10))),
      icon: Lock,
      finding: isPhishing ? 'Asks for login credentials, banking, or sensitive info' : 'No sensitive data requested'
    },
    {
      id: 'urls',
      title: 'Unsafe Link Risk',
      score: metrics.linksScore !== undefined ? metrics.linksScore : (isPhishing ? 94 : (isSuspicious ? 40 : 12)),
      icon: Globe,
      finding: isPhishing ? 'Contains suspicious or unverified external link' : 'Links appear safe'
    },
    {
      id: 'domain',
      title: 'Sender Impersonation',
      score: metrics.senderScore !== undefined ? metrics.senderScore : (isPhishing ? 82 : (isSuspicious ? 45 : 8)),
      icon: UserX,
      finding: isPhishing ? 'Sender address looks spoofed or untrusted' : 'Sender looks normal'
    }
  ];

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
                  ? 'bg-rose-600 text-white ring-2 ring-rose-400 shadow-lg'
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
    <div className="w-full flex-1 flex flex-col relative overflow-hidden">
      
      {/* ================================================================== */}
      {/* STAGE 1: HERO HOME PAGE                                            */}
      {/* ================================================================== */}
      {showInputStage && (
        <div className="relative flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
          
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
            <div className="lg:col-span-7 space-y-5 text-left">
              
              <div className="text-xs sm:text-sm font-mono font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-sky-300/85">
                AI POWERED CYBERSECURITY
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-extrabold tracking-tight leading-[1.06]">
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
              <div className="relative w-full max-w-[360px] lg:max-w-[400px] aspect-square flex items-center justify-center select-none">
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
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl p-8 flex flex-col items-center justify-center space-y-5 animate-in fade-in duration-200 text-center">
            <Loader2 className="w-12 h-12 text-sky-400 animate-spin" />
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {scanSteps[activeScanStep].label}...
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {scanSteps[activeScanStep].desc}
              </p>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-sky-400 transition-all duration-500 ease-out"
                style={{ width: `${scanSteps[activeScanStep].progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 3A: ERROR VIEW                                               */}
      {/* ================================================================== */}
      {!isScanning && !analysisResult && scanError && (
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] border border-rose-500/30 shadow-xl p-6 sm:p-8 flex flex-col items-center justify-center space-y-4 text-center animate-in fade-in duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                Could Not Reach AI Server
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
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={onAnalyze}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-all inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 3B: SIMPLE USER-FRIENDLY VERDICT + "KNOW MORE" EXPANDER      */}
      {/* ================================================================== */}
      {!isScanning && analysisResult && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-4 animate-in fade-in duration-200">
          
          {/* Back Button */}
          <div>
            <button
              type="button"
              onClick={onResetScan}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-sky-400 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-sky-400" />
              <span>Check Another Email</span>
            </button>
          </div>

          {/* PRIMARY SIMPLE SUMMARY CARD */}
          <div className={`rounded-3xl border-2 shadow-2xl overflow-hidden bg-white dark:bg-[#0B1528] ${
            isPhishing
              ? 'border-rose-500/75 shadow-rose-500/15'
              : isSuspicious
              ? 'border-amber-500/75 shadow-amber-500/15'
              : 'border-emerald-500/75 shadow-emerald-500/15'
          }`}>
            
            {/* 1. Big Clear Top Verdict Header */}
            <div className={`p-6 sm:p-7 border-b border-slate-200 dark:border-slate-700/90 flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
              isPhishing
                ? 'bg-gradient-to-r from-rose-500/25 via-rose-950/35 to-[#0D1A33]'
                : isSuspicious
                ? 'bg-gradient-to-r from-amber-500/25 via-amber-950/35 to-[#0D1A33]'
                : 'bg-gradient-to-r from-emerald-500/25 via-emerald-950/35 to-[#0D1A33]'
            }`}>
              <div className="flex items-start space-x-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isPhishing
                    ? 'bg-rose-500 text-white border-rose-300/70 shadow-lg shadow-rose-500/40'
                    : isSuspicious
                    ? 'bg-amber-500 text-slate-950 border-amber-300/70 shadow-lg shadow-amber-500/40'
                    : 'bg-emerald-500 text-white border-emerald-300/70 shadow-lg shadow-emerald-500/40'
                }`}>
                  {isPhishing ? (
                    <ShieldAlert className="w-8 h-8" />
                  ) : isSuspicious ? (
                    <AlertTriangle className="w-8 h-8" />
                  ) : (
                    <ShieldCheck className="w-8 h-8" />
                  )}
                </div>

                <div>
                  <span className={`inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5 ${
                    isPhishing
                      ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                      : isSuspicious
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                      : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                  }`}>
                    {isPhishing ? 'Danger · High Phishing Risk' : isSuspicious ? 'Caution · Suspicious Email' : 'Safe · Legitimate Email'}
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {isPhishing
                      ? 'This Email is Likely a Phishing Scam'
                      : isSuspicious
                      ? 'Be Careful With This Email'
                      : 'This Email Looks Safe'}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-200/90 mt-1">
                    {isPhishing
                      ? 'Our AI detected strong signs that this email is trying to trick you.'
                      : isSuspicious
                      ? 'This email has some unusual signs. Verify the sender before acting.'
                      : 'Our AI found no scam triggers, fake links, or threats in this message.'}
                  </p>
                </div>
              </div>

              {/* Simple Percentage Score Box */}
              <div className="shrink-0 p-3.5 rounded-2xl bg-white/90 dark:bg-[#081020] border border-slate-300 dark:border-slate-600/80 shadow-inner">
                <RiskGauge 
                  score={analysisResult.score} 
                  verdict={analysisResult.verdict} 
                  confidence={analysisResult.confidence} 
                />
              </div>
            </div>

            {/* 2. Distinct 2-Column Plain-English Summary: "Why?" + "What should you do?" */}
            <div className="p-6 sm:p-7 bg-slate-50/70 dark:bg-[#091224] grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Left: Why we flagged it */}
              <div className={`space-y-3 p-5 rounded-2xl bg-white dark:bg-[#12203B] border border-l-4 shadow-md ${
                isPhishing
                  ? 'border-rose-200 dark:border-rose-500/35 border-l-rose-500'
                  : isSuspicious
                  ? 'border-amber-200 dark:border-amber-500/35 border-l-amber-500'
                  : 'border-emerald-200 dark:border-emerald-500/35 border-l-emerald-500'
              }`}>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                  <AlertTriangle className={`w-4 h-4 ${isPhishing ? 'text-rose-500 dark:text-rose-400' : isSuspicious ? 'text-amber-500 dark:text-amber-400' : 'text-emerald-500 dark:text-emerald-400'}`} />
                  <span>{isPhishing ? 'Why is this email dangerous?' : isSuspicious ? 'Why is this flagged?' : 'Why is this email safe?'}</span>
                </h3>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  {simpleReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start space-x-2.5 leading-relaxed">
                      <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                        isPhishing ? 'bg-rose-400' : isSuspicious ? 'bg-amber-400' : 'bg-emerald-400'
                      }`} />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right: What to do next */}
              <div className="space-y-3 p-5 rounded-2xl bg-sky-50/80 dark:bg-[#102445] border border-sky-200 dark:border-sky-400/35 border-l-4 border-l-sky-400 shadow-md">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-500 dark:text-sky-400" />
                  <span>What should you do?</span>
                </h3>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-100">
                  {simpleActions.map((act, idx) => (
                    <li key={idx} className="flex items-start space-x-2.5 leading-relaxed">
                      <span className="font-bold text-sky-600 dark:text-sky-300">{idx + 1}.</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            {/* 3. "Know More" Toggle Bar at the bottom of the simple card */}
            <div className="px-6 py-4 bg-slate-100 dark:bg-[#142544] border-t border-slate-200 dark:border-sky-400/30 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                Want to see the exact highlighted words and deep AI scores?
              </span>

              <button
                type="button"
                onClick={() => setShowKnowMore(!showKnowMore)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/25 text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                <span>{showKnowMore ? 'Hide Details' : 'Know More'}</span>
                {showKnowMore ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {/* ============================================================== */}
            {/* 4. EXPANDABLE "KNOW MORE" DEEP ANALYSIS SECTION                */}
            {/* ============================================================== */}
            {showKnowMore && (
              <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-sky-400/25 bg-slate-200/60 dark:bg-[#060B16] space-y-5 animate-in fade-in duration-200">
                
                {/* A. Highlighted Email Content X-Ray Section Card */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#101E38] border border-slate-300 dark:border-sky-400/35 shadow-lg space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-700/80">
                    <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-900 dark:text-sky-300 flex items-center space-x-2">
                      <span className="p-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30">
                        <Eye className="w-3.5 h-3.5 text-sky-500 dark:text-sky-300" />
                      </span>
                      <span>Highlighted Suspicious Words in Email ({highlights.length})</span>
                    </h4>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                      Click any highlighted word to see why it was flagged
                    </span>
                  </div>

                  {selectedHighlight && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-400/50 text-xs leading-relaxed">
                      <span className="font-bold text-rose-600 dark:text-rose-300">"{selectedHighlight.text}"</span>
                      <span className="text-rose-700/80 dark:text-rose-200/80 font-semibold"> — {selectedHighlight.category}: </span>
                      <span className="text-slate-800 dark:text-slate-100">{selectedHighlight.reason}</span>
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#070E1D] border border-slate-300 dark:border-slate-600/80 text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-mono leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {emailData.subject && (
                      <div className="pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-700/90">
                        <span className="text-slate-500 dark:text-sky-300/80">Subject: </span>
                        <span className="font-bold">{renderHighlightedEmail(emailData.subject)}</span>
                      </div>
                    )}
                    {renderHighlightedEmail(emailData.body)}
                  </div>
                </div>

                {/* B. 4 Detailed Category Score Bars Section Card */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#101E38] border border-slate-300 dark:border-indigo-400/35 shadow-lg space-y-3.5">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-700/80">
                    <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-900 dark:text-indigo-300 flex items-center space-x-2">
                      <span className="p-1.5 rounded-lg bg-indigo-500/15 border border-indigo-400/30">
                        <Flame className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300" />
                      </span>
                      <span>Detailed Risk Breakdown</span>
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-300">
                      4 Threat Signals
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {vectorItems.map((item) => {
                      const Icon = item.icon;
                      const isHigh = item.score >= 60;
                      const isMedium = item.score >= 30 && item.score < 60;
                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-xl bg-slate-50 dark:bg-[#162747] border space-y-2.5 shadow-sm ${
                            isHigh
                              ? 'border-rose-300 dark:border-rose-500/45'
                              : isMedium
                              ? 'border-amber-300 dark:border-amber-500/45'
                              : 'border-emerald-300 dark:border-emerald-500/45'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="flex items-center space-x-2 text-slate-900 dark:text-white">
                              <Icon className={`w-4 h-4 ${isHigh ? 'text-rose-500 dark:text-rose-400' : isMedium ? 'text-amber-500 dark:text-amber-400' : 'text-emerald-500 dark:text-emerald-400'}`} />
                              <span>{item.title}</span>
                            </span>
                            <span className={`font-mono px-2 py-0.5 rounded-md ${
                              isHigh
                                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                                : isMedium
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            }`}>
                              {item.score}%
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#081020] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isHigh ? 'bg-gradient-to-r from-rose-500 to-pink-400' : isMedium ? 'bg-gradient-to-r from-amber-500 to-yellow-400' : 'bg-gradient-to-r from-emerald-500 to-teal-400'}`}
                              style={{ width: `${Math.max(5, item.score)}%` }}
                            />
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-200/90 leading-snug">
                            {item.finding}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* C. Technical Footer & Report Export */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#101E38] border border-slate-300 dark:border-slate-600/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-600 dark:text-slate-300">
                  <div>
                    AI Engine: <strong className="text-slate-900 dark:text-white">{analysisResult.engineSource || 'Linear SVM'}</strong> · Scan Time: {analysisResult.latency_ms || 1.2} ms
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#192D52] dark:hover:bg-[#223B6B] border border-slate-300 dark:border-sky-400/30 text-slate-800 dark:text-white font-semibold transition-colors cursor-pointer"
                    >
                      {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-sky-400" />}
                      <span>{copiedReport ? 'Copied' : 'Copy Report'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#192D52] dark:hover:bg-[#223B6B] border border-slate-300 dark:border-sky-400/30 text-slate-800 dark:text-white font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-400" />
                      <span>Download JSON</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
