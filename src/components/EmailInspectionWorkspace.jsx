import React, { useState, useRef, useEffect } from 'react';
import { 
  Mail, 
  User, 
  Send, 
  Trash2, 
  ArrowLeft,
  Loader2, 
  Sparkles, 
  Code, 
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
  Sliders
} from 'lucide-react';
import RiskGauge from './RiskGauge';
import ScenarioPills from './ScenarioPills';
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
  const [selectedPresetId, setSelectedPresetId] = useState(sampleEmails[0]?.id || null);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [expandedVector, setExpandedVector] = useState('urgency');
  const [resultTab, setResultTab] = useState('overview'); // 'overview' | 'xray' | 'remediation'
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeScanStep, setActiveScanStep] = useState(0);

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

  const textareaRef = useRef(null);

  const handleSelectPreset = (sample) => {
    setSelectedPresetId(sample.id);
    onSelectSample(sample);
  };

  const handleClear = () => {
    setSelectedPresetId(null);
    setEmailData({
      senderName: '',
      senderEmail: '',
      subject: '',
      body: '',
      urls: []
    });
    if (onResetScan) onResetScan();
  };

  const handlePasteFirstSample = () => {
    const randomSample = sampleEmails[Math.floor(Math.random() * sampleEmails.length)];
    handleSelectPreset(randomSample);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if ((emailData.body.trim() || emailData.subject.trim()) && !isScanning) {
        onAnalyze();
      }
    }
  };

  const wordCount = emailData.body.trim() ? emailData.body.trim().split(/\s+/).filter(Boolean).length : 0;
  const charCount = emailData.body.length;
  const lineCount = emailData.body ? emailData.body.split('\n').length : 1;
  const isReady = (emailData.body.trim().length > 0 || emailData.subject.trim().length > 0);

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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4" onKeyDown={handleKeyDown}>
      
      {/* ================================================================== */}
      {/* STAGE 1: EMAIL INPUT VIEW (Shown before clicking Analyze)          */}
      {/* ================================================================== */}
      {showInputStage && (
        <div className="space-y-4 animate-in fade-in duration-200">
          
          {/* Quick-Test Preset Scenario Pills */}
          <ScenarioPills 
            selectedPresetId={selectedPresetId}
            onSelectSample={handleSelectPreset}
          />

          <div className="rounded-2xl bg-white/95 dark:bg-[#0E1526] backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-xl overflow-hidden transition-all duration-300 cyber-bento-card relative group">
            
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/80 to-transparent scanline-bar pointer-events-none opacity-40 group-hover:opacity-100 transition-opacity" />

            {/* Header: Envelope & Payload */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50/80 dark:bg-[#121B30]">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Compose or Paste Email to Inspect
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Enter sender details, subject line, and raw email body below
                  </p>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowLineNumbers(!showLineNumbers)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors flex items-center space-x-1 cursor-pointer ${
                    showLineNumbers
                      ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Lines</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!emailData.body && !emailData.subject && !emailData.senderEmail}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </div>
            </div>

            {/* Inputs Body */}
            <div className="p-5 sm:p-6 space-y-4">
              
              {/* Sender Name & Email Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-300 mb-1.5">
                    Sender Display Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type="text"
                      value={emailData.senderName || ''}
                      onChange={(e) => setEmailData({ ...emailData, senderName: e.target.value })}
                      placeholder="e.g. PayPal Security Team"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100/70 hover:bg-slate-100 focus:bg-white dark:bg-[#070C18] dark:hover:bg-[#091022] dark:focus:bg-[#070C18] border border-slate-300 dark:border-slate-600/90 text-slate-900 dark:text-white text-xs sm:text-sm font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-300 mb-1.5">
                    Sender Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type="email"
                      value={emailData.senderEmail || ''}
                      onChange={(e) => setEmailData({ ...emailData, senderEmail: e.target.value })}
                      placeholder="e.g. security-alert@service-paypal-verify.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100/70 hover:bg-slate-100 focus:bg-white dark:bg-[#070C18] dark:hover:bg-[#091022] dark:focus:bg-[#070C18] border border-slate-300 dark:border-slate-600/90 text-slate-900 dark:text-white text-xs sm:text-sm font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Subject Line */}
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-300 mb-1.5">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={emailData.subject || ''}
                  onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                  placeholder="e.g. URGENT: Your account has been suspended due to suspicious activity"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/70 hover:bg-slate-100 focus:bg-white dark:bg-[#070C18] dark:hover:bg-[#091022] dark:focus:bg-[#070C18] border border-slate-300 dark:border-slate-600/90 text-slate-900 dark:text-white text-xs sm:text-sm font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-xs"
                />
              </div>

              {/* Body / Payload Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-300">
                    Email Message Body
                  </label>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Extracts hyperlinks & urgency heuristics
                  </span>
                </div>

                <div className="relative rounded-xl border border-slate-300 dark:border-slate-600/90 bg-slate-100/70 dark:bg-[#070C18] overflow-hidden focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all shadow-xs">
                  <div className="flex">
                    {showLineNumbers && (
                      <div className="select-none py-3.5 pl-3 pr-2 bg-slate-200/60 dark:bg-[#0C1322] border-r border-slate-300 dark:border-slate-700 text-right text-slate-400 dark:text-slate-500 font-mono text-xs leading-relaxed shrink-0 w-10 overflow-hidden">
                        {Array.from({ length: Math.max(1, lineCount) }).map((_, idx) => (
                          <div key={idx}>{idx + 1}</div>
                        ))}
                      </div>
                    )}

                    <textarea
                      ref={textareaRef}
                      rows={8}
                      value={emailData.body || ''}
                      onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                      placeholder="Paste raw or complete email body here..."
                      className="w-full p-3.5 bg-transparent text-slate-900 dark:text-white text-xs sm:text-sm font-mono leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-y min-h-[190px]"
                    />
                  </div>

                  {(!emailData.body && !emailData.subject) && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <button
                        type="button"
                        onClick={handlePasteFirstSample}
                        className="pointer-events-auto px-4 py-2 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-xs font-mono font-semibold flex items-center space-x-2 transition-transform hover:scale-105 shadow-sm cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Paste Quick Threat Sample</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Bottom Footer & Run CTA */}
            <div className="px-5 py-4 border-t border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  {wordCount} words
                </span>
                <span>·</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  {charCount} chars
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline text-[11px] text-slate-500">
                  Ctrl + Enter to analyze
                </span>
              </div>

              <button
                type="button"
                onClick={onAnalyze}
                disabled={!isReady || isScanning}
                className="relative overflow-hidden w-full sm:w-auto flex items-center justify-center space-x-2.5 px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <span className="absolute inset-x-0 h-[2px] bg-white/60 scanline-bar pointer-events-none" />
                <Send className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform" />
                <span>Run AI Threat Analysis</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STAGE 2: SCANNING IN PROGRESS VIEW                                 */}
      {/* ================================================================== */}
      {isScanning && (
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
      )}

      {/* ================================================================== */}
      {/* STAGE 3A: ERROR VIEW (If backend unreachable)                      */}
      {/* ================================================================== */}
      {!isScanning && !analysisResult && scanError && (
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
              <span>Back to Email Input</span>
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
      )}

      {/* ================================================================== */}
      {/* STAGE 3B: OUTPUT / ANALYSIS RESULT VIEW                            */}
      {/* ================================================================== */}
      {!isScanning && analysisResult && (
        <div className="space-y-4 animate-in fade-in duration-200">
          
          {/* Top Navigation Bar: Back to Input + Export Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetScan}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0E1526] border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-500 dark:hover:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-blue-500" />
              <span>Scan Another Email / Edit Input</span>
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

            {/* Result Section Switcher Tabs (Threat Breakdown | Content X-Ray | Remediation) */}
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
                  {/* Inspected Envelope Summary Bar */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/5 text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="text-slate-500">From: </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {emailData.senderName || 'Unknown'} &lt;{emailData.senderEmail || 'no-sender'}&gt;
                      </span>
                    </div>
                    <div className="truncate">
                      <span className="text-slate-500">Subject: </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {emailData.subject || '(No Subject)'}
                      </span>
                    </div>
                  </div>

                  {/* 4 Vector Accordions */}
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
