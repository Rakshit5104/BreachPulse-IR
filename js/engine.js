const IREngine = {
  STORAGE_KEY: "breachpulse_ir_v2",

  createDefaultState() {
    return {
      orgName: "NovaPay Financial Services",
      leadName: "Rakshit Soni (IR Lead)",
      breachType: "pii_leak",
      piiExposed: true,
      prodDown: false,
      completedSteps: {},
      logs: [],
      forensicScore: 100,
      elapsedSeconds: 0,
      slaRemaining: 6 * 3600,
      drillActive: false,
      drillStep: 0,
      activeFilter: "ALL",
      activeDraftTab: "cert"
    };
  },

  loadState() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return this.createDefaultState();
      return { ...this.createDefaultState(), ...JSON.parse(raw) };
    } catch {
      return this.createDefaultState();
    }
  },

  saveState(state) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
  },

  getActiveSteps(state) {
    const vector = BreachData.vectors[state.breachType] || BreachData.vectors.pii_leak;
    const steps = [...vector.steps];

    if (state.piiExposed && state.breachType !== "pii_leak") {
      steps.push({
        id: "dynamic_pii_escalation",
        phase: "Escalate",
        window: "PII MANDATE",
        title: "Assess Exposed Personal Data & Trigger Statutory Notice",
        desc: "PII exposure is flagged alongside primary attack vector; document affected user attributes for legal filing.",
        forensicTip: "Preserve exact audit trail of data-scope discovery."
      });
    }
    return steps;
  },

  classifyIOC(rawValue) {
    const val = rawValue.trim();
    const isIPv4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(val);
    const isSHA256 = /^[a-fA-F0-9]{64}$/.test(val);
    const isMD5orSHA1 = /^[a-fA-F0-9]{32,40}$/.test(val);
    const highRiskPattern = /(185\.220\.|login|verify|secure|update|ngrok|duckdns|\.xyz|\.top|\.tk)/i.test(val);

    if (highRiskPattern) {
      return {
        type: isIPv4 ? "Malicious IPv4" : "Suspicious Domain / URL",
        severity: "CRITICAL",
        verdict: "High-confidence malicious indicator. Block egress immediately at firewall/DNS and search historical logs.",
        badgeClass: "bg-red-950/60 border-red-500/50 text-red-200"
      };
    }
    if (isSHA256 || isMD5orSHA1) {
      return {
        type: isSHA256 ? "SHA-256 Artifact Hash" : "File Hash",
        severity: "HIGH",
        verdict: "Cryptographic file fingerprint recorded. Scan endpoints and quarantine matching binaries.",
        badgeClass: "bg-cyan-950/50 border-cyan-500/50 text-cyan-200"
      };
    }
    return {
      type: isIPv4 ? "External IPv4" : "Domain / Artifact",
      severity: "MEDIUM",
      verdict: "Indicator logged for SIEM/WAF correlation. Monitor outbound traffic before whitelisting.",
      badgeClass: "bg-amber-950/50 border-amber-500/50 text-amber-200"
    };
  },

  generateEscalationText(state) {
    const vector = BreachData.vectors[state.breachType];
    const steps = this.getActiveSteps(state);
    const doneCount = steps.filter(s => state.completedSteps[s.id]).length;
    const severity = state.piiExposed || state.prodDown ? "CRITICAL" : "HIGH";
    const timestamp = new Date().toLocaleString("en-IN");

    if (state.activeDraftTab === "cert") {
      return `INCIDENT REPORT — REGULATORY & CERT-IN ESCALATION
==================================================
Organisation      : ${state.orgName}
Incident Lead     : ${state.leadName}
Timestamp (IST)   : ${timestamp}
Attack Vector     : ${vector.label}
Severity Level    : ${severity}
PII Exposed       : ${state.piiExposed ? "YES — Assessment Active" : "NO"}

CONTAINMENT & FORENSIC STATUS:
- Playbook Controls Executed: ${doneCount} of ${steps.length} verified.
- Volatile logs, network flow records, and IOC hashes preserved under chain-of-custody.
- Forensic Integrity Score: ${state.forensicScore}/100.
- Full root-cause analysis will follow within the statutory reporting window.`;
    }

    if (state.activeDraftTab === "board") {
      return `EXECUTIVE & LEGAL CRISIS BRIEFING
==================================================
To: Executive Leadership & General Counsel — ${state.orgName}
From: ${state.leadName} | Time: ${timestamp}

1. SITUATION: Detected ${vector.label.toLowerCase()} (${severity} severity).
2. IMMEDIATE ACTION: Golden-Hour containment activated (${doneCount}/${steps.length} controls completed).
3. COMPLIANCE POSTURE: ${vector.compliance}
4. NEXT 2 HOURS: Complete forensic scope verification and approve external stakeholder advisory.`;
    }

    return `SUBJECT: Important Security Notice & Recommended Account Actions — ${state.orgName}

Dear Customer,
We are notifying you of a recent security incident involving ${vector.label.toLowerCase()} identified by our security team on ${timestamp}.

IMMEDIATE STEPS WE TOOK:
• Isolated affected infrastructure and revoked active session credentials.
• Initiated forensic investigation and notified relevant authorities.

RECOMMENDED STEPS FOR YOU:
1. Update your account password immediately using a strong, unique passphrase.
2. Enable Multi-Factor Authentication (MFA) on your profile.
3. Ignore any unsolicited calls or links requesting OTPs or verification codes.

Dedicated Security Desk: security@${state.orgName.toLowerCase().replace(/[^a-z0-9]/g, "")}.in`;
  },

  buildPrintableReportHTML(state) {
    const vector = BreachData.vectors[state.breachType];
    const steps = this.getActiveSteps(state);
    const doneCount = steps.filter(s => state.completedSteps[s.id]).length;

    return `
      <div class="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
        <div>
          <div class="text-[10px] font-mono uppercase tracking-widest text-slate-500">CONFIDENTIAL • INCIDENT RESPONSE AUDIT RECORD</div>
          <h1 class="text-2xl font-bold text-slate-900 mt-1">${state.orgName}</h1>
          <p class="text-slate-600 mt-0.5">Vector: <strong>${vector.label}</strong></p>
        </div>
        <div class="text-right font-mono text-[11px]">
          <div><strong>Generated:</strong> ${new Date().toLocaleString("en-IN")}</div>
          <div><strong>Lead:</strong> ${state.leadName}</div>
          <div><strong>Forensic Integrity:</strong> ${state.forensicScore}/100</div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-3 bg-slate-100 p-3 rounded-lg border border-slate-300">
        <div><span class="text-slate-500 block">Severity</span><strong>${state.piiExposed || state.prodDown ? "CRITICAL" : "HIGH"}</strong></div>
        <div><span class="text-slate-500 block">PII Exposure</span><strong>${state.piiExposed ? "YES" : "NO"}</strong></div>
        <div><span class="text-slate-500 block">Controls Completed</span><strong>${doneCount} / ${steps.length}</strong></div>
      </div>

      <div>
        <h2 class="font-bold text-sm uppercase tracking-wider border-b border-slate-300 pb-1 mb-2">1. Containment & Escalation Checklist Status</h2>
        <table class="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr class="bg-slate-200">
              <th class="p-2 border border-slate-300">Phase</th>
              <th class="p-2 border border-slate-300">Control Action</th>
              <th class="p-2 border border-slate-300">Status</th>
            </tr>
          </thead>
          <tbody>
            ${steps.map(s => `
              <tr>
                <td class="p-2 border border-slate-300 font-semibold">${s.phase}</td>
                <td class="p-2 border border-slate-300">${s.title}</td>
                <td class="p-2 border border-slate-300 font-mono font-bold ${state.completedSteps[s.id] ? "text-emerald-700" : "text-amber-700"}">
                  ${state.completedSteps[s.id] ? "VERIFIED" : "PENDING"}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div>
        <h2 class="font-bold text-sm uppercase tracking-wider border-b border-slate-300 pb-1 mb-2">2. Chain-of-Custody Evidence & Audit Log</h2>
        <div class="space-y-1.5 font-mono text-[10px]">
          ${state.logs.map(l => `
            <div class="p-2 bg-slate-50 border border-slate-200 rounded">
              <strong>[${l.time}] [${l.tag}] (${l.actor}):</strong> ${l.message}
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }
};