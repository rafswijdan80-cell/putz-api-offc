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
    // Provider: QSR API
    const response = await axios.get("https://api.qsr.web.id/alight/send", {
      params: {
        apikey: "qsr",
        email: email
      },
      timeout: 20000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });

    const data = response.data || {};
    const rawResult = String(data.result || data.message || "");

    if (data.status === false || rawResult.toLowerCase().includes("error") || rawResult.toLowerCase().includes("gagal")) {
      return res.status(400).json({
        status: false,
        creator: "PutzOfficial",
        provider: "QSR",
        message: data.message || data.error || "Gagal mengirim link verifikasi dari provider QSR"
      });
    }

    return res.status(200).json({
      status: true,
      creator: "PutzOfficial",
      provider: "QSR",
      message: data.message || "Tautan verifikasi telah dikirim ke email",
      email: email,
      result: data.data || data
    });
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.response?.data?.error || error.message;
    return res.status(502).json({
      status: false,
      creator: "PutzOfficial",
      provider: "QSR",
      message: `Provider QSR error: ${errorMsg}`
    });
  }
}

module.exports = {
  name: "Alight Motion Send Email (QSR)",
  desc: "Mengirim permintaan email / magic link Alight Motion Premium menggunakan provider QSR",
  category: "Alight Motion",
  parameters: {
    apikey: { type: "string", example: "ptz" },
    email: { type: "string", example: "user@gmail.com" }
  },
  path: "/api/email-send",
  run: handleSendEmail
};

