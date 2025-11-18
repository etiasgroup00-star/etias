// server.js
const express = require("express");
const path = require("path");
const { default: makeWASocket,
        useMultiFileAuthState,
        fetchLatestBaileysVersion,
        DisconnectReason } = require("@whiskeysockets/baileys");
const P = require("pino");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let sock = null;
let currentCode = null;

async function startSocket() {
  const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, "auth_info"));
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger: P({ level: "silent" }),
    browser: ["ETIAS‑BOT", "Chrome", "1.0.0"],
    printQRInTerminal: false
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async update => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      console.log("✅ WhatsApp connected!");}

    if (connection === "close") {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log("🔁 Connection closed. Reconnecting?", shouldReconnect);
      if (shouldReconnect) {
        await startSocket();
      } else {
        console.log("❌ Logged out permanently.");
      }
    }
  });
}

// Initialize the socket connection
startSocket().catch(err => console.error("Socket init failed:", err));

// API Endpoint to generate pair code
app.get("/pair", async (req, res) => {
  try {
    const phoneNumber = (req.query.phone || "").replace(/\D/g, "");
    if (!phoneNumber) {
      return res.status(400).json({ error: "Phone number required" });
    }
    if (!sock) {
      return res.status(500).json({ error: "Socket not ready" });
    }

    const code = await sock.requestPairingCode(phoneNumber);
    currentCode = code;
    console.log("🔗 Pairing Code:", code);
    return res.json({ code });
  } catch (err) {
    console.error("Error requesting pairing code:", err);
    return res.status(500).json({ error: err.toString() });
  }
});

// API Endpoint to submit code (frontend can call this if needed)
app.post("/submit", (req, res) => {
  const { code } = req.body;
  if (!code) {return res.status(400).send("Code is required");
  }
  if (code === currentCode) {
    return res.send("✅ Code accepted. Your device should now be paired.");
  } else {
    return res.send("❌ Invalid code.");
  }
});

// Start the server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🌐 Server running at http://localhost:${PORT}`);
});
