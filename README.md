# 🛡️ SurakshaScan — Web Vulnerability Scanner

> A defensive cybersecurity tool that analyzes websites for common security vulnerabilities.  
> Built for security awareness and education. Inspired by **OWASP Top 10**.

**[🔴 Live Demo](https://suraksha-scan.vercel.app)** &nbsp;|&nbsp; **[📸 Screenshots](#screenshots)**

---

## 🧠 What This Project Does

SurakshaScan performs **non-invasive, read-only security checks** on any public website:

| Check | What It Detects |
|-------|----------------|
| 🔒 HTTPS | Whether the site uses TLS encryption |
| 🛡️ Security Headers | Missing CSP, X-Frame-Options, HSTS, etc. |
| ⚡ XSS Detection | Script injection patterns in URL and page body |
| 💉 SQL Injection | SQL-like patterns in URL parameters |

Each scan generates a **security score (0–100)** and grade (A–F) with actionable recommendations.

---

## 🎯 Key Features

- 🔍 **Real-time scanning** with animated progress UI
- 📊 **Score & Grade system** based on OWASP severity weights  
- 🚦 **Rate limiting** — 2 scans/min per IP to prevent abuse
- 📚 **Built-in Study module** — learn XSS, SQLi, HTTPS, Headers
- 📱 **Fully responsive** — works on desktop, tablet, and mobile
- 🌙 **Dark terminal aesthetic** dashboard UI

---

## 🛠️ Tech Stack

**Frontend:** HTML5, CSS3, Vanilla JavaScript  
**Backend:** Node.js, Express.js, Axios  
**Security:** express-rate-limit, CORS, Helmet  
**Design:** Custom CSS, Google Fonts (Syne, DM Sans, Share Tech Mono)

---

## 🚀 Run Locally

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/SurakshaScan.git
cd SurakshaScan

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# 4. Open in browser
# http://localhost:3000
```

> **No database needed.** No API keys needed. Just Node.js v18+.

---

## 📁 Project Structure

```
SurakshaScan/
├── frontend/
│   ├── index.html           # Single-page dashboard
│   ├── css/style.css        # Dark terminal UI styles
│   └── js/script.js         # Navigation, scan flow, results
│
├── backend/
│   ├── server.js            # Express server entry point
│   ├── routes/scanRoutes.js # POST /scan endpoint
│   ├── services/
│   │   └── scannerService.js # All security check logic
│   └── middleware/
│       └── rateLimiter.js   # 2 scans/min rate limiting
│
├── package.json
└── README.md
```

---

## 🔐 Security Checks — Technical Details

**HTTPS Check**
Verifies TLS is active on the final redirected URL, detecting HTTP→HTTPS upgrades.

**Security Headers**
Checks for: `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`

**XSS Detection**
Pattern-matches against known XSS vectors: `<script>`, `javascript:`, inline event handlers (`onerror=`), `eval()`, `document.cookie`, and more — in both the URL and page response body.

**SQL Injection**
Scans URL and query parameters for SQLi patterns: `UNION SELECT`, `OR 1=1`, `; DROP TABLE`, time-based blind injection (`SLEEP()`), and comment sequences.

---

## 📊 Scoring System

| Score | Grade | Meaning |
|-------|-------|---------|
| 80–100 | A | Strong security posture |
| 65–79 | B | Minor improvements needed |
| 50–64 | C | Moderate risk |
| 35–49 | D | High risk |
| 0–34 | F | Critical — immediate action required |

Weights: HTTPS (30pts) + Headers (35pts) + XSS (20pts) + SQLi (15pts)

---

## ⚠️ Disclaimer

- ❌ This is **NOT** a penetration testing tool
- ✅ Only basic, **non-invasive, read-only** checks are performed
- 🌐 Only **publicly accessible** data is analyzed
- ⚖️ **Never** scan systems you do not own or have explicit permission to test
- 📋 Results are **informational only** — not a substitute for professional security audits

---

## 📚 Learning Resources Used

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [MDN HTTP Security Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers)
- [SecurityHeaders.com](https://securityheaders.com)

---

## 🤝 Contributing

Pull requests welcome! For major changes, please open an issue first.

---

*Built as a cybersecurity learning project. Not affiliated with OWASP.*
