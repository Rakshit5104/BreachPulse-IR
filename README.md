# BreachPulse IR

An incident response war-room web application, log-watcher agent, and SHA-256 hash-chained audit ledger designed for teams handling data breaches, ransomware, compromised cloud credentials, or account takeovers.

## Features
- **Incident Triage & Severity Classification:** Adjusts severity and compliance notes based on attack vector, PII exposure, and production downtime.
- **Phase-Wise Response Playbook:** Step-by-step containment, forensics, and escalation controls with chain-of-custody warnings and phase filters.
- **Live Attack Drill Mode:** Simulates active threat alerts so teams can practice incident response and audit logging.
- **IOC Artifact Triage:** Quick pattern classification for suspicious IPv4 addresses, domains, and file hashes.
- **Forensic Chain-of-Custody Guard:** Warns against actions that destroy volatile evidence (such as rebooting an infected host before capturing RAM) and tracks a forensic integrity score.
- **SHA-256 Hash-Chained Audit Ledger & Webhook API:** Stores timestamped entries in `backend/data/ledger.json` linked by SHA-256 hashes, with endpoints at `/api/health`, `/api/ledger`, `/api/ledger/verify`, and `POST /api/alerts/ingest`.
- **Log-Watcher Agent (`backend/agent.js`):** Monitors `backend/data/server-access.log` and forwards suspicious events to the backend ingestion endpoint.
- **Escalation Drafts & Printable Audit Report:** Generates CERT-In/regulatory notices, executive briefings, customer advisories, and a print/PDF-ready incident report.

## How to Run Locally
1. Clone or download the repository:
   ```bash
   git clone https://github.com/Rakshit5104/BreachPulse-IR.git
   cd BreachPulse-IR

2. How Users Can Uninstall BreachPulse IR
Stop the Running Processes: In any terminal running
node backend/server.js or node backend/agent.js,
press Ctrl + C.

Delete the Project Folder: Remove the cloned BreachPulse-IR directory:

A. Windows (PowerShell):

cd ..
Remove-Item -Recurse -Force BreachPulse-IR

macOS / Linux:
cd ..
rm -rf BreachPulse-IR
