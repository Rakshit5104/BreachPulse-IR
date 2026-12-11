const App = {
  state: IREngine.loadState(),

  init() {
    document.getElementById("orgName").value = this.state.orgName;
    document.getElementById("leadName").value = this.state.leadName;
    document.getElementById("breachType").value = this.state.breachType;
    document.getElementById("piiExposed").checked = this.state.piiExposed;
    document.getElementById("prodDown").checked = this.state.prodDown;

    if (this.state.logs.length === 0) {
      this.recordLog("SYSTEM", "BreachPulse War-Room initialized. Golden-Hour clock active.", "BOOT");
    }

    this.renderAll();
    this.startTimers();
    this.startBackendSync();
  },

  formatClock(totalSec) {
    const safe = Math.max(0, totalSec);
    const h = String(Math.floor(safe / 3600)).padStart(2, "0");
    const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  },

  startTimers() {
    setInterval(() => {
      this.state.elapsedSeconds++;
      this.state.slaRemaining = Math.max(0, this.state.slaRemaining - 1);
      document.getElementById("timerDisplay").textContent = this.formatClock(this.state.elapsedSeconds);
      document.getElementById("slaDisplay").textContent = this.formatClock(this.state.slaRemaining);
    }, 1000);
  },

  startBackendSync() {
    setInterval(async () => {
      try {
        const res = await fetch("/api/ledger");
        if (!res.ok) return;
        const data = await res.json();
        if (!data.entries || !Array.isArray(data.entries)) return;

        const remoteLogs = data.entries
          .slice()
          .reverse()
          .map(e => ({
            time: new Date(e.timestamp).toLocaleTimeString("en-IN", { hour12: false }),
            actor: e.actor,
            message: e.message,
            tag: e.tag,
            hashShort: e.hash ? e.hash.slice(0, 12) : ""
          }));

        if (remoteLogs.length > this.state.logs.length) {
          this.state.logs = remoteLogs;
          IREngine.saveState(this.state);
          this.renderTimeline();
        }
      } catch {
        // Ignore if running in static-only mode
      }
    }, 3000);
  },

  async recordLog(actor, message, tag = "LOG") {
    const time = new Date().toLocaleTimeString("en-IN", { hour12: false });
    const fallbackEntry = { time, actor, message, tag };
    this.state.logs.unshift(fallbackEntry);
    IREngine.saveState(this.state);
    this.renderTimeline();

    try {
      const response = await fetch("http://localhost:3000/api/alerts/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: actor,
          severity: tag,
          message
        })
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.entry && data.entry.hash) {
          this.state.logs[0].hashShort = data.entry.hash.slice(0, 12);
          IREngine.saveState(this.state);
          this.renderTimeline();
        }
      }
    } catch {
      // Keep local log if offline or opened directly without backend
    }
  },

  updateTriage() {
    this.state.orgName = document.getElementById("orgName").value.trim() || "Organisation";
    this.state.leadName = document.getElementById("leadName").value.trim() || "IR Lead";
    this.state.breachType = document.getElementById("breachType").value;
    this.state.piiExposed = document.getElementById("piiExposed").checked;
    this.state.prodDown = document.getElementById("prodDown").checked;

    this.recordLog(this.state.leadName, `Updated triage vector to ${this.state.breachType.toUpperCase()} (PII: ${this.state.piiExposed ? "YES" : "NO"})`, "TRIAGE");
    this.renderAll();
  },

  toggleStep(stepId, stepTitle) {
    this.state.completedSteps[stepId] = !this.state.completedSteps[stepId];
    const statusText = this.state.completedSteps[stepId] ? "Verified control" : "Reopened control";
    this.recordLog(this.state.leadName, `${statusText}: ${stepTitle}`, "CONTROL");
    this.renderAll();
  },

  setFilter(phase) {
    this.state.activeFilter = phase;
    document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active-filter"));
    document.getElementById(`filter-${phase}`).classList.add("active-filter");
    this.renderPlaybook();
  },

  setDraftTab(tab) {
    this.state.activeDraftTab = tab;
    document.querySelectorAll(".draft-tab").forEach(btn => btn.classList.remove("active-draft"));
    document.getElementById(`draftTab-${tab}`).classList.add("active-draft");
    this.renderEscalationDraft();
  },

  copyEscalationDraft() {
    const box = document.getElementById("escalationBox");
    box.select();
    navigator.clipboard.writeText(box.value);
    this.recordLog(this.state.leadName, `Copied ${this.state.activeDraftTab.toUpperCase()} escalation draft.`, "NOTICE");
  },

  quickFillIOC(sample) {
    document.getElementById("iocInput").value = sample;
    this.scanIOC();
  },

  scanIOC() {
    const input = document.getElementById("iocInput").value.trim();
    const resEl = document.getElementById("iocResult");
    if (!input) return;

    const analysis = IREngine.classifyIOC(input);
    resEl.className = `text-xs p-3 rounded-lg border ${analysis.badgeClass}`;
    resEl.innerHTML = `
      <div class="flex items-center justify-between font-bold">
        <span>${analysis.type}</span>
        <span class="font-mono text-[10px]">${analysis.severity}</span>
      </div>
      <div class="font-mono text-[11px] mt-1 break-all opacity-90">${input}</div>
      <p class="mt-1.5 text-[11px] leading-snug">${analysis.verdict}</p>
    `;
    resEl.classList.remove("hidden");

    this.recordLog("IOC-Engine", `Scanned [${input}] -> ${analysis.severity} (${analysis.type})`, "IOC");
  },

  triggerForensicMistake() {
    this.state.forensicScore = Math.max(0, this.state.forensicScore - 25);
    this.recordLog("FORENSIC-GUARD", "CRITICAL ERROR SIMULATED: Server rebooted prior to RAM acquisition (-25 Integrity Score).", "ALERT");
    this.renderMetrics();
    alert("⚠️ FORENSIC CHAIN-OF-CUSTODY VIOLATION!\n\nRebooting a compromised host wipes volatile RAM processes, active sockets, and decryption keys.\n\nForensic Integrity Score penalized by 25 points.");
  },

  addCustomLog() {
    const noteEl = document.getElementById("logNote");
    const catEl = document.getElementById("logCategory");
    if (!noteEl.value.trim()) return;

    this.recordLog(this.state.leadName, noteEl.value.trim(), catEl.value);
    noteEl.value = "";
  },

  toggleDrill() {
    this.state.drillActive = !this.state.drillActive;
    const banner = document.getElementById("simBanner");
    const btnText = document.getElementById("drillBtnText");

    if (this.state.drillActive) {
      banner.classList.remove("hidden");
      btnText.textContent = "End Live Drill";
      this.state.drillStep = 0;
      const alertMsg = BreachData.drillEvents[0];
      document.getElementById("simAlertText").textContent = alertMsg;
      this.recordLog("DRILL-SIM", alertMsg, "THREAT");
    } else {
      banner.classList.add("hidden");
      btnText.textContent = "Live Attack Drill";
      this.recordLog("DRILL-SIM", "Simulated breach exercise concluded.", "INFO");
    }
    IREngine.saveState(this.state);
  },

  nextSimEvent() {
    this.state.drillStep = (this.state.drillStep + 1) % BreachData.drillEvents.length;
    const msg = BreachData.drillEvents[this.state.drillStep];
    document.getElementById("simAlertText").textContent = msg;
    this.recordLog("DRILL-SIM", msg, "THREAT");
  },

  openReportModal() {
    document.getElementById("printableReportContent").innerHTML = IREngine.buildPrintableReportHTML(this.state);
    document.getElementById("reportModal").classList.remove("hidden");
    this.recordLog(this.state.leadName, "Generated Official Post-Incident Audit Report.", "REPORT");
  },

  closeReportModal() {
    document.getElementById("reportModal").classList.add("hidden");
  },

  resetWorkspace() {
    localStorage.removeItem(IREngine.STORAGE_KEY);
    location.reload();
  },

  renderMetrics() {
    const vector = BreachData.vectors[this.state.breachType];
    const steps = IREngine.getActiveSteps(this.state);
    const done = steps.filter(s => this.state.completedSteps[s.id]).length;
    const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;

    document.getElementById("progressDisplay").textContent = `${pct}%`;
    document.getElementById("scoreDisplay").textContent = `${this.state.forensicScore}/100`;
    document.getElementById("progressText").textContent = `${done} of ${steps.length} controls verified`;
    document.getElementById("progressBar").style.width = `${pct}%`;
    document.getElementById("complianceNote").textContent = vector.compliance;

    const sevBadge = document.getElementById("severityBadge");
    if (this.state.piiExposed || this.state.prodDown) {
      sevBadge.textContent = "CRITICAL";
      sevBadge.className = "text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/40";
    } else {
      sevBadge.textContent = "HIGH";
      sevBadge.className = "text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/40";
    }
  },

  renderPlaybook() {
    const listEl = document.getElementById("playbookList");
    const steps = IREngine.getActiveSteps(this.state).filter(
      s => this.state.activeFilter === "ALL" || s.phase === this.state.activeFilter
    );

    listEl.innerHTML = steps.map(step => {
      const isDone = !!this.state.completedSteps[step.id];
      const phaseStyle = step.phase === "Contain"
        ? "bg-red-500/15 text-red-400 border-red-500/30"
        : step.phase === "Forensics"
        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
        : "bg-cyan-500/15 text-cyan-400 border-cyan-500/30";

      return `
        <article onclick="App.toggleStep('${step.id}', '${step.title.replace(/'/g, "\\'")}')"
          class="cursor-pointer rounded-xl border p-4 transition-all ${
            isDone
              ? "bg-emerald-950/15 border-emerald-500/40"
              : "bg-[#0b111e] border-slate-800 hover:border-slate-700"
          }">
          <div class="flex items-start gap-3">
            <div class="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border text-xs ${
              isDone ? "bg-emerald-500 border-emerald-500 text-slate-950 font-bold" : "border-slate-600"
            }">
              ${isDone ? "✓" : ""}
            </div>
            <div class="flex-1 space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${phaseStyle}">
                  ${step.phase} • ${step.window}
                </span>
                <span class="text-[10px] font-mono ${isDone ? "text-emerald-400" : "text-slate-500"}">
                  ${isDone ? "VERIFIED" : "ACTION REQUIRED"}
                </span>
              </div>
              <h3 class="text-sm font-semibold ${isDone ? "line-through text-slate-400" : "text-white"}">
                ${step.title}
              </h3>
              <p class="text-xs text-slate-400 leading-relaxed">${step.desc}</p>
              <div class="text-[11px] text-amber-200/90 bg-amber-950/25 border border-amber-500/20 rounded-md px-2.5 py-1.5">
                <strong>Forensic Guard:</strong> ${step.forensicTip}
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");
  },

  renderTimeline() {
    const timelineEl = document.getElementById("auditTimeline");
    document.getElementById("logCounter").textContent = `${this.state.logs.length} events`;

    timelineEl.innerHTML = this.state.logs.map(entry => `
      <div class="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/90 space-y-1">
        <div class="flex items-center justify-between text-[10px]">
          <span class="font-mono text-cyan-400">${entry.time} • ${entry.actor}</span>
          <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
            ${entry.tag}${entry.hashShort ? ` • #${entry.hashShort}` : ""}
          </span>
        </div>
        <p class="text-slate-200 leading-snug">${entry.message}</p>
      </div>
    `).join("");
  },

  renderEscalationDraft() {
    document.getElementById("escalationBox").value = IREngine.generateEscalationText(this.state);
  },

  renderAll() {
    this.renderMetrics();
    this.renderPlaybook();
    this.renderTimeline();
    this.renderEscalationDraft();
  }
};

window.addEventListener("DOMContentLoaded", () => App.init());