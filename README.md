# AI-Powered Complete SEO Audit, Search Engine Analytics & SEO Improvement Automation Platform

[![CI/CD](https://github.com/company/seo-intelligence-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/company/seo-intelligence-platform)
[![License](https://img.shields.io/badge/license-Commercial-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Playwright](https://img.shields.io/badge/Playwright-1.50-green)](https://playwright.dev/)
[![Security](https://img.shields.io/badge/SSRF_Protected-Strict-success)](https://owasp.org/)

A production-grade, enterprise Full-Stack SaaS platform that automatically audits any public website, identifies every detectable SEO issue, analyzes search engine visibility across **Google, Microsoft Bing, and Yahoo Search**, generates interactive reports, and produces actionable **30/60/90-day AI-powered SEO improvement strategies**.

---

## 1. System Architecture

```
                                  +------------------------------------+
                                  |         React 18 + Vite UI         |
                                  |   (Tailwind CSS + Recharts + E2EE) |
                                  +-----------------+------------------+
                                                    | (TLS + WebCrypto)
                                                    v
                                  +------------------------------------+
                                  |         Express API Gateway        |
                                  |   (Auth, SSRF Protector, RateLimit)|
                                  +--------+------------------+--------+
                                           |                  |
               +---------------------------+                  +---------------------------+
               v                                                                          v
+-------------------------------+                                          +-------------------------------+
|       Crawler Engine          |                                          |   Integrations & AI Service   |
| - Playwright DOM Headless     |                                          | - Anthropic Claude API        |
| - Cheerio Static Parser       |                                          | - Google Search Console API   |
| - Robots & Sitemap Parsers    |                                          | - Microsoft Bing Webmaster    |
| - axe-core WCAG Accessibility |                                          | - Yahoo SERP Data Adapter     |
+---------------+---------------+                                          +---------------+---------------+
                |                                                                          |
                +---------------------------+                  +---------------------------+
                                            v                  v
                                  +------------------------------------+
                                  |        Scoring & Issues Engine     |
                                  | (0-100 Categorical + Issue Fingerprints)|
                                  +-----------------+------------------+
                                                    |
                                                    v
                                  +------------------------------------+
                                  |   Databases & Cryptographic Store  |
                                  | - MongoDB (Users, Tasks, Audits)   |
                                  | - EncryptedReport (AES-256-GCM)   |
                                  | - Redis / BullMQ Job Queue         |
                                  +------------------------------------+
```

---

## 2. Mandatory Multi-Search Engine Coverage

Unlike generic auditing tools, the platform provides completely separate, dedicated intelligence dashboards and reporting for three search engines:

1. **Google Search SEO Analysis:**
   - Google Search Console API data adapter (clicks, impressions, CTR, average position).
   - Core Web Vitals (LCP < 2.5s, CLS < 0.1, INP < 200ms, FCP).
   - Rich Result eligibility and Schema.org structured data validation.
   - Google-specific ranking recommendations.

2. **Microsoft Bing Search SEO Analysis:**
   - Dedicated label: *Microsoft Bing Search Visibility (including the Bing-powered default search experience in Microsoft Edge)*.
   - Bing Webmaster Tools API adapter.
   - **IndexNow Protocol validation**: Detects root API key files and verifies instant URL push indexing status.
   - Lexical matching and heading structure signals.

3. **Yahoo Search SEO Analysis:**
   - Completely separate Yahoo Search reporting module.
   - Rigorous data classification: Distinguishes directly verified Yahoo observations vs. Bing-derived search infrastructure vs. licensed third-party SERP tracking.
   - Never fabricates unmeasured clicks or impressions. Displays `N/A — Yahoo-specific data source or integration unavailable` when disconnected.

4. **Search Engine Comparison Dashboard:**
   - Multi-engine side-by-side performance matrix.
   - **"HOW TO IMPROVE VISIBILITY ACROSS GOOGLE, BING AND YAHOO"**: Identifies common technical fundamentals, engine-specific tactical wins, and a prioritized combined strategy.

---

## 3. SEO Checkers & Auditing Modules

The platform implements every check with an operational checker, stored evidence, and remediation steps:

- **Crawlability & Indexability:** HTTP 2xx/3xx/4xx/5xx status codes, redirect chains and loops, broken internal & external links, orphan pages, meta robots (`noindex`, `nofollow`), X-Robots-Tag, canonical conflicts, duplicate content hashing, hreflang annotations, and URL structure rules (length > 115, uppercase, underscores).
- **Robots.txt & XML Sitemaps:** Rule syntax validation, user-agent blocks (`Googlebot`, `Bingbot`, `*`), allow/disallow parsing, crawl-delay, sitemap protocol limits (50MB / 50k URLs), and supplementary files (`llms.txt`, `ads.txt`, `security.txt`, `humans.txt`).
- **On-Page SEO:** Missing/duplicate titles, title pixel width estimation, meta descriptions (70–160 chars), H1–H6 hierarchy skips, image alt text analysis, missing width/height dimensions, WebP/AVIF format opportunities, anchor text quality, OpenGraph, and Twitter cards.
- **Technical SEO & Security:** HTTPS enforcement, mixed content detection, security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), compression (Gzip/Brotli), cache-control, and TTFB.
- **Structured Data (Schema.org):** JSON-LD and Microdata extraction across Organization, LocalBusiness, Product, Article, FAQPage, BreadcrumbList, WebSite, etc., with schema syntax and required property checks.
- **Accessibility:** WCAG 2.1 AA evaluation (axe-core) categorizing violations into Critical, Serious, Moderate, and Minor.

---

## 4. AI SEO Strategy & Improvement Center

Every audit includes two prominent actions:
1. **DOWNLOAD COMPLETE SEO REPORT** (Interactive HTML, PDF, JSON, CSV).
2. **GENERATE SEO IMPROVEMENT PLAN**:
   - Anthropic Claude API integration with strict Zod output validation.
   - Generates an executive condition analysis, quick wins, and a **30/60/90-Day Roadmap**:
     - *Days 1–30:* Technical foundation (crawl blockers, 4xx errors, sitemaps, security).
     - *Days 31–60:* Content depth, search intent, heading hierarchy, and metadata.
     - *Days 61–90:* Authority, advanced JSON-LD schemas, and multi-engine tracking.
   - **Task Management:** Kanban board, delegation to roles (*Technical SEO, Frontend Developer, Content Specialist, DevOps, Security*), deadlines, and progress bars.
   - **Before-and-After Verification:** Re-auditing a site compares baseline vs. subsequent audit results, measuring fixed, regressed, and new issues to transition tasks to `verified_fixed`.

---

## 5. Security & End-to-End Encryption (E2EE)

### SSRF Protection
The crawler engine implements deep SSRF safeguards:
- Blocks private IPv4 ranges (RFC 1918: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).
- Blocks loopback interfaces (`127.0.0.0/8`, `::1`, `localhost`).
- Blocks cloud metadata endpoints (`169.254.169.254`, `metadata.google.internal`).
- Enforces strict HTTP/HTTPS protocol validation and re-validates DNS on every redirect.

### Client-Side E2EE
- Reports can be encrypted directly in the user's browser using WebCrypto (PBKDF2 SHA-256 with 100,000 iterations + AES-256-GCM).
- Only ciphertext, IV, and salt are stored on the server. Decryption keys are never transmitted to the backend.
- Secure share links use URL fragments (`/share/ID#KEY`) ensuring the decryption key never touches server logs.

---

## 6. Installation & Quick Start

### Prerequisites
- Node.js >= 20
- MongoDB >= 6.0
- Redis >= 7.0
- Docker & Docker Compose (optional for containerized deployment)

### Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/company/seo-intelligence-platform.git
   cd seo-intelligence-platform
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your JWT secrets and optional provider API keys
   ```

3. **Install dependencies:**
   ```bash
   npm install --prefix backend
   npm install --prefix frontend
   ```

4. **Install Playwright browser binaries:**
   ```bash
   npx --prefix backend playwright install chromium
   ```

5. **Start backend and frontend in development mode:**
   ```bash
   # Terminal 1: Backend
   npm run start:backend

   # Terminal 2: Frontend
   npm run start:frontend
   ```

6. Open `http://localhost:5173` in your browser.

---

## 7. Docker Deployment

Deploy the full stack with MongoDB, Redis, Backend, Frontend, and Nginx reverse proxy:

```bash
docker compose up --build -d
```

Services will be accessible at:
- **Frontend & App:** `http://localhost:80`
- **Backend API:** `http://localhost:5000`
- **MongoDB:** `localhost:27017`
- **Redis:** `localhost:6379`

---

## 8. Test Execution

The platform includes comprehensive test suites across unit tests, security protections, and integration checks:

```bash
# Run unit tests (Robots parser, Scoring engine, Crypto, On-page)
npm --prefix backend run test

# Run security tests (SSRF, Cloud metadata rejection, Loopback blocking)
npm --prefix backend run test:security

# Run integration tests against local fixture website
npm --prefix backend run test:integration

# Run entire test suite
npm --prefix backend run test:all
```

---

## 9. API Reference

All endpoints are versioned under `/api/v1/`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new user account |
| `POST` | `/api/v1/auth/login` | Login with email and password |
| `POST` | `/api/v1/auth/refresh` | Refresh access token with token rotation |
| `POST` | `/api/v1/auth/logout` | Revoke session and clear cookies |
| `POST` | `/api/v1/audits` | Initialize background crawl and SEO audit |
| `GET` | `/api/v1/audits` | List user audits |
| `GET` | `/api/v1/audits/:id` | Get single audit status and score summary |
| `GET` | `/api/v1/audits/:id/progress` | Server-Sent Events (SSE) live crawl stream |
| `GET` | `/api/v1/audits/:id/report` | Fetch full audit intelligence report |
| `GET` | `/api/v1/audits/:id/export/:format` | Export report as `html`, `json`, `csv-issues`, or `csv-urls` |
| `POST` | `/api/v1/audits/:id/improvement-plan`| Generate AI 30/60/90-day improvement plan |
| `GET` | `/api/v1/improvement/plan/:auditId` | Get improvement tasks and timeline |
| `PATCH` | `/api/v1/improvement/task/:taskId` | Update task status, notes, or role |
| `POST` | `/api/v1/improvement/verify-audit-pair`| Compare audits and verify resolved tasks |
| `GET` | `/api/v1/search/google/:auditId` | Google Search Console & Core Web Vitals |
| `GET` | `/api/v1/search/bing/:auditId` | Microsoft Bing Webmaster & IndexNow status |
| `GET` | `/api/v1/search/yahoo/:auditId` | Yahoo Search SERP observations |
| `GET` | `/api/v1/search/comparison/:auditId`| Side-by-side comparison across all 3 engines |
| `POST` | `/api/v1/reports/:auditId/encrypted-upload`| Upload WebCrypto ciphertext |
| `GET` | `/api/v1/reports/:auditId/ciphertext`| Fetch ciphertext for browser-side decryption |
| `POST` | `/api/v1/reports/:auditId/share` | Generate expiring secure share link |
| `GET` | `/api/v1/reports/share/:shareId` | Public access to shared encrypted report |
| `GET` | `/api/v1/integrations` | List configured provider integrations |
| `POST` | `/api/v1/integrations/connect` | Connect provider with envelope encryption |
| `DELETE`| `/api/v1/integrations/:provider` | Remove provider integration |

---

## 10. License

Commercial Proprietary License. Built for internal agency operations and SaaS enterprise deployment.
#   S E O - A U T O M A T I O N  
 