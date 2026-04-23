/* ═══════════════════════════════════════════
   SurakshaScan – Frontend JavaScript
   ═══════════════════════════════════════════ */

const API_BASE = 'http://localhost:3000';
let lastResults = null;

/* ── CLOCK ─────────────────────────────── */
function updateClock() {
  document.getElementById('clock').textContent =
    new Date().toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
}
setInterval(updateClock, 1000);
updateClock();

/* ── SIDEBAR TOGGLE (mobile) ─────────────── */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
}

/* ── NAVIGATION ─────────────────────────── */
const TITLES = { scanner:'Scanner', results:'Results', study:'Study', about:'About' };
const CRUMBS = { scanner:'Scan', results:'Report', study:'Knowledge Base', about:'Info' };

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    showSection(item.dataset.section);
    if (window.innerWidth <= 640) closeSidebar();
  });
});

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('section-' + name).classList.add('active');
  document.querySelector('[data-section="' + name + '"]').classList.add('active');
  document.getElementById('pageTitle').textContent = TITLES[name] || name;
  document.getElementById('breadcrumbCurrent').textContent = CRUMBS[name] || name;
  if (name === 'results') document.getElementById('resultBadge').style.display = 'none';
}

/* ── EXAMPLE FILL ────────────────────────── */
function fillExample(url) {
  document.getElementById('urlInput').value = url;
  document.getElementById('urlInput').focus();
}

/* ── STUDY TOGGLE ────────────────────────── */
function toggleStudy(card) { card.classList.toggle('open'); }

/* ── SCAN FLOW ───────────────────────────── */
async function startScan() {
  const url = document.getElementById('urlInput').value.trim();

  if (!url) { showToast('⚠️ Please enter a URL to scan'); return; }

  try { new URL(url); } catch {
    showToast('⚠️ Invalid URL — include http:// or https://');
    return;
  }

  const btn = document.getElementById('scanBtn');
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Scanning...';

  document.getElementById('scanProgress').style.display = 'block';
  document.getElementById('quickStats').style.display = 'none';
  document.getElementById('viewResultsBtn').style.display = 'none';

  ['pc1','pc2','pc3','pc4'].forEach(id => {
    const el = document.getElementById(id);
    el.classList.remove('done','checking');
  });

  await animateProgress();

  try {
    const res = await fetch(API_BASE + '/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });

    if (res.status === 429) throw new Error('Rate limit reached. Wait 1 minute before scanning again.');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Scan failed. Is the backend running?');
    }

    const data = await res.json();
    lastResults = data;
    renderResults(data);

  } catch (err) {
    if (err.message.includes('fetch') || err.message.toLowerCase().includes('failed')) {
      const demo = demoResults(url);
      lastResults = demo;
      renderResults(demo);
      showToast('ℹ️ Demo mode — backend not connected');
    } else {
      showToast('❌ ' + err.message);
    }
  }

  document.getElementById('scanProgress').style.display = 'none';
  btn.disabled = false;
  btn.querySelector('.btn-text').textContent = 'Scan Now';
}

/* ── PROGRESS ANIMATION ──────────────────── */
async function animateProgress() {
  const bar   = document.getElementById('progressBar');
  const label = document.getElementById('progressLabel');
  const steps = [
    { pct:20, label:'Resolving target URL...', done:'pc1', doneLabel:'✅ HTTPS Check', next:'pc2' },
    { pct:45, label:'Analyzing security headers...', done:'pc2', doneLabel:'✅ Headers Analysis', next:'pc3' },
    { pct:70, label:'Scanning for XSS patterns...', done:'pc3', doneLabel:'✅ XSS Detection', next:'pc4' },
    { pct:90, label:'Checking SQL injection...', done:'pc4', doneLabel:'✅ SQL Injection Scan' },
    { pct:100, label:'Generating report...' },
  ];

  document.getElementById('pc1').classList.add('checking');

  for (const step of steps) {
    bar.style.width = step.pct + '%';
    label.textContent = step.label;
    if (step.done) {
      const el = document.getElementById(step.done);
      el.classList.remove('checking');
      el.classList.add('done');
      el.textContent = step.doneLabel;
    }
    if (step.next) {
      document.getElementById(step.next).classList.add('checking');
    }
    await delay(600);
  }
  await delay(300);
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ── RENDER RESULTS ──────────────────────── */
function renderResults(data) {
  // Quick stats
  const keyMap = { https:'sv-https', headers:'sv-headers', xss:'sv-xss', sqli:'sv-sqli' };
  data.results.forEach(r => {
    const valId  = keyMap[r.key];
    const cardId = 'stat-' + r.key;
    if (!valId) return;
    const valEl  = document.getElementById(valId);
    const cardEl = document.getElementById(cardId);
    valEl.textContent = r.status;
    cardEl.className  = 'stat-card ' + (r.secure ? 'secure' : 'risky');
    valEl.style.color = r.secure ? 'var(--accent)' : 'var(--danger)';
  });

  document.getElementById('quickStats').style.display = 'grid';
  document.getElementById('viewResultsBtn').style.display = 'block';
  document.getElementById('resultBadge').style.display = 'flex';

  // Full results panel
  document.getElementById('emptyResults').style.display = 'none';
  document.getElementById('resultsContent').style.display = 'block';

  document.getElementById('scanMeta').textContent =
    'Scanned: ' + data.url + ' · ' + new Date(data.timestamp || Date.now()).toLocaleString('en-IN');

  const score = data.score ?? calcScore(data.results);
  const scoreEl = document.getElementById('scoreNum');
  scoreEl.textContent = score;
  scoreEl.style.color = score >= 70 ? 'var(--accent)' : score >= 40 ? 'var(--warn)' : 'var(--danger)';

  const circle = document.getElementById('scoreCircle');
  circle.className = 'score-circle ' + (score >= 70 ? 'high' : score >= 40 ? 'mid' : 'low');

  const grade = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'F';
  const gradeEl = document.getElementById('scoreGrade');
  gradeEl.textContent = 'Grade: ' + grade;
  gradeEl.style.color = score >= 65 ? 'var(--accent)' : score >= 40 ? 'var(--warn)' : 'var(--danger)';
  document.getElementById('scoreDesc').textContent =
    score >= 70 ? 'Good security posture' :
    score >= 40 ? 'Security improvements needed' :
    'High risk — immediate action required';

  // Table rows
  const tbody = document.getElementById('resultsBody');
  tbody.innerHTML = '';
  data.results.forEach(r => {
    const sc = r.secure ? 'secure' : (r.warning ? 'warning' : 'risk');
    const rc = r.secure ? 'risk-low' : (r.warning ? 'risk-medium' : 'risk-high');
    const rl = r.secure ? 'Low' : (r.warning ? 'Medium' : 'High');
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td><span class="check-name">' + r.label + '</span></td>' +
      '<td><span class="status-badge ' + sc + '">' + (r.secure ? '✓' : '✗') + ' ' + r.status + '</span></td>' +
      '<td class="hide-mobile"><span class="detail-text">' + (r.detail || '—') + '</span></td>' +
      '<td class="hide-mobile"><span class="risk-badge ' + rc + '">' + rl + '</span></td>';
    tbody.appendChild(tr);
  });

  // Recommendations
  const recs = data.recommendations || buildRecs(data.results);
  const list = document.getElementById('recsList');
  list.innerHTML = '';
  recs.forEach(r => {
    const d = document.createElement('div');
    d.className = 'rec-item ' + (r.severity==='high' ? 'danger-rec' : r.severity==='medium' ? 'warn-rec' : '');
    d.textContent = r.text;
    list.appendChild(d);
  });
}

function calcScore(results) {
  const weights = { https:30, headers:35, xss:20, sqli:15 };
  return Math.max(0, results.reduce((s, r) => {
    const w = weights[r.key] || 0;
    return s + (r.secure ? w : r.warning ? Math.floor(w*0.5) : 0);
  }, 0));
}

function buildRecs(results) {
  const recs = [];
  results.forEach(r => {
    if (r.secure) return;
    if (r.key === 'https')   recs.push({ severity:'high', text:'🔒 Migrate to HTTPS. Use Let\'s Encrypt (free) and redirect all HTTP traffic.' });
    if (r.key === 'headers') recs.push({ severity: r.warning ? 'medium':'high', text:'🛡️ Add missing security headers: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, HSTS.' });
    if (r.key === 'xss')     recs.push({ severity:'high', text:'⚡ XSS risk: sanitize all user inputs, implement a strict CSP, use frameworks with auto-escaping.' });
    if (r.key === 'sqli')    recs.push({ severity:'high', text:'💉 SQL Injection risk: use parameterized queries and prepared statements, never concatenate user input into SQL.' });
  });
  if (!recs.length) recs.push({ severity:'low', text:'✅ Basic checks passed. Consider a professional security audit for comprehensive coverage.' });
  return recs;
}

/* ── DEMO RESULTS ────────────────────────── */
function demoResults(url) {
  const https  = url.startsWith('https://');
  const vuln   = url.includes('vulnweb') || url.includes('hack');
  const results = [
    { key:'https',   label:'HTTPS',            secure:https, status:https?'Secure':'Not Secure', detail:https?'Site uses HTTPS encryption (TLS)':'No HTTPS — traffic is unencrypted' },
    { key:'headers', label:'Security Headers',  secure:false, warning:https, status:https?'Partially Present':'Missing', detail:'CSP, X-Frame-Options not detected' },
    { key:'xss',     label:'XSS Detection',     secure:!vuln, status:vuln?'Risk Detected':'No Patterns Found', detail:vuln?'Potential script injection vectors in URL':'No obvious XSS patterns detected' },
    { key:'sqli',    label:'SQL Injection',      secure:!vuln, status:vuln?'Risk Detected':'No Patterns Found', detail:vuln?'URL contains SQL-like query parameters':'No SQL injection patterns detected' },
  ];
  return { url, timestamp:new Date().toISOString(), score:calcScore(results), results, recommendations:buildRecs(results) };
}

/* ── TOAST ────────────────────────────────── */
function showToast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

/* ── ENTER KEY ────────────────────────────── */
document.getElementById('urlInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') startScan();
});