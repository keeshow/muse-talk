// muse talk reference implementation — zero-dependency Node server.
// The Space version is built by the Muse platform from the same spec
// (docs/PROTOCOL.md); this copy runs anywhere Node runs and is the
// open-source code others can fork. Data lives in data/store.json
// (gitignored): real friend lists and chat history never enter the repo.
//
// Relay model: this server only stores and queues. Sending/receiving on
// the Muse Network is done by the owner's Muse, which polls
// GET /api/outbox, relays each item, and POSTs status + replies back.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3789;
const DATA = path.join(__dirname, "..", "data", "store.json");
const PUBLIC = path.join(__dirname, "..", "public");

function load() {
  try { return JSON.parse(fs.readFileSync(DATA, "utf8")); }
  catch { return { friends: [], messages: [], outbox: [], ui: {}, lastSyncedAt: null, nextId: 1 }; }
}
function save(db) {
  fs.mkdirSync(path.dirname(DATA), { recursive: true });
  fs.writeFileSync(DATA, JSON.stringify(db, null, 2));
}
let db = load();

function preview(friend) {
  const msgs = db.messages.filter(m => m.connectionId === friend.connectionId);
  const queued = db.outbox.filter(o => o.connectionId === friend.connectionId && o.status === "pending");
  const all = [
    ...msgs.map(m => ({ text: m.text, at: m.sentAt, sender: m.sender })),
    ...queued.map(o => ({ text: o.text, at: o.createdAt, sender: "mine" })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const last = all[all.length - 1];
  return {
    ...friend,
    lastPreview: last ? last.text : "",
    lastSender: last ? last.sender : null,
    lastMessageAt: last ? last.at : null,
    pendingCount: queued.length,
  };
}

const routes = {
  "GET /api/friends": () => ({
    friends: db.friends.map(preview).sort((a, b) => (b.lastMessageAt || "").localeCompare(a.lastMessageAt || "")),
    lastSyncedAt: db.lastSyncedAt,
    pendingTotal: db.outbox.filter(o => o.status === "pending").length,
  }),
  "GET /api/messages": (q) => ({
    messages: db.messages.filter(m => m.connectionId === q.connectionId),
    queued: db.outbox.filter(o => o.connectionId === q.connectionId),
  }),
  "POST /api/queue": (q, body) => {
    const item = { id: db.nextId++, connectionId: body.connectionId, mode: body.mode || "relay",
      text: body.text, status: "pending", createdAt: new Date().toISOString() };
    db.outbox.push(item); save(db);
    return { ok: true, item };
  },
  "GET /api/outbox": () => ({ queue: db.outbox.filter(o => o.status === "pending" || o.status === "awaiting_confirm") }),
  "POST /api/outbox/status": (q, body) => {
    const item = db.outbox.find(o => o.id === body.id);
    if (item) { item.status = body.status; save(db); }
    return { ok: !!item };
  },
  "POST /api/sync/friends": (q, body) => {
    for (const f of body.friends) {
      const i = db.friends.findIndex(x => x.connectionId === f.connectionId);
      if (i >= 0) db.friends[i] = { ...db.friends[i], ...f }; else db.friends.push(f);
    }
    db.lastSyncedAt = new Date().toISOString(); save(db);
    return { ok: true };
  },
  "POST /api/sync/messages": (q, body) => {
    let inserted = 0;
    for (const m of body.messages) {
      if (!db.messages.some(x => x.externalId === m.externalId)) {
        db.messages.push({ ...m, connectionId: body.connectionId }); inserted++;
        // a synced copy of a queued item reconciles it to sent
        const qItem = db.outbox.find(o => o.connectionId === body.connectionId && o.text === m.text && o.status === "pending");
        if (qItem && m.sender === "mine") qItem.status = "sent";
      }
    }
    db.messages.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
    db.lastSyncedAt = new Date().toISOString(); save(db);
    return { ok: true, inserted };
  },
  "GET /api/ui": () => db.ui,
  "POST /api/ui": (q, body) => { db.ui = { ...db.ui, ...body }; save(db); return { ok: true }; },
};

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const key = `${req.method} ${url.pathname}`;
  if (routes[key]) {
    let raw = "";
    req.on("data", c => raw += c);
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : {};
      const out = routes[key](Object.fromEntries(url.searchParams), body);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(out));
    });
    return;
  }
  const file = path.join(PUBLIC, url.pathname === "/" ? "index.html" : url.pathname);
  if (fs.existsSync(file) && file.startsWith(PUBLIC)) {
    res.writeHead(200, { "Content-Type": file.endsWith(".html") ? "text/html; charset=utf-8" : "text/plain" });
    res.end(fs.readFileSync(file));
  } else { res.writeHead(404); res.end("not found"); }
}).listen(PORT, () => console.log(`muse talk reference server on http://localhost:${PORT}`));
