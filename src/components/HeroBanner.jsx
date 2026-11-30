import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-1">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Email Threat & Phishing Scanner
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Paste an email or select a quick-test preset to inspect sender authenticity, links, urgency cues, and AI classification.
          </p>
        </div>
      </div>
    </div>
  );
}
