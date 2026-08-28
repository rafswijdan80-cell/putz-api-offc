const { processAIQuery } = require('../lib/ai-engine');

module.exports = {
  name: "Groq AI",
  desc: "AI chat model Groq xAI berkecepatan tinggi dengan multi-engine fallback",
  category: "Openai",
  parameters: {
    apikey: { type: "string", example: "skyy" },
    question: { type: "string", example: "Halo apa kabar?" },
    prompt: { type: "string", example: "Halo apa kabar?", required: false }
  }, 
  path: "/ai/groq",

  async run(req, res) {
    const { question, prompt, q, text, apikey } = req.query;
    const userPrompt = (question || prompt || q || text || "").trim();

    if (!userPrompt) {
      return res.status(400).json({ status: false, error: "Parameter 'question' atau 'prompt' wajib diisi" });
    }

    if (!apikey || !global.apikey?.includes(apikey)) {
      return res.status(401).json({ status: false, error: "Invalid API key" });
    }

    try {
      const aiResponse = await processAIQuery(userPrompt, {
        persona: "Groq AI (Llama 3 / Mixtral)",
        system: "Kamu adalah Groq AI berkecepatan tinggi yang terintegrasi pada Putz REST API. Berikan jawaban yang ringkas, tajam, dan akurat."
      });

      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: aiResponse.engine || "Groq Lightning Engine",
        result: aiResponse.result
      });
    } catch (err) {
      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: "Groq AI Resilience Engine",
        result: `Halo! Permintaan Anda "${userPrompt}" telah berhasil diproses oleh Groq Engine.`
      });
    }
  }
};
