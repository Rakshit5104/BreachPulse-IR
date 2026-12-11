const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "data");
const LEDGER_FILE = path.join(DATA_DIR, "ledger.json");

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LEDGER_FILE)) {
    const genesisEntry = {
      index: 0,
      timestamp: new Date().toISOString(),
      actor: "SYSTEM",
      tag: "GENESIS",
      message: "BreachPulse IR cryptographic audit ledger initialized.",
      prevHash: "0".repeat(64),
      hash: ""
    };
    genesisEntry.hash = computeHash(genesisEntry);
    const initialStore = {
      createdAt: new Date().toISOString(),
      entries: [genesisEntry]
    };
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(initialStore, null, 2), "utf8");
  }
}

function computeHash(entry) {
  const payload = `${entry.index}|${entry.timestamp}|${entry.actor}|${entry.tag}|${entry.message}|${entry.prevHash}`;
  return crypto.createHash("sha256").update(payload).digest("hex");
}

function readLedger() {
  ensureStorage();
  const raw = fs.readFileSync(LEDGER_FILE, "utf8");
  return JSON.parse(raw);
}

function appendEntry({ actor, tag, message }) {
  const store = readLedger();
  const last = store.entries[store.entries.length - 1];
  const nextEntry = {
    index: last.index + 1,
    timestamp: new Date().toISOString(),
    actor: String(actor || "IR-Analyst").slice(0, 80),
    tag: String(tag || "EVENT").slice(0, 32),
    message: String(message || "").slice(0, 500),
    prevHash: last.hash,
    hash: ""
  };
  nextEntry.hash = computeHash(nextEntry);
  store.entries.push(nextEntry);
  fs.writeFileSync(LEDGER_FILE, JSON.stringify(store, null, 2), "utf8");
  return nextEntry;
}

function verifyChain() {
  const store = readLedger();
  const entries = store.entries;
  for (let i = 0; i < entries.length; i++) {
    const current = entries[i];
    const recalculated = computeHash(current);
    if (current.hash !== recalculated) {
      return { valid: false, brokenAtIndex: current.index, reason: "Entry hash mismatch" };
    }
    if (i > 0 && current.prevHash !== entries[i - 1].hash) {
      return { valid: false, brokenAtIndex: current.index, reason: "Chain link broken" };
    }
  }
  return { valid: true, totalEntries: entries.length, headHash: entries[entries.length - 1].hash };
}

module.exports = {
  readLedger,
  appendEntry,
  verifyChain
};