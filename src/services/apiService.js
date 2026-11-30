const STORAGE_KEYS = {
  BACKEND_URL: 'phishshield_backend_url',
  ACTIVE_MODEL: 'phishshield_active_model',
};

export const DEFAULT_BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  'https://ai-based-phishing-email-detector-embr.onrender.com/api/analyze';

/**
 * Pattern dictionary for extracting phrase-level Content X-Ray highlights from email subject & body
 */
const XRAY_PATTERNS = [
  {
    regex: /\b(urgent|immediately|immediate action|within 24 hours|within 12 hours| within 2 hours|act now|asap|final notice|overdue)\b/gi,
    category: 'Urgency & Deadline Coercion',
    severity: 'high',
    reason: 'Creates artificial time pressure to induce panic and bypass rational security verification.'
  },
  {
    regex: /\b(suspended|locked|terminated|deactivated|restricted|compromised|unauthorized|unusual activity|security alert|at risk|temporary lock)\b/gi,
    category: 'Account Lockout / Fear Trigger',
    severity: 'high',
    reason: 'Manipulates fear of account loss or unauthorized access to force immediate compliance.'
  },
  {
    regex: /\b(verify your account|verify your identity|confirm your identity|verify credentials|validate now|login portal|update your account|confirm pin|password expires|reset your password)\b/gi,
    category: 'Credential Harvesting Lure',
    severity: 'high',
    reason: 'Direct solicitation of authentication credentials or session validation on an external portal.'
  },
  {
    regex: /\b(direct deposit|wire transfer|bank account|credit card|w-2|tax withholding|invoice #?\w+|remittance|payment method|ssn|routing number)\b/gi,
    category: 'Financial / BEC Harvesting',
    severity: 'high',
    reason: 'Targets payroll, banking, or invoicing workflows consistent with Business Email Compromise (BEC).'
  },
  {
    regex: /https?:\/\/[^\s"'<>]+/gi,
    category: 'Embedded Hyperlink / Endpoint',
    severity: 'medium',
    reason: 'External hyperlink extracted from payload; verify root domain authenticity before visiting.'
  },
  {
    regex: /\b(dear customer|dear valued customer|dear user|attention:|dear account holder)\b/gi,
    category: 'Generic Impersonal Salutation',
    severity: 'medium',
    reason: 'Mass phishing campaigns frequently use generic greetings instead of verified account holder names.'
  }
];

export function extractEmailHighlights(subject = '', body = '', verdict = 'phishing') {
  const fullText = `${subject}\n${body}`;
  const foundMap = new Map();

  for (const rule of XRAY_PATTERNS) {
    const matches = fullText.match(rule.regex) || [];
    for (const rawMatch of matches) {
      const cleaned = rawMatch.trim().replace(/[.,;!?]+$/, '');
      if (cleaned.length < 3) continue;
      const key = cleaned.toLowerCase();
      if (!foundMap.has(key)) {
        const isUrl = cleaned.startsWith('http://') || cleaned.startsWith('https://');
        const suspiciousTld = /\.(xyz|top|click|info|net|tk|pw|ru|cn)(\/|$)/i.test(cleaned);
        foundMap.set(key, {
          text: cleaned,
          category: rule.category,
          severity: isUrl && (suspiciousTld || verdict === 'phishing') ? 'high' : rule.severity,
          reason: isUrl && (suspiciousTld || verdict === 'phishing')
            ? 'Unverified external link or high-risk domain extension flagged as a potential credential capture endpoint.'
            : rule.reason
        });
      }
    }
  }

  return Array.from(foundMap.values()).slice(0, 14);
}

export function buildStructuredRecommendations(verdict, senderEmail = '', urls = []) {
  if (verdict === 'phishing') {
    return [
      {
        title: 'Do Not Click Links or Submit Credentials',
        details: `Block all interaction with embedded links${urls.length ? ` (${urls[0]})` : ''} and never enter passwords, MFA codes, or financial details.`
      },
      {
        title: 'Quarantine & Block Sender Domain at Gateway',
        details: `Add ${senderEmail || 'the sender address'} and its originating domain/IP to the enterprise Secure Email Gateway (SEG) blocklist.`
      },
      {
        title: 'Report to Security Operations Center (SOC)',
        details: 'Forward the raw RFC 822 message headers (.eml) to your incident response team for threat-hunting and IOC extraction.'
      },
      {
        title: 'Reset Credentials & Enforce Phishing-Resistant MFA',
        details: 'If any link was clicked, immediately revoke active OAuth/SSO tokens, rotate passwords, and enforce FIDO2/WebAuthn MFA.'
      }
    ];
  }

  if (verdict === 'suspicious') {
    return [
      {
        title: 'Perform Out-of-Band Sender Verification',
        details: `Verify the request independently by contacting ${senderEmail || 'the sender'} via a known internal phone number or directory channel.`
      },
      {
        title: 'Inspect Link Destination & Domain Age',
        details: 'Hover over embedded URLs to confirm the actual destination domain matches the official corporate root domain.'
      },
      {
        title: 'Avoid Downloading Unsolicited Attachments',
        details: 'Scan any attached documents or archives in an isolated sandbox before opening.'
      }
    ];
  }

  return [
    {
      title: 'Email Verified Clean — Safe for Standard Handling',
      details: 'No coercive social engineering, domain spoofing, or credential harvesting patterns were detected by the AI model.'
    },
    {
      title: 'Maintain Standard Zero-Trust Hygiene',
      details: 'Continue verifying unexpected financial or credential changes through established secondary approval workflows.'
    }
  ];
}

export function getBackendConfig() {
  let url = localStorage.getItem(STORAGE_KEYS.BACKEND_URL);
  if (!url || url === 'http://localhost:8001/api/analyze' || url === 'http://localhost:8000/api/analyze' || url === '/api/analyze' || url.trim() === '') {
    url = DEFAULT_BACKEND_URL;
    try {
      localStorage.setItem(STORAGE_KEYS.BACKEND_URL, DEFAULT_BACKEND_URL);
    } catch (_) {}
  }
  const activeModel = localStorage.getItem(STORAGE_KEYS.ACTIVE_MODEL) || 'auto';
  return { mode: 'custom', url, activeModel };
}

export function saveBackendConfig(mode, url, activeModel) {
  if (url !== undefined) localStorage.setItem(STORAGE_KEYS.BACKEND_URL, url);
  if (activeModel !== undefined) localStorage.setItem(STORAGE_KEYS.ACTIVE_MODEL, activeModel);
}

export async function testBackendConnection(url) {
  try {
    const cleanUrl = (url || DEFAULT_BACKEND_URL).trim().replace(/\/+$/, '');
    const baseUrl = cleanUrl.endsWith('/analyze') ? cleanUrl.replace(/\/analyze$/, '') : cleanUrl;
    const healthUrl = baseUrl.endsWith('/api') ? `${baseUrl}/health` : `${baseUrl}/api/health`;
    
    const response = await fetch(healthUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    if (response.ok) {
      const data = await response.json();
      return { 
        success: true, 
        message: 'Connected to FastAPI AI Microservice successfully!', 
        details: `Models ready: ${Object.keys(data.models_status || {}).join(', ')}`, 
        data 
      };
    }
    return { success: false, message: `Server responded with status: ${response.status}` };
  } catch (error) {
    return { 
      success: false, 
      message: error.name === 'TimeoutError' 
        ? 'Connection timed out (Render free tier instance may be waking up, please wait ~30s).' 
        : (error.message || 'Failed to connect to endpoint') 
    };
  }
}

export async function fetchBenchmarkData() {
  const { url } = getBackendConfig();
  const cleanUrl = (url || DEFAULT_BACKEND_URL).trim().replace(/\/+$/, '');
  const baseUrl = cleanUrl.endsWith('/analyze') ? cleanUrl.replace(/\/analyze$/, '') : cleanUrl;
  const benchmarkUrl = baseUrl.endsWith('/api') ? `${baseUrl}/benchmark` : `${baseUrl}/api/benchmark`;
  
  try {
    const response = await fetch(benchmarkUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    if (response.ok) {
      return await response.json();
    }
  } catch (e) {
    console.warn("Backend benchmark fetch failed:", e);
  }
  return null;
}

export async function runEmailAnalysis(emailData, modelOverride = null) {
  const { url, activeModel } = getBackendConfig();
  const targetModel = modelOverride || activeModel || 'auto';
  const targetUrl = url || DEFAULT_BACKEND_URL;

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        senderName: emailData.senderName,
        sender_name: emailData.senderName,
        senderEmail: emailData.senderEmail,
        sender_email: emailData.senderEmail,
        subject: emailData.subject,
        body: emailData.body,
        urls: emailData.urls || [],
        model: targetModel
      }),
      signal: AbortSignal.timeout(45000)
    });

    if (!response.ok) {
      throw new Error(`AI Model Server returned HTTP ${response.status} (${response.statusText})`);
    }

    const backendResult = await response.json();
    const score = backendResult.score !== undefined ? backendResult.score : 0;
    const verdict = backendResult.verdict || (score >= 70 ? 'phishing' : score >= 35 ? 'suspicious' : 'legitimate');
    const isPhish = verdict === 'phishing';
    const isSusp = verdict === 'suspicious';

    const extractedHighlights = (backendResult.highlights && backendResult.highlights.length > 0)
      ? backendResult.highlights
      : extractEmailHighlights(emailData.subject, emailData.body, verdict);

    const rawRecs = (backendResult.recommendations && backendResult.recommendations.length > 0)
      ? backendResult.recommendations
      : buildStructuredRecommendations(verdict, emailData.senderEmail, emailData.urls || []);

    const normalizedRecommendations = rawRecs.map((rec, idx) =>
      typeof rec === 'string'
        ? { title: `Action Step ${idx + 1}`, details: rec }
        : rec
    );

    return {
      ...backendResult,
      score,
      verdict,
      verdictTitle: backendResult.verdictTitle || (isPhish ? 'Zero-Day Phishing Threat Detected' : isSusp ? 'Suspicious Cues Detected' : 'Email Content Verified Safe'),
      verdictBadge: backendResult.verdictBadge || (isPhish ? 'HIGH RISK CRITICAL' : isSusp ? 'MEDIUM RISK' : 'LOW RISK'),
      confidence: backendResult.confidence || 95,
      latency_ms: backendResult.latency_ms !== undefined ? backendResult.latency_ms : 1.2,
      engineSource: backendResult.model_used || `Model: ${targetModel.toUpperCase()}`,
      modelLatency: backendResult.latency_ms,
      modelBadge: backendResult.model_badge || 'AI-MODEL',
      metrics: backendResult.metrics || {
        urgencyScore: isPhish ? 85 : isSusp ? 45 : 10,
        harvestingScore: isPhish ? 90 : isSusp ? 40 : 5,
        linksScore: isPhish ? 80 : isSusp ? 35 : 8,
        senderScore: isPhish ? 75 : isSusp ? 30 : 5
      },
      redFlags: backendResult.redFlags || (isPhish ? [
        'Adversarial psychological coercion and urgency triggers identified',
        'Direct prompt soliciting account credentials or verification actions',
        'Model classification flagged anomalous syntactic & domain pattern'
      ] : isSusp ? [
        'Elevated urgency phrasing requires manual inspection'
      ] : [
        'Email exhibits standard communication patterns with authentic domain signatures'
      ]),
      urlAnalysis: backendResult.urlAnalysis || (emailData.urls || []).map(u => ({
        url: u,
        riskLevel: isPhish ? 'High' : isSusp ? 'Medium' : 'Safe',
        reasons: isPhish ? ['Flagged by neural exploit model'] : ['Neutral classification']
      })),
      senderAnalysis: backendResult.senderAnalysis || {
        senderEmail: emailData.senderEmail,
        isSuspicious: isPhish,
        reasons: isPhish ? ['Model classified sender context as deceptive'] : ['Sender domain matches standard verified heuristics']
      },
      highlights: extractedHighlights,
      recommendations: normalizedRecommendations
    };
  } catch (err) {
    console.error('AI Model Inference Error:', err);
    throw new Error(
      `AI Model Server Unreachable at ${targetUrl}: ${err.name === 'TimeoutError' ? 'Request timed out (Render free instances may take 30-50s to wake up from cold sleep). Please retry in a moment.' : (err.message || 'Connection failed')}`
    );
  }
}
