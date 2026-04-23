/**
 * SurakshaScan – Scanner Service
 * Performs all security checks on the target URL:
 *   1. HTTPS availability
 *   2. Security headers analysis
 *   3. Basic XSS pattern detection
 *   4. Basic SQL injection pattern detection
 */

const axios = require('axios');

// ── XSS patterns to look for in URL & response ──
const XSS_PATTERNS = [
  /<script\b[^>]*>/i,
  /javascript:/i,
  /on\w+\s*=/i,         // onerror=, onclick=, etc.
  /eval\s*\(/i,
  /document\.cookie/i,
  /document\.write/i,
  /<iframe/i,
  /alert\s*\(/i,
  /String\.fromCharCode/i,
];

// ── SQL Injection patterns ──
const SQLI_PATTERNS = [
  /'\s*(OR|AND)\s+'?\d+/i,      // ' OR '1'='1
  /union\s+(all\s+)?select/i,   // UNION SELECT
  /;\s*(DROP|DELETE|INSERT|UPDATE)\s/i, // ; DROP TABLE
  /--\s*$/m,                     // SQL comment
  /\/\*.*\*\//,                  // /* comment */
  /sleep\s*\(\d+\)/i,            // SLEEP(n) - time-based blind
  /benchmark\s*\(/i,             // BENCHMARK() - MySQL
  /xp_cmdshell/i,                // MSSQL
  /'\s*;\s*--/,                  // '; --
];

// ── Critical security headers to check ──
const REQUIRED_HEADERS = [
  { name: 'content-security-policy', label: 'Content-Security-Policy' },
  { name: 'x-frame-options',         label: 'X-Frame-Options' },
  { name: 'x-content-type-options',  label: 'X-Content-Type-Options' },
  { name: 'strict-transport-security', label: 'HSTS' },
  { name: 'referrer-policy',         label: 'Referrer-Policy' },
];

// ── HTTP client config (defensive, read-only) ──
const httpClient = axios.create({
  timeout: 8000,
  maxRedirects: 3,
  headers: {
    'User-Agent': 'SurakshaScan/1.0 Security Checker (educational)',
    'Accept': 'text/html,application/xhtml+xml',
  },
  validateStatus: () => true, // Accept any status to read headers
});

/**
 * Main entry point – runs all checks on a URL
 * @param {string} url - Target URL
 * @returns {object} Full scan report
 */
async function runAllChecks(url) {
  const timestamp = new Date().toISOString();

  // Fetch the page (basic GET)
  let response;
  try {
    response = await httpClient.get(url);
  } catch (err) {
    throw new Error(`Cannot connect to ${url}: ${err.message}`);
  }

  const headers     = response.headers || {};
  const body        = typeof response.data === 'string' ? response.data : '';
  const finalUrl    = response.request?.res?.responseUrl || url;

  // Run all checks
  const results = [
    checkHttps(finalUrl, url),
    checkHeaders(headers),
    checkXss(url, body),
    checkSqli(url),
  ];

  // Compute score
  const score = computeScore(results);

  // Build recommendations
  const recommendations = buildRecommendations(results);

  return {
    url,
    finalUrl,
    timestamp,
    statusCode: response.status,
    score,
    results,
    recommendations,
  };
}

// ══════════════════════════════════════════════════
// CHECK 1: HTTPS
// ══════════════════════════════════════════════════
function checkHttps(finalUrl, originalUrl) {
  const usedHttps  = originalUrl.startsWith('https://');
  const endedHttps = finalUrl.startsWith('https://');

  let status, detail, secure;

  if (endedHttps) {
    secure = true;
    status = 'Secure';
    detail = usedHttps
      ? 'Site uses HTTPS encryption (TLS) throughout.'
      : 'HTTP redirected to HTTPS — encryption is active.';
  } else {
    secure = false;
    status = 'Not Secure';
    detail = 'Site does not use HTTPS. All data is transmitted in plaintext.';
  }

  return { key: 'https', label: 'HTTPS', status, secure, detail };
}

// ══════════════════════════════════════════════════
// CHECK 2: SECURITY HEADERS
// ══════════════════════════════════════════════════
function checkHeaders(headers) {
  const present = [];
  const missing = [];

  REQUIRED_HEADERS.forEach(h => {
    if (headers[h.name]) {
      present.push(h.label);
    } else {
      missing.push(h.label);
    }
  });

  const all     = present.length === REQUIRED_HEADERS.length;
  const none    = present.length === 0;
  const partial = !all && !none;

  let status, detail, secure, warning;

  if (all) {
    secure = true;
    status = 'All Present';
    detail = `All ${REQUIRED_HEADERS.length} critical headers are set.`;
  } else if (none) {
    secure = false;
    status = 'Missing';
    detail = `No security headers found. Missing: ${missing.join(', ')}.`;
  } else {
    secure  = false;
    warning = true;
    status  = 'Partially Present';
    detail  = `${present.length}/${REQUIRED_HEADERS.length} headers found. Missing: ${missing.join(', ')}.`;
  }

  return {
    key: 'headers',
    label: 'Security Headers',
    status, secure, warning, detail,
    present, missing,
  };
}

// ══════════════════════════════════════════════════
// CHECK 3: XSS PATTERN DETECTION
// ══════════════════════════════════════════════════
function checkXss(url, body) {
  const matched = [];

  // Check URL
  XSS_PATTERNS.forEach(pattern => {
    if (pattern.test(url)) matched.push('URL parameter');
  });

  // Check first 50KB of response body (avoid huge pages)
  const sample = body.slice(0, 50000);
  XSS_PATTERNS.forEach(pattern => {
    if (pattern.test(sample)) {
      const tag = sample.match(pattern)?.[0];
      if (tag) matched.push(`Body: "${tag.slice(0, 30)}"`);
    }
  });

  const unique = [...new Set(matched)];
  const found  = unique.length > 0;

  return {
    key:    'xss',
    label:  'XSS Detection',
    status: found ? 'Risk Detected' : 'No Patterns Found',
    secure: !found,
    detail: found
      ? `Potential XSS indicators found: ${unique.slice(0, 3).join(', ')}`
      : 'No obvious XSS patterns detected in URL or response.',
  };
}

// ══════════════════════════════════════════════════
// CHECK 4: SQL INJECTION PATTERN DETECTION
// ══════════════════════════════════════════════════
function checkSqli(url) {
  const matched = [];

  SQLI_PATTERNS.forEach(pattern => {
    if (pattern.test(decodeURIComponent(url))) {
      matched.push(pattern.source.slice(0, 30));
    }
  });

  // Also check query parameters
  try {
    const parsed = new URL(url);
    parsed.searchParams.forEach((val, key) => {
      SQLI_PATTERNS.forEach(pattern => {
        if (pattern.test(val)) matched.push(`param[${key}]`);
      });
    });
  } catch {}

  const unique = [...new Set(matched)];
  const found  = unique.length > 0;

  return {
    key:    'sqli',
    label:  'SQL Injection',
    status: found ? 'Risk Detected' : 'No Patterns Found',
    secure: !found,
    detail: found
      ? `SQL injection patterns found in URL parameters: ${unique.slice(0, 2).join(', ')}`
      : 'No SQL injection patterns detected in URL or query parameters.',
  };
}

// ══════════════════════════════════════════════════
// SCORE CALCULATION (out of 100)
// ══════════════════════════════════════════════════
const WEIGHTS = { https: 30, headers: 35, xss: 20, sqli: 15 };

function computeScore(results) {
  let score = 0;
  results.forEach(r => {
    const w = WEIGHTS[r.key] || 0;
    if (r.secure)        score += w;
    else if (r.warning)  score += Math.floor(w * 0.5);
  });
  return Math.max(0, Math.min(100, score));
}

// ══════════════════════════════════════════════════
// RECOMMENDATIONS
// ══════════════════════════════════════════════════
function buildRecommendations(results) {
  const recs = [];

  results.forEach(r => {
    if (r.secure) return;

    switch (r.key) {
      case 'https':
        recs.push({
          severity: 'high',
          text: '🔒 Migrate to HTTPS. Use Let\'s Encrypt for a free TLS certificate. Set up HTTP→HTTPS redirects at server level.'
        });
        break;

      case 'headers':
        if (r.missing && r.missing.length > 0) {
          recs.push({
            severity: r.warning ? 'medium' : 'high',
            text: `🛡️ Add missing security headers: ${r.missing.join(', ')}. These are free to implement and block many attacks immediately.`
          });
        }
        break;

      case 'xss':
        recs.push({
          severity: 'high',
          text: '⚡ Potential XSS risk: Sanitize all user-supplied input before rendering. Implement a strict Content-Security-Policy. Use frameworks with automatic escaping.'
        });
        break;

      case 'sqli':
        recs.push({
          severity: 'high',
          text: '💉 SQL Injection risk: Always use parameterized queries or prepared statements. Never concatenate user input into SQL strings. Validate all parameters server-side.'
        });
        break;
    }
  });

  if (recs.length === 0) {
    recs.push({
      severity: 'low',
      text: '✅ Basic security checks passed. Consider a professional penetration test for deeper analysis and advanced vulnerability coverage.'
    });
  }

  return recs;
}

module.exports = { runAllChecks };