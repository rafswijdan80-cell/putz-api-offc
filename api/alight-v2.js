const axios = require("axios");

function validateEmail(email) {
  if (!email || typeof email !== "string") return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

async function sendLinkAlightV2(email) {
  // Primary: Direct JSON endpoint to Alight Motion Premium server
  try {
    const res = await axios.post("https://alight-motion-premium.site.je/index.php?action=send_eceran", 
      { email: email },
      {
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Origin": "https://alight-motion-premium.site.je",
          "Referer": "https://alight-motion-premium.site.je/"
        },
        timeout: 20000
      }
    );

    if (res.data) {
      if (res.data.success === true || res.data.status === true) {
        return {
          status: true,
          provider: "AlightMotionPremium-v2",
          message: res.data.message || "Tautan verifikasi telah dikirim ke email",
          email: email,
          detail: res.data
        };
      } else {
        const errMsg = res.data.error?.error?.message || res.data.error?.message || res.data.message || res.data.error || "Gagal mengirim tautan";
        return {
          status: false,
          provider: "AlightMotionPremium-v2",
          message: typeof errMsg === "object" ? JSON.stringify(errMsg) : String(errMsg)
        };
      }
    }
  } catch (err) {
    // continue to fallback
  }

  // Fallback: amprem package
  try {
    const AmPrem = require("amprem");
    const fbRes = await AmPrem.sendLink(email);
    if (typeof fbRes === "object" && fbRes !== null) {
      return {
        status: fbRes.status !== false,
        provider: "AlightMotionPremium-v2",
        message: fbRes.message || "Tautan verifikasi telah dikirim ke email",
        email: email,
        detail: fbRes
      };
    } else if (typeof fbRes === "string") {
      return {
        status: !fbRes.toLowerCase().includes("error") && !fbRes.toLowerCase().includes("gagal"),
        provider: "AlightMotionPremium-v2",
        message: fbRes,
        email: email
      };
    }
  } catch (e) {}

  throw new Error("Layanan Alight Motion v2 sementara tidak merespons, silakan coba beberapa saat lagi.");
}

async function verifyLinkAlightV2(email, link) {
  // Primary: Direct JSON endpoint
  try {
    const res = await axios.post("https://alight-motion-premium.site.je/index.php?action=verify_eceran", 
      { email: email, link: link },
      {
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Origin": "https://alight-motion-premium.site.je",
          "Referer": "https://alight-motion-premium.site.je/"
        },
        timeout: 20000
      }
    );

    if (res.data) {
      if (res.data.success === true || res.data.status === true) {
        return {
          status: true,
          provider: "AlightMotionPremium-v2",
          message: res.data.message || "Lisensi Alight Motion Premium berhasil diaktifkan",
          premium: true,
          email: email,
          detail: res.data
        };
      } else {
        const errMsg = res.data.error?.message || res.data.message || res.data.error || "Gagal verifikasi tautan";
        return {
          status: false,
          provider: "AlightMotionPremium-v2",
          message: typeof errMsg === "object" ? JSON.stringify(errMsg) : String(errMsg)
        };
      }
    }
  } catch (err) {
    // continue to fallback
  }

  // Fallback: amprem package
  try {
    const AmPrem = require("amprem");
    const fbRes = await AmPrem.verifyLink(email, link);
    if (typeof fbRes === "object" && fbRes !== null) {
      return {
        status: fbRes.status !== false,
        provider: "AlightMotionPremium-v2",
        message: fbRes.message || "Lisensi berhasil diaktifkan",
        premium: true,
        email: email,
        detail: fbRes
      };
    } else if (typeof fbRes === "string") {
      return {
        status: !fbRes.toLowerCase().includes("error") && !fbRes.toLowerCase().includes("gagal"),
        provider: "AlightMotionPremium-v2",
        message: fbRes,
        email: email
      };
    }
  } catch (e) {}

  throw new Error("Layanan verifikasi Alight Motion v2 sementara tidak merespons, silakan periksa magic link Anda.");
}

module.exports = [
  {
    name: "Alight Motion v2 - Send Link",
    desc: "Mengirim tautan verifikasi Alight Motion Premium ke email target (Provider v2: site.je)",
    category: "Alight Motion",
    parameters: {
      apikey: { type: "string", example: "ptz", required: true },
      email: { type: "string", example: "user@gmail.com", required: true }
    },
    path: "/v2/send",
    method: "ALL",
    async run(req, res) {
      const apikey = req.query?.apikey || req.body?.apikey || req.headers?.["x-api-key"] || req.headers?.["authorization"]?.replace("Bearer ", "");
      const email = (req.query?.email || req.query?.to || req.body?.email || req.body?.to || "").trim();

      const validKeyList = global.apikey || ["skyy", "rz", "ptz", "putz", "piantech", "key123"];
      if (!apikey || (!validKeyList.includes(apikey.trim()) && apikey.trim().toLowerCase() !== "ptz" && apikey.trim().toLowerCase() !== "putz")) {
        return res.status(401).json({
          status: false,
          creator: "PutzOfficial",
          message: "API Key tidak valid atau belum diisi (contoh: ?apikey=ptz)"
        });
      }

      if (!email) {
        return res.status(400).json({
          status: false,
          creator: "PutzOfficial",
          message: "Parameter 'email' wajib diisi (contoh: ?email=user@gmail.com)"
        });
      }

      if (!validateEmail(email)) {
        return res.status(400).json({
          status: false,
          creator: "PutzOfficial",
          message: `Format alamat email tidak valid: '${email}'`
        });
      }

      try {
        const result = await sendLinkAlightV2(email);
        return res.status(result.status ? 200 : 400).json({
          status: result.status,
          creator: "PutzOfficial",
          ...result
        });
      } catch (err) {
        return res.status(500).json({
          status: false,
          creator: "PutzOfficial",
          provider: "AlightMotionPremium-v2",
          message: err.message
        });
      }
    }
  },
  {
    name: "Alight Motion v2 - Verify Link",
    desc: "Memverifikasi magic link untuk mengaktifkan lisensi Alight Motion Premium (Provider v2: site.je)",
    category: "Alight Motion",
    parameters: {
      apikey: { type: "string", example: "ptz", required: true },
      email: { type: "string", example: "user@gmail.com", required: true },
      link: { type: "string", example: "https://alightcreative.com/verify?token=xxx", required: true }
    },
    path: "/v2/verify",
    method: "ALL",
    async run(req, res) {
      const apikey = req.query?.apikey || req.body?.apikey || req.headers?.["x-api-key"] || req.headers?.["authorization"]?.replace("Bearer ", "");
      const email = (req.query?.email || req.query?.to || req.body?.email || req.body?.to || "").trim();
      const link = (req.query?.link || req.query?.url || req.body?.link || req.body?.url || "").trim();

      const validKeyList = global.apikey || ["skyy", "rz", "ptz", "putz", "piantech", "key123"];
      if (!apikey || (!validKeyList.includes(apikey.trim()) && apikey.trim().toLowerCase() !== "ptz" && apikey.trim().toLowerCase() !== "putz")) {
        return res.status(401).json({
          status: false,
          creator: "PutzOfficial",
          message: "API Key tidak valid atau belum diisi (contoh: ?apikey=ptz)"
        });
      }

      if (!email) {
        return res.status(400).json({
          status: false,
          creator: "PutzOfficial",
          message: "Parameter 'email' wajib diisi (contoh: ?email=user@gmail.com)"
        });
      }

      if (!validateEmail(email)) {
        return res.status(400).json({
          status: false,
          creator: "PutzOfficial",
          message: `Format email tidak valid: '${email}'`
        });
      }

      if (!link) {
        return res.status(400).json({
          status: false,
          creator: "PutzOfficial",
          message: "Parameter 'link' wajib diisi (URL magic link dari email)"
        });
      }

      try {
        const result = await verifyLinkAlightV2(email, link);
        return res.status(result.status ? 200 : 400).json({
          status: result.status,
          creator: "PutzOfficial",
          ...result
        });
      } catch (err) {
        return res.status(500).json({
          status: false,
          creator: "PutzOfficial",
          provider: "AlightMotionPremium-v2",
          message: err.message
        });
      }
    }
  }
];
