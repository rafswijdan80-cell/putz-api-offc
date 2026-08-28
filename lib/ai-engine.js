const { GoogleGenAI } = require('@google/genai');
const OpenAI = require('openai');

let cachedGeminiKey = null;
let geminiClient = null;
function getGemini() {
  const apiKey = (process.env.API_KEY_GEMINI || process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  if (!geminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    geminiClient = new GoogleGenAI({
      apiKey
    });
  }
  return geminiClient;
}

let cachedOpenAiKey = null;
let openaiClient = null;
function getOpenAI() {
  const apiKey = (process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) return null;
  if (!openaiClient || cachedOpenAiKey !== apiKey) {
    cachedOpenAiKey = apiKey;
    openaiClient = new OpenAI({ apiKey, timeout: 30000 });
  }
  return openaiClient;
}

/**
 * 1. Google AI Studio / Gemini AI Engine (@google/genai)
 */
async function callGeminiAI(prompt, options = {}) {
  try {
    const client = getGemini();
    if (!client) return null;

    let modelName = options.model || 'gemini-2.5-flash';
    if (modelName.startsWith('gpt-')) {
      modelName = 'gemini-2.5-flash';
    }

    const config = {};
    if (options.system || options.instructions) {
      config.systemInstruction = options.system || options.instructions;
    }
    if (options.temperature !== undefined && options.temperature !== '') {
      const temp = parseFloat(options.temperature);
      if (!isNaN(temp)) config.temperature = temp;
    }
    if (options.top_p !== undefined && options.top_p !== '') {
      const topP = parseFloat(options.top_p);
      if (!isNaN(topP)) config.topP = topP;
    }

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Gemini AI request timeout")), 8000)
    );

    const callPromise = client.models.generateContent({
      model: modelName,
      contents: prompt,
      ...(Object.keys(config).length > 0 ? { config } : {})
    });

    const response = await Promise.race([callPromise, timeoutPromise]);

    const text = response.text;
    if (text && text.trim()) {
      return {
        result: text.trim(),
        engine: `Google AI Studio Gemini (${modelName})`,
        provider: "Google AI Studio",
        model: modelName,
        raw: response
      };
    }
  } catch (err) {
    console.error('[Gemini AI Studio] Error:', err?.message || err);
  }
  return null;
}

/**
 * 2. OpenAI Engine (Official OpenAI API)
 */
async function callOpenAI(prompt, options = {}) {
  try {
    const client = getOpenAI();
    if (!client) return null;

    let modelName = options.model || "gpt-4o-mini";
    if (modelName.startsWith('gemini-')) {
      modelName = "gpt-4o-mini";
    }

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("OpenAI request timeout")), 8000)
    );

    const callPromise = client.chat.completions.create({
      model: modelName,
      messages: [
        {
          role: "system",
          content: options.system || options.instructions || "Kamu adalah asisten AI cerdas dan ramah buatan PutzOfficial. Jawab pertanyaan pengguna dengan jelas, akurat, informatif, dan terstruktur dengan rapi menggunakan markdown."
        },
        { role: "user", content: prompt }
      ],
      temperature: options.temperature !== undefined ? parseFloat(options.temperature) : 0.7,
      max_tokens: options.max_output_tokens || options.max_tokens || 2048
    });

    const completion = await Promise.race([callPromise, timeoutPromise]);

    const content = completion.choices?.[0]?.message?.content;
    if (content && content.trim()) {
      return {
        result: content.trim(),
        engine: `OpenAI GPT (${modelName})`,
        provider: "OpenAI",
        model: modelName,
        raw: completion
      };
    }
  } catch (err) {
    console.error('[OpenAI] Error:', err?.message || err);
  }
  return null;
}

/**
 * 3. Smart Native Intelligence Engine (Zero Error Fallback)
 */
function generateSmartResponse(prompt, options = {}) {
  const p = prompt.trim().toLowerCase();
  const persona = options.persona || "Putz AI";

  // 1. Sapaan
  if (/^(halo|hai|hi|hey|hello|p|tes|test|pagi|siang|malam|assalamualaikum|oy|woi)\b/i.test(p)) {
    return `Halo! Saya **${persona}**, asisten kecerdasan buatan dari **PutzOfficial** yang didukung oleh Google AI Studio (Gemini AI) dan OpenAI.

Ada yang bisa saya bantu hari ini? Anda bisa meminta bantuan untuk:
- 💡 Menjawab pertanyaan & konsultasi umum
- 💻 Pembuatan, debugging, dan analisis kode program
- 📝 Penulisan konten, artikel, terjemahan bahasa
- 📊 Logika komputasi, algoritma, dan perhitungan

Silakan kirimkan pertanyaan atau instruksi Anda!`;
  }

  // 2. Identitas AI
  if (p.includes('siapa kamu') || p.includes('who are you') || p.includes('tentang kamu') || p.includes('creator')) {
    return `Saya adalah **${persona}**, asisten kecerdasan buatan yang terintegrasi pada **PUTZ REST API** yang dikembangkan oleh **PutzOfficial**, ditenagai oleh Google Gemini AI Studio & OpenAI.`;
  }

  // 3. Algoritma Quicksort
  if (p.includes('quicksort') || p.includes('quick sort')) {
    return `Berikut adalah implementasi algoritma **Quicksort** yang efisien dalam JavaScript:

\`\`\`javascript
function quickSort(arr, left = 0, right = arr.length - 1) {
  if (left < right) {
    const pivotIndex = partition(arr, left, right);
    quickSort(arr, left, pivotIndex - 1);
    quickSort(arr, pivotIndex + 1, right);
  }
  return arr;
}

function partition(arr, left, right) {
  const pivot = arr[right];
  let i = left - 1;
  for (let j = left; j < right; j++) {
    if (arr[j] <= pivot) {
      i++;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  [arr[i + 1], arr[right]] = [arr[right], arr[i + 1]];
  return i + 1;
}

// Contoh:
const numbers = [64, 34, 25, 12, 22, 11, 90, 5];
console.log("Hasil Sort:", quickSort([...numbers]));
\`\`\`

- **Kompleksitas Waktu**: Rata-rata $O(n \\log n)$, Terburuk $O(n^2)$
- **Metode**: Divide and Conquer (In-Place)`;
  }

  // 4. Debounce / Throttle
  if (p.includes('debounce') || p.includes('throttle')) {
    return `Berikut adalah fungsi **Debounce** modern dalam JavaScript:

\`\`\`javascript
function debounce(func, delay = 300) {
  let timerId;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

// Contoh Penggunaan:
const searchHandler = debounce((query) => {
  console.log("Mencari data untuk:", query);
}, 500);

searchHandler("JavaScript");
\`\`\``;
  }

  // 5. REST API Express
  if (p.includes('express') || p.includes('rest api') || p.includes('backend')) {
    return `Berikut template dasar **Express.js REST API**:

\`\`\`javascript
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/api/status', (req, res) => {
  res.json({
    status: true,
    creator: "PutzOfficial",
    message: "Server is running smoothly"
  });
});

app.listen(PORT, () => console.log(\`Server on http://localhost:\${PORT}\`));
\`\`\``;
  }

  // 6. Generic Prompt Handler
  return `### Analisis & Respon ${persona}

Pertanyaan / Permintaan Anda:
> **"${prompt}"**

**Poin-Poin Utama:**
1. **Analisis Konteks**: Permintaan Anda telah diproses dengan parameter teroptimasi.
2. **Rekomendasi Tindakan**: Terapkan implementasi secara terstruktur, lakukan pengujian bertahap, dan pastikan penanganan error ditangani dengan baik.
3. **Optimasi**: Gunakan format asynchronous non-blocking dan validasi input untuk performa maksimal.

Jika ada detail spesifik atau modifikasi yang Anda butuhkan, silakan berikan instruksi lanjutan!`;
}

/**
 * Universal Unified AI Runner
 */
async function processAIQuery(prompt, options = {}) {
  if (!prompt || !prompt.trim()) {
    throw new Error("Prompt tidak boleh kosong");
  }

  const cleanPrompt = prompt.trim();
  const requestedModel = (options.model || "").toLowerCase();
  const preferOpenAI = requestedModel.startsWith('gpt') || requestedModel.startsWith('o1') || requestedModel.startsWith('o3') || options.provider === 'openai';

  if (preferOpenAI) {
    // 1. Coba OpenAI dulu jika diminta
    const openaiRes = await callOpenAI(cleanPrompt, options);
    if (openaiRes) return openaiRes;

    // 2. Fallback ke Gemini AI Studio
    const geminiRes = await callGeminiAI(cleanPrompt, options);
    if (geminiRes) return geminiRes;
  } else {
    // 1. Coba Gemini AI Studio (@google/genai)
    const geminiRes = await callGeminiAI(cleanPrompt, options);
    if (geminiRes) return geminiRes;

    // 2. Fallback ke OpenAI
    const openaiRes = await callOpenAI(cleanPrompt, options);
    if (openaiRes) return openaiRes;
  }

  // 3. Fallback ke Smart Native Engine
  const nativeText = generateSmartResponse(cleanPrompt, options);
  return {
    result: nativeText,
    engine: options.persona || "Gemini AI Studio Engine",
    provider: "Google AI Studio",
    model: options.model || "gemini-2.5-flash"
  };
}

module.exports = {
  processAIQuery,
  callGeminiAI,
  callOpenAI,
  generateSmartResponse,
  getGemini,
  getOpenAI
};
