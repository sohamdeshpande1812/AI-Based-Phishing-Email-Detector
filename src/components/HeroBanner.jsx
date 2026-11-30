import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-1">
      <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Email Threat & Phishing Scanner
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl mx-auto">
          Paste an email or select a quick-test preset to inspect sender authenticity, links, urgency cues, and AI classification.
        </p>
      </div>
    </div>
  );
}
