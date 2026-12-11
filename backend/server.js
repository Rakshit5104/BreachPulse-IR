const http = require("http");
const fs = require("fs");
const path = require("path");
const ledger = require("./ledger");

const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

function sendJSON(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key"
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk.toString("utf8");
      if (body.length > 100000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
  });
}

function serveStaticFile(req, res, pathname) {
  const cleanPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(ROOT_DIR, cleanPath));

  if (!filePath.startsWith(ROOT_DIR)) {
    return sendJSON(res, 403, { error: "Forbidden path" });
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-API-Key"
    });
    return res.end();
  }

  if (pathname === "/api/health" && req.method === "GET") {
    return sendJSON(res, 200, {
      status: "ok",
      service: "BreachPulse IR Backend",
      chain: ledger.verifyChain()
    });
  }

  if (pathname === "/api/ledger" && req.method === "GET") {
    const data = ledger.readLedger();
    return sendJSON(res, 200, {
      entries: data.entries,
      verification: ledger.verifyChain()
    });
  }

  if (pathname === "/api/ledger/verify" && req.method === "GET") {
    return sendJSON(res, 200, ledger.verifyChain());
  }

  if (pathname === "/api/alerts/ingest" && req.method === "POST") {
    try {
      const body = await parseBody(req);
      if (!body.message || !String(body.message).trim()) {
        return sendJSON(res, 400, { error: "Field 'message' is required" });
      }
      const entry = ledger.appendEntry({
        actor: body.source || body.actor || "Webhook-Sensor",
        tag: body.severity || body.tag || "INGEST",
        message: body.message
      });
      return sendJSON(res, 201, { stored: true, entry });
    } catch (err) {
      return sendJSON(res, 400, { error: err.message });
    }
  }

  return serveStaticFile(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`BreachPulse IR server running at http://localhost:${PORT}`);
});