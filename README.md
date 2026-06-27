# Cyber Shark

**Cyber Shark** is a desktop cybersecurity investigation platform built with Electron, React, and TypeScript. It helps SOC analysts and incident responders analyze URLs, emails, and documents, correlate evidence in investigation workspaces, enrich IOCs with threat intelligence providers, and get AI-assisted guidance — all from a unified, defender-focused workflow.

> **Disclaimer:** Cyber Shark is intended for **defensive cybersecurity and authorized investigation workflows only**. It does not support offensive operations, malware development, or unauthorized access. Always comply with applicable laws and organizational policies. API keys and sensitive data must be configured locally and are never committed to this repository.

## Features

### Investigation & analysis
- **Investigation Workspace** — case management, evidence correlation, notes, MITRE mapping, and report export
- **URL Analysis** — multi-provider URL intelligence (VirusTotal, Google Safe Browsing, URLScan, and more)
- **Email Analysis** — raw email / `.eml` parsing, SPF/DKIM/DMARC, URL and IOC extraction
- **Document Analysis** — file upload, macro/hash indicators, enrichment pipeline
- **Log Investigation** — security log review workflows
- **Threat Intelligence** — IOC lookup and provider enrichment

### AI & productivity
- **Cyber Shark AI Copilot** — full-window assistant with investigation context, evidence attachments, and product workflow guidance
- **Security Assistant** — conversational analysis with markdown and detection content generation (Sigma, Splunk, KQL)
- **Command palette** — keyboard-driven navigation (`Ctrl+K`)
- **New Investigation flow** — guided case creation with enterprise modal UX

### Platform
- **API Integrations** — secure key storage via Electron `safeStorage` (Settings → API Integrations)
- **OpenAI integration** — optional live AI via main-process IPC (keys in `.env` or Settings, never in source)
- **Enterprise design system** — reusable components, themes, responsive modals, accessibility patterns
- **Persistent investigation store** — local case and evidence persistence

## Screenshots

<!-- Add screenshots after first release build -->
| Dashboard | Investigation Workspace |
|-----------|-------------------------|
| _Coming soon_ | _Coming soon_ |

| URL Analysis | AI Copilot |
|--------------|------------|
| _Coming soon_ | _Coming soon_ |

## Installation

### Prerequisites
- **Node.js** 20+ (LTS recommended)
- **npm** 10+
- **Git**

### Clone & install

```bash
git clone https://github.com/Yashwanth-Setty/cyber-shark.git
cd cyber-shark
npm install
```

### Configure secrets (local only)

```bash
cp .env.example .env
```

Edit `.env` with your OpenAI settings, or add provider keys in the app under **Settings → API Integrations**.

> Never commit `.env`, `integration-secrets.json`, or API keys to Git.

## Running Electron (development)

```bash
npm run dev:electron
```

This starts the Vite dev server at `http://127.0.0.1:5173` and launches the Electron desktop shell.

Web-only dev (no Electron APIs):

```bash
npm run dev
```

## Building

```bash
npm run build
```

Package installers (Windows/macOS/Linux):

```bash
npm run package
```

Output is written to `release/`.

## Technology stack

| Layer | Technologies |
|-------|----------------|
| Desktop | Electron 33, Node.js |
| UI | React 18, TypeScript, Vite 5 |
| Styling | Tailwind CSS, Radix UI, Framer Motion |
| State | Zustand (with localStorage persistence) |
| AI | OpenAI Chat Completions & Embeddings (optional, main-process) |
| Threat intel | VirusTotal, AbuseIPDB, Shodan, OTX, Safe Browsing, and more |

## Project structure

```
cyber-shark/
├── electron/          # Main process, IPC, provider bridges, OpenAI
├── src/
│   ├── components/    # UI, enterprise system, AI Copilot
│   ├── pages/         # Analysis modules & workspace
│   ├── services/      # Intelligence, integrations, AI
│   └── store/         # Global & investigation state
├── build/             # App icons & packaging assets
└── scripts/           # Electron build helpers
```

## Roadmap

### v0.5 Alpha (current)
- Core analysis modules and investigation workspace
- Enterprise modal system and input UX fixes
- OpenAI Copilot with evidence attachments
- Secure integration key storage

### v0.6 Enterprise UI (planned)
- Unified enterprise design across all remaining modules
- Settings, export, and preview dialogs via `EnterpriseModal`
- Live provider connection tests and status dashboard
- Investigation-aware Copilot wired to active case store end-to-end
- Screenshot analysis polish and accessibility audit

### Future
- RAG / embeddings over investigation evidence
- Team collaboration and case export formats
- SIEM connector templates (Splunk, Sentinel, Elastic)

## License

This project is licensed under the [MIT License](LICENSE).

## Author

**Yashwanth Setty** — [github.com/Yashwanth-Setty](https://github.com/Yashwanth-Setty)

---

For security issues related to accidental secret exposure, rotate affected keys immediately and open a private advisory with the maintainer.
