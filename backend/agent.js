const fs = require("fs");
const path = require("path");
const http = require("http");

const LOG_FILE = path.join(__dirname, "data", "server-access.log");
const API_HOST = "localhost";
const API_PORT = 3000;

const THREAT_RULES = [
  { pattern: /(failed password|authentication failure|invalid user)/i, severity: "HIGH", label: "Brute-Force Authentication Attempt" },
  { pattern: /(union\s+select|or\s+1=1|drop\s+table|\.\.\/)/i, severity: "CRITICAL", label: "SQL Injection / Path Traversal Probe" },
  { pattern: /(185\.220\.|exfiltrat|dump_all|unauthorized_export)/i, severity: "CRITICAL", label: "Suspicious Data Exfiltration Activity" },
  { pattern: /(ransom|encrypt|\.locked|vssadmin\s+delete)/i, severity: "CRITICAL", label: "Ransomware Execution Indicator" }
];

function ensureLogFile() {
  const dir = path.dirname(LOG_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, "[INFO] BreachPulse Log Sensor initialized.\n", "utf8");
  }
}

function sendAlertToBackend(severity, message) {
  const payload = JSON.stringify({
    source: "Log-Watcher-Agent",
    severity,
    message
  });

  const req = http.request(
    {
      hostname: API_HOST,
      port: API_PORT,
      path: "/api/alerts/ingest",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload)
      }
    },
    res => {
      let data = "";
      res.on("data", chunk => (data += chunk));
      res.on("end", () => {
        console.log(`[AGENT -> API ${res.statusCode}] ${message}`);
      });
    }
  );

  req.on("error", err => {
    console.error(`[AGENT ERROR] Could not reach BreachPulse server: ${err.message}`);
  });

  req.write(payload);
  req.end();
}

function inspectLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  for (const rule of THREAT_RULES) {
    if (rule.pattern.test(trimmed)) {
      sendAlertToBackend(rule.severity, `${rule.label}: ${trimmed.slice(0, 180)}`);
      return;
    }
  }
}

function startWatcher() {
  ensureLogFile();
  let lastSize = fs.statSync(LOG_FILE).size;

  console.log(`BreachPulse Log-Watcher Agent monitoring: ${LOG_FILE}`);
  console.log("Append any suspicious line to server-access.log to trigger a live alert.");

  setInterval(() => {
    try {
      const stats = fs.statSync(LOG_FILE);
      if (stats.size < lastSize) {
        lastSize = 0;
      }
      if (stats.size > lastSize) {
        const stream = fs.createReadStream(LOG_FILE, { start: lastSize, end: stats.size - 1, encoding: "utf8" });
        let buffer = "";
        stream.on("data", chunk => (buffer += chunk));
        stream.on("end", () => {
          buffer.split(/\r?\n/).forEach(inspectLine);
        });
        lastSize = stats.size;
      }
    } catch (err) {
      console.error(`[WATCHER ERROR] ${err.message}`);
    }
  }, 1500);
}

startWatcher();