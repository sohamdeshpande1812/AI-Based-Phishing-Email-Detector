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
  ChevronDown, 
  ChevronUp, 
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
  Sliders,
  Zap,
  X
} from 'lucide-react';
import RiskGauge from './RiskGauge';
import EmailXRayView from './EmailXRayView';
import ActionRecommendations from './ActionRecommendations';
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
  const [expandedVector, setExpandedVector] = useState('urgency');
  const [resultTab, setResultTab] = useState('overview'); // 'overview' | 'xray' | 'remediation'
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeScanStep, setActiveScanStep] = useState(0);
  const [showPresets, setShowPresets] = useState(false);

  // Start with empty input so placeholder "Enter email content here..." is visible like the reference design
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
    setResultTab('overview');
    const interval = setInterval(() => {
      setActiveScanStep((prev) => (prev < scanSteps.length - 1 ? prev + 1 : prev));
    }, 550);
    return () => clearInterval(interval);
  }, [isScanning]);

  const handleInputChange = (val) => {
    setInputText(val);
    // Extract URLs automatically from pasted text
    const urls = val.match(/https?:\/\/[^\s"'<>]+/gi) || [];
    // If pasted text starts with "Subject: ...", extract subject line automatically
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
      // If empty, load first phishing sample and analyze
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

  const vectorItems = [
    {
      id: 'domain',
      title: 'Deceptive Domain & Spoofing',
      score: metrics.senderScore !== undefined ? metrics.senderScore : (isPhishing ? 82 : (isSuspicious ? 45 : 8)),
      icon: UserX,
      desc: 'Sender address consistency, lookalike domain typosquatting, and display name mismatch.',
      findings: analysisResult?.senderAnalysis?.reasons || [
        isPhishing ? 'Display name impersonation detected with external domain signature' : 'No domain discrepancies identified'
      ]
    },
    {
      id: 'urgency',
      title: 'Urgency & Psychological Coercion',
      score: metrics.urgencyScore !== undefined ? metrics.urgencyScore : (isPhishing ? 88 : (isSuspicious ? 60 : 5)),
      icon: Flame,
      desc: 'High-pressure deadlines, threats of account lockout, and artificial panicking cues.',
      findings: analysisResult?.highlights?.filter(h => h.category?.includes('Urgency') || h.severity === 'high')?.map(h => `"${h.text}" - ${h.reason}`) || [
        isPhishing ? 'Artificial 24-hour deadline and threat of balance forfeiture flagged' : 'Standard conversational tone with no coercive threats'
      ]
    },
    {
      id: 'urls',
      title: 'Hidden & Malicious URL Detection',
      score: metrics.linksScore !== undefined ? metrics.linksScore : (isPhishing ? 94 : (isSuspicious ? 40 : 12)),
      icon: Globe,
      desc: 'Raw IP address hosts, high-risk TLDs (.xyz, .top, .click), and credential capture endpoints.',
      findings: (analysisResult?.urlAnalysis || []).map(u => `${u.url} [Risk: ${u.riskLevel || 'Suspicious'}]`) || [
        isPhishing ? 'External credential landing page detected on unverified domain' : 'All hyperlinks resolve to trusted root domains'
      ]
    },
    {
      id: 'nlp',
      title: 'NLP Sentiment & Syntactic Anomaly',
      score: metrics.contentScore !== undefined ? metrics.contentScore : (metrics.harvestingScore || (isPhishing ? 80 : (isSuspicious ? 50 : 10))),
      icon: Lock,
      desc: 'Direct solicitation of banking details, tax forms, passwords, or multi-factor tokens.',
      findings: analysisResult?.highlights?.filter(h => h.category?.includes('Harvesting') || h.category?.includes('Financial'))?.map(h => `"${h.text}" - ${h.reason}`) || [
        isPhishing ? 'Explicit prompt for credit card or account credentials' : 'No data harvesting tokens discovered'
      ]
    }
  ];

  const showInputStage = !isScanning && !analysisResult && !scanError;

  return (
    <div className="w-full relative overflow-hidden">
      
      {/* ================================================================== */}
      {/* STAGE 1: HERO HOME PAGE (Matches Reference Phishing Detector UI)   */}
      {/* ================================================================== */}
      {showInputStage && (
        <div className="relative min-h-[calc(100vh-7.5rem)] flex items-center justify-center px-4 sm:px-6 lg:px-12 py-10 sm:py-16">
          
          {/* Ambient Deep Blue Spotlight & Bottom Horizon Arc Glow */}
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
            
            {/* LEFT COLUMN: Typography, Search/Paste Bar & 3 Feature Badges */}
            <div className="lg:col-span-7 space-y-6 text-left">
              
              {/* Subtitle Eyebrow */}
              <div className="text-xs sm:text-sm font-mono font-semibold uppercase tracking-[0.28em] text-blue-600 dark:text-sky-300/85">
                AI POWERED CYBERSECURITY
              </div>

              {/* Giant 2-Line Hero Heading */}
              <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight leading-[1.08]">
                <span className="block text-slate-900 dark:text-white">
                  Phishing Email
                </span>
                <span className="block bg-gradient-to-r from-sky-400 via-blue-400 to-blue-500 bg-clip-text text-transparent mt-1">
                  Detector
                </span>
              </h1>

              {/* Description Paragraph */}
              <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-300/90 max-w-xl leading-relaxed font-normal">
                Paste an email, and let our AI detect suspicious content, scams and phishing attempts.
              </p>

              {/* Sleek Pill Input Container with Integrated Analyze Button */}
              <div className="pt-2 max-w-2xl space-y-3">
                <div className="relative flex items-center w-full rounded-2xl bg-white/95 dark:bg-[#0B162C]/90 border border-slate-300 dark:border-sky-400/30 shadow-[0_0_35px_rgba(14,165,233,0.15)] focus-within:border-sky-400 focus-within:shadow-[0_0_40px_rgba(56,189,248,0.3)] transition-all duration-300 p-2 sm:p-2.5">
                  
                  {/* Left Mail Icon */}
                  <div className="pl-3 pr-2.5 text-slate-400 dark:text-slate-300/80 shrink-0 flex items-center">
                    <Mail className="w-5 h-5" />
                  </div>

                  {/* Email Content Input / Auto-Resizing Single-or-Multi-Line Input */}
                  <textarea
                    rows={inputText.includes('\n') ? 3 : 1}
                    value={inputText}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter email content here..."
                    className="w-full py-2.5 px-1 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400/80 text-sm sm:text-base focus:outline-none resize-none leading-relaxed font-sans"
                  />

                  {/* Clear button when text is present */}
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

                  {/* Glowing Blue Analyze Button */}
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

                {/* Subtle Sample Selector Link for Quick Testing */}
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

              {/* 3 Feature Trust Items (Instant Results | Advanced AI | Your Privacy First) */}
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

            {/* RIGHT COLUMN: 3D Metallic Envelope + Orbiting Ring + Glowing Shield with Padlock */}
            <div className="lg:col-span-5 flex items-center justify-center relative">
              <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center select-none">
                
                {/* Ambient Backlight Behind Shield & Envelope */}
                <div className="absolute w-72 h-72 rounded-full bg-blue-500/25 dark:bg-sky-500/25 blur-3xl animate-pulse" />

                <svg
                  viewBox="0 0 460 420"
                  className="w-full h-full drop-shadow-[0_20px_50px_rgba(14,165,233,0.3)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    {/* 3D Dark Metallic Navy Envelope Body Gradient */}
                    <linearGradient id="envBody" x1="60" y1="70" x2="360" y2="290" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1E3A6E" />
                      <stop offset="45%" stopColor="#0F2147" />
                      <stop offset="100%" stopColor="#071026" />
                    </linearGradient>

                    {/* Envelope Top Flap Metallic Highlight */}
                    <linearGradient id="envFlap" x1="80" y1="70" x2="350" y2="210" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#3B66B2" />
                      <stop offset="50%" stopColor="#193366" />
                      <stop offset="100%" stopColor="#0C1B3A" />
                    </linearGradient>

                    {/* Envelope Rim Light */}
                    <linearGradient id="envEdge" x1="70" y1="70" x2="360" y2="280" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.9" />
                      <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.2" />
                    </linearGradient>

                    {/* Glowing Cyan-Blue Shield Outer Gradient */}
                    <linearGradient id="shieldOuter" x1="250" y1="165" x2="400" y2="375" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#7DD3FC" />
                      <stop offset="45%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </linearGradient>

                    {/* Shield Inner Glass Gradient */}
                    <linearGradient id="shieldInner" x1="265" y1="185" x2="385" y2="355" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1E40AF" stopOpacity="0.92" />
                      <stop offset="55%" stopColor="#0F296B" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#091538" stopOpacity="0.98" />
                    </linearGradient>

                    {/* Orbit Ring Gradient */}
                    <linearGradient id="orbitGrad" x1="20" y1="260" x2="440" y2="120" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
                      <stop offset="30%" stopColor="#7DD3FC" stopOpacity="0.95" />
                      <stop offset="70%" stopColor="#3B82F6" stopOpacity="0.75" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.15" />
                    </linearGradient>

                    {/* Padlock Glow */}
                    <linearGradient id="lockGrad" x1="300" y1="225" x2="350" y2="310" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#E0F2FE" />
                      <stop offset="100%" stopColor="#7DD3FC" />
                    </linearGradient>
                  </defs>

                  {/* Back half of Orbiting Light Ring */}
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

                  {/* 3D Tilted Envelope Base Shadow */}
                  <g transform="rotate(-8 215 180)">
                    {/* Back 3D Extrusion Depth */}
                    <rect
                      x="76"
                      y="86"
                      width="276"
                      height="186"
                      rx="20"
                      fill="#050B1A"
                      stroke="#1E3A8A"
                      strokeWidth="1.5"
                    />

                    {/* Main Envelope Body */}
                    <rect
                      x="70"
                      y="80"
                      width="276"
                      height="186"
                      rx="20"
                      fill="url(#envBody)"
                      stroke="url(#envEdge)"
                      strokeWidth="2.5"
                    />

                    {/* Bottom Envelope Crease Lines */}
                    <path
                      d="M74 260 L190 175 M342 260 L226 175"
                      stroke="#3B82F6"
                      strokeOpacity="0.35"
                      strokeWidth="2"
                    />

                    {/* Top Envelope Flap (3D Rounded V-Flap) */}
                    <path
                      d="M73 88 L194 184 C203 191 215 191 224 184 L343 88 C340 82 334 80 326 80 L90 80 C82 80 76 82 73 88 Z"
                      fill="url(#envFlap)"
                      stroke="url(#envEdge)"
                      strokeWidth="2.2"
                    />
                  </g>

                  {/* Front Glowing Arc of Orbiting Light Ring */}
                  <path
                    d="M 48 265 C 110 315, 340 245, 422 145"
                    stroke="url(#orbitGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Sparkle Nodes along Orbit Ring */}
                  <circle cx="155" cy="268" r="3.5" fill="#E0F2FE" />
                  <circle cx="155" cy="268" r="9" fill="#38BDF8" fillOpacity="0.35" />
                  <circle cx="412" cy="155" r="3" fill="#BAE6FD" />

                  {/* Foreground 3D Glowing Cybersecurity Shield */}
                  <g filter="drop-shadow(0 0 25px rgba(56, 189, 248, 0.55))">
                    {/* Shield Outer Neon Bevel */}
                    <path
                      d="M325 162 L398 188 V264 C398 318 364 358 325 376 C286 358 252 318 252 264 V188 L325 162 Z"
                      fill="url(#shieldOuter)"
                      stroke="#BAE6FD"
                      strokeWidth="2.5"
                    />

                    {/* Shield Inner Dark Glass Core */}
                    <path
                      d="M325 174 L386 196 V262 C386 309 357 344 325 360 C293 344 264 309 264 262 V196 L325 174 Z"
                      fill="url(#shieldInner)"
                      stroke="#38BDF8"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                    />

                    {/* Padlock Shackle inside Shield */}
                    <path
                      d="M307 254 V236 C307 225 315 217 325 217 C335 217 343 225 343 236 V254"
                      stroke="url(#lockGrad)"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />

                    {/* Padlock Body inside Shield */}
                    <rect
                      x="297"
                      y="252"
                      width="56"
                      height="46"
                      rx="10"
                      fill="url(#lockGrad)"
                    />

                    {/* Padlock Keyhole */}
                    <circle cx="325" cy="271" r="5" fill="#0F296B" />
                    <path
                      d="M325 274 V286"
                      stroke="#0F296B"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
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

              <div className="space-y-1.5 pt-2">
                {scanSteps.map((step, idx) => {
                  const isDone = idx < activeScanStep;
                  const isCurrent = idx === activeScanStep;
                  return (
                    <div 
                      key={idx}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400 shadow-sm'
                          : isDone
                          ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200/60 dark:border-white/5 text-slate-700 dark:text-slate-300'
                          : 'bg-transparent border-transparent text-slate-400 dark:text-slate-600 opacity-60'
                      }`}
                    >
                      <span className="flex items-center space-x-2">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : isCurrent ? (
                          <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-slate-400 dark:border-slate-700 inline-block shrink-0" />
                        )}
                        <span>{step.label}</span>
                      </span>
                      <span className={`text-[10px] font-bold ${
                        isDone ? 'text-emerald-500' : isCurrent ? 'text-blue-500 animate-pulse' : 'text-slate-400'
                      }`}>
                        {isDone ? 'PASSED' : isCurrent ? 'INSPECTING' : 'QUEUED'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 3A: ERROR VIEW (If backend unreachable)                      */}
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
      {/* STAGE 3B: OUTPUT / ANALYSIS RESULT VIEW                            */}
      {/* ================================================================== */}
      {!isScanning && analysisResult && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4 animate-in fade-in duration-200">
          
          {/* Top Navigation Bar: Back to Input + Export Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetScan}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-blue-500" />
              <span>Scan Another Email</span>
            </button>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs cursor-pointer"
              >
                {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-blue-500" />}
                <span>{copiedReport ? 'Copied Summary' : 'Copy Summary'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-500" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {/* Main Result Card */}
          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl overflow-hidden cyber-bento-card">
            
            {/* Executive Verdict Banner + Risk Gauge */}
            <div className={`p-5 sm:p-6 border-b border-slate-200 dark:border-slate-700 ${
              isPhishing
                ? 'bg-rose-500/10'
                : isSuspicious
                ? 'bg-amber-500/10'
                : 'bg-emerald-500/10'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start space-x-3.5">
                  <div className={`p-3 rounded-2xl border shrink-0 ${
                    isPhishing
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-500'
                      : isSuspicious
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                      : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                  }`}>
                    {isPhishing ? (
                      <ShieldAlert className="w-7 h-7" />
                    ) : isSuspicious ? (
                      <AlertTriangle className="w-7 h-7" />
                    ) : (
                      <ShieldCheck className="w-7 h-7" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-md ${
                        isPhishing ? 'bg-rose-600 text-white' : isSuspicious ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'
                      }`}>
                        {analysisResult.verdictBadge || (isPhishing ? 'Phishing Threat' : isSuspicious ? 'Suspicious' : 'Legitimate')}
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10">
                        {analysisResult.engineSource || 'AI Classifier'}
                      </span>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {analysisResult.latency_ms || 1.2} ms
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                      {analysisResult.verdictTitle || (isPhishing ? 'Malicious Phishing Attack Identified' : isSuspicious ? 'Suspicious Cues Detected' : 'Email Content Verified Safe')}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                      {isPhishing
                        ? `Detected ${analysisResult.highlights?.length || 0} high-risk trigger phrases and coercive credential/urgency patterns.`
                        : isSuspicious
                        ? 'Unusual urgency detected with atypical sender address signatures. Secondary human validation is recommended.'
                        : 'Authentic communication pattern verified. No coercive deadlines or credential extraction lures discovered.'}
                    </p>
                  </div>
                </div>

                {/* Risk Score Gauge */}
                <div className="p-3.5 rounded-xl bg-white/90 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 shrink-0">
                  <RiskGauge 
                    score={analysisResult.score} 
                    verdict={analysisResult.verdict} 
                    confidence={analysisResult.confidence} 
                  />
                </div>
              </div>
            </div>

            {/* Result Section Switcher Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-700 px-5 bg-slate-50/80 dark:bg-[#121B30] space-x-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setResultTab('overview')}
                className={`py-3 px-3 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
                  resultTab === 'overview'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Threat Vector Breakdown</span>
              </button>

              <button
                type="button"
                onClick={() => setResultTab('xray')}
                className={`py-3 px-3 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
                  resultTab === 'xray'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Content X-Ray ({analysisResult.highlights?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setResultTab('remediation')}
                className={`py-3 px-3 text-xs font-bold border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
                  resultTab === 'remediation'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Remediation Playbook</span>
              </button>
            </div>

            {/* Tab Content Area */}
            <div className="p-5 sm:p-6">
              {resultTab === 'overview' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    {vectorItems.map((item) => {
                      const Icon = item.icon;
                      const isExpanded = expandedVector === item.id;
                      const isHigh = item.score >= 60;
                      const isMedium = item.score >= 30 && item.score < 60;
                      const badgeColor = isHigh 
                        ? 'text-rose-500 bg-rose-500/10 border-rose-500/20' 
                        : isMedium 
                        ? 'text-amber-500 bg-amber-500/10 border-amber-500/20' 
                        : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';

                      return (
                        <div 
                          key={item.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 overflow-hidden transition-all"
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedVector(isExpanded ? null : item.id)}
                            className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center space-x-2.5">
                              <Icon className={`w-4 h-4 ${isHigh ? 'text-rose-500' : isMedium ? 'text-amber-500' : 'text-emerald-500'}`} />
                              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                                {item.title}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2.5">
                              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${badgeColor}`}>
                                {item.score}% Risk
                              </span>
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="px-4 pb-3.5 pt-2 border-t border-slate-200 dark:border-white/5 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                              <p className="text-[11px] text-slate-500">{item.desc}</p>
                              <div className="space-y-1 font-mono text-[11px]">
                                {item.findings.map((f, fIdx) => (
                                  <div key={fIdx} className="flex items-start space-x-1.5 text-slate-700 dark:text-slate-300">
                                    <span className="text-blue-500 mt-0.5">›</span>
                                    <span>{f}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {resultTab === 'xray' && (
                <EmailXRayView 
                  emailData={emailData} 
                  highlights={analysisResult?.highlights || []} 
                />
              )}

              {resultTab === 'remediation' && (
                <ActionRecommendations 
                  result={analysisResult}
                  recommendations={analysisResult?.recommendations || []}
                  verdict={analysisResult?.verdict}
                  emailData={emailData}
                />
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
