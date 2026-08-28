const axios = require("axios");

const BASE_URL = "https://api.mail.tm";

// Helper: Get available domains
async function getDomains() {
  const res = await axios.get(`${BASE_URL}/domains`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "application/json"
    },
    timeout: 8000
  });

  const member = res.data?.["hydra:member"] || res.data || [];
  const activeDomains = member.filter(d => d.isActive !== false).map(d => d.domain);
  if (!activeDomains.length && member.length > 0) {
    activeDomains.push(member[0].domain);
  }
  return activeDomains.length > 0 ? activeDomains : ["emalupe.com"];
}

// Helper: Create Account
async function createAccount(address, password) {
  const res = await axios.post(`${BASE_URL}/accounts`, {
    address,
    password
  }, {
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    },
    timeout: 8000
  });
  return res.data;
}

// Helper: Get Token
async function getToken(address, password) {
  const res = await axios.post(`${BASE_URL}/token`, {
    address,
    password
  }, {
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    },
    timeout: 8000
  });
  return res.data?.token;
}

// Helper: Resolve Token from token / email+pass
async function resolveAuthToken(req) {
  let token = req.query.token || req.body?.token || req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token) return token;

  const email = req.query.email || req.body?.email || req.query.address || req.body?.address;
  const password = req.query.password || req.body?.password;

  if (email && password) {
    return await getToken(email, password);
  }
  return null;
}

// Helper: Random string
function randomStr(len = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let str = "";
  for (let i = 0; i < len; i++) {
    str += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return str;
}

module.exports = [
  // 1. Create Random Email
  {
    name: "Create Email",
    desc: "Generate random disposable temporary email account & auth token (Mail.tm)",
    category: "TempMail",
    parameters: {
      apikey: { type: "string", example: "ptz" }
    },
    path: "/create-email",
    async run(req, res) {
      const apikey = req.query.apikey || req.body?.apikey;
      if (!apikey || !global.apikey?.includes(apikey)) {
        return res.json({ status: false, creator: "PutzOfficial", error: "Apikey invalid" });
      }

      try {
        const domains = await getDomains();
        const selectedDomain = domains[Math.floor(Math.random() * domains.length)];
        const username = randomStr(10);
        const address = `${username}@${selectedDomain}`;
        const password = `pwd_${randomStr(8)}!`;

        const acc = await createAccount(address, password);
        const token = await getToken(address, password);

        return res.json({
          status: true,
          creator: "PutzOfficial",
          message: "Akun email sementara berhasil dibuat",
          result: {
            id: acc.id || acc["@id"],
            email: address,
            password: password,
            domain: selectedDomain,
            token: token,
            quota: acc.quota || 40000000,
            createdAt: acc.createdAt || new Date().toISOString()
          }
        });
      } catch (err) {
        const errMsg = err.response?.data?.message || err.response?.data?.["hydra:description"] || err.message;
        return res.json({
          status: false,
          creator: "PutzOfficial",
          error: errMsg || "Gagal membuat email sementara"
        });
      }
    }
  },

  // 2. Create Custom Email
  {
    name: "Custom Email",
    desc: "Create custom temporary email address with specific username (domain auto from Mail.tm)",
    category: "TempMail",
    parameters: {
      apikey: { type: "string", example: "ptz" },
      username: { type: "string", example: "putzuser" }
    },
    path: "/custom-email",
    async run(req, res) {
      const apikey = req.query.apikey || req.body?.apikey;
      const rawUser = req.query.username || req.body?.username || req.query.name || req.body?.name;

      if (!apikey || !global.apikey?.includes(apikey)) {
        return res.json({ status: false, creator: "PutzOfficial", error: "Apikey invalid" });
      }

      if (!rawUser) {
        return res.json({ status: false, creator: "PutzOfficial", error: "Parameter 'username' wajib diisi" });
      }

      try {
        const availableDomains = await getDomains();
        const selectedDomain = availableDomains[0] || "emalupe.com";
        const autoPass = req.query.password || req.body?.password || `pwd_${randomStr(8)}!`;

        // Clean username: lowercase, alphanumeric and periods
        const cleanUser = rawUser.toLowerCase().replace(/[^a-z0-9._-]/g, '');
        if (!cleanUser) {
          return res.json({ status: false, creator: "PutzOfficial", error: "Username tidak valid" });
        }
        const address = `${cleanUser}@${selectedDomain}`;

        const acc = await createAccount(address, autoPass);
        const token = await getToken(address, autoPass);

        return res.json({
          status: true,
          creator: "PutzOfficial",
          message: "Custom email sementara berhasil dibuat",
          result: {
            id: acc.id || acc["@id"],
            email: address,
            password: autoPass,
            domain: selectedDomain,
            token: token,
            quota: acc.quota || 40000000,
            createdAt: acc.createdAt || new Date().toISOString()
          }
        });
      } catch (err) {
        const errMsg = err.response?.data?.message || err.response?.data?.["hydra:description"] || err.message;
        return res.json({
          status: false,
          creator: "PutzOfficial",
          error: errMsg || "Gagal membuat custom email. Username mungkin sudah digunakan."
        });
      }
    }
  },

  // 3. Inbox List
  {
    name: "Inbox",
    desc: "Fetch incoming emails inbox list using auth token or email & password (Mail.tm)",
    category: "TempMail",
    parameters: {
      apikey: { type: "string", example: "ptz" },
      token: { type: "string", example: "eyJhbGciOiJIUzUxMiJ9..." },
      email: { type: "string", example: "user@emalupe.com" },
      password: { type: "string", example: "password123" }
    },
    path: "/inbox",
    async run(req, res) {
      const apikey = req.query.apikey || req.body?.apikey;
      if (!apikey || !global.apikey?.includes(apikey)) {
        return res.json({ status: false, creator: "PutzOfficial", error: "Apikey invalid" });
      }

      try {
        const token = await resolveAuthToken(req);
        if (!token) {
          return res.json({
            status: false,
            creator: "PutzOfficial",
            error: "Parameter 'token' atau pasangan 'email' & 'password' wajib diisi untuk membaca inbox"
          });
        }

        const response = await axios.get(`${BASE_URL}/messages`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
          },
          timeout: 8000
        });

        const messages = response.data?.["hydra:member"] || response.data || [];
        const formatted = messages.map(msg => ({
          id: msg.id || msg["@id"],
          from: msg.from || {},
          to: msg.to || [],
          subject: msg.subject || "(No Subject)",
          intro: msg.intro || "",
          seen: Boolean(msg.seen),
          isDeleted: Boolean(msg.isDeleted),
          hasAttachments: Boolean(msg.hasAttachments),
          size: msg.size || 0,
          createdAt: msg.createdAt || null
        }));

        return res.json({
          status: true,
          creator: "PutzOfficial",
          total: formatted.length,
          result: formatted
        });
      } catch (err) {
        const errMsg = err.response?.data?.message || err.response?.data?.["hydra:description"] || err.message;
        return res.json({
          status: false,
          creator: "PutzOfficial",
          error: errMsg || "Gagal mengambil daftar inbox"
        });
      }
    }
  },

  // 4. Message Detail (/massage and alias /message)
  {
    name: "Message Detail",
    desc: "Read full email content, text & HTML body by message ID (Mail.tm)",
    category: "TempMail",
    parameters: {
      apikey: { type: "string", example: "ptz" },
      id: { type: "string", example: "6a91599451d4c862ec0a4f4d" },
      token: { type: "string", example: "eyJhbGciOiJIUzUxMiJ9..." },
      email: { type: "string", example: "user@emalupe.com" },
      password: { type: "string", example: "password123" }
    },
    path: "/massage",
    async run(req, res) {
      const apikey = req.query.apikey || req.body?.apikey;
      const messageId = req.query.id || req.body?.id;

      if (!apikey || !global.apikey?.includes(apikey)) {
        return res.json({ status: false, creator: "PutzOfficial", error: "Apikey invalid" });
      }

      if (!messageId) {
        return res.json({
          status: false,
          creator: "PutzOfficial",
          error: "Parameter 'id' (Message ID) wajib diisi"
        });
      }

      try {
        const token = await resolveAuthToken(req);
        if (!token) {
          return res.json({
            status: false,
            creator: "PutzOfficial",
            error: "Parameter 'token' atau pasangan 'email' & 'password' wajib diisi untuk membuka pesan"
          });
        }

        const cleanId = messageId.replace(/^\/messages\//, '');
        const response = await axios.get(`${BASE_URL}/messages/${cleanId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
          },
          timeout: 8000
        });

        const d = response.data;
        return res.json({
          status: true,
          creator: "PutzOfficial",
          result: {
            id: d.id || d["@id"],
            msgid: d.msgid,
            from: d.from,
            to: d.to,
            subject: d.subject || "(No Subject)",
            intro: d.intro,
            seen: d.seen,
            isDeleted: d.isDeleted,
            hasAttachments: d.hasAttachments,
            size: d.size,
            attachments: d.attachments || [],
            text: d.text || "",
            html: Array.isArray(d.html) ? d.html.join("") : (d.html || ""),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt
          }
        });
      } catch (err) {
        const errMsg = err.response?.data?.message || err.response?.data?.["hydra:description"] || err.message;
        return res.json({
          status: false,
          creator: "PutzOfficial",
          error: errMsg || "Gagal mengambil isi pesan"
        });
      }
    }
  }
];
