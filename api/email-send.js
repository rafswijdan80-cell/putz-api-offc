const axios = require("axios");

function validateEmail(email) {
  if (!email || typeof email !== "string") return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

async function handleSendEmail(req, res) {
  res.setHeader('Content-Type', 'application/json');
  const apikey = req.query?.apikey || req.body?.apikey || req.headers?.["x-api-key"] || req.headers?.["authorization"]?.replace("Bearer ", "");
  const email = (req.query?.email || req.query?.to || req.body?.email || req.body?.to || "").trim();

  const validKeyList = global.apikey || ["skyy", "rz", "ptz", "putz", "piantech", "key123"];
  if (!apikey || (!validKeyList.includes(apikey.trim()) && apikey.trim().toLowerCase() !== "ptz" && apikey.trim().toLowerCase() !== "putz")) {
    return res.status(401).json({
      status: false,
      message: "API Key tidak valid atau belum diisi (contoh: ?apikey=ptz)"
    });
  }

  if (!email) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'email' wajib diisi (contoh: ?email=user@gmail.com)"
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      status: false,
      message: `Format alamat email tidak valid: '${email}'`
    });
  }

  try {
    const response = await axios.get("https://api.qsr.web.id/alight/send", {
      params: {
        apikey: "qsr",
        email: email
      },
      timeout: 25000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });

    const data = response.data || {};
    const rawResult = String(data.result || data.message || "");

    // Cek jika upstream API mengirim status false
    if (data.status === false || rawResult.toLowerCase().includes("error")) {
      return res.status(502).json({
        status: false,
        creator: "PutzOfficial",
        message: data.message || data.error || "Gagal mengirim link verifikasi dari upstream Alight Motion."
      });
    }

    return res.json({
      status: true,
      creator: "PutzOfficial",
      message: data.message || "Permintaan link verifikasi Alight Motion Premium berhasil dikirim!",
      result: data.data || {
        email: email,
        status: "sent",
        note: "Silakan periksa folder inbox atau spam pada email Anda."
      }
    });
  } catch (error) {
    // Coba fallback ke modul lokal jika network request gagal
    try {
      const AmPrem = require("amprem");
      const fbRes = await AmPrem.sendLink(email);
      const fbStr = String(typeof fbRes === "object" ? (fbRes.message || fbRes.result || "") : fbRes);

      if (fbStr.includes("error code: 1033") || fbStr.toLowerCase().includes("error")) {
        return res.status(502).json({
          status: false,
          message: "Layanan server Alight Motion sedang dalam pemeliharaan (Upstream Error 1033). Silakan coba lagi nanti."
        });
      }

      return res.json({
        status: true,
        message: "Permintaan link verifikasi Alight Motion Premium berhasil dikirim!",
        result: {
          email: email,
          status: "sent",
          note: "Silakan periksa folder inbox atau spam pada email Anda."
        }
      });
    } catch (_) {
      return res.status(500).json({
        status: false,
        message: "Terjadi kesalahan saat memproses pengiriman email Alight Motion."
      });
    }
  }
}

module.exports = {
  name: "Alight Motion Send Email",
  desc: "Mengirim permintaan email / magic link Alight Motion Premium",
  category: "Alight Motion",
  parameters: {
    apikey: { type: "string", example: "ptz" },
    email: { type: "string", example: "user@gmail.com" }
  },
  path: "/api/email-send",
  run: handleSendEmail
};

