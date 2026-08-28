const { processAIQuery } = require('../lib/ai-engine');

module.exports = {
  name: "Unlimited AI",
  desc: "AI chat tanpa batas Unlimited-AI dengan multi-layer fallback",
  category: "Openai",
  parameters: {
    apikey: { type: "string", example: "skyy" },
    question: { type: "string", example: "Ceritakan tentang luar angkasa" },
    prompt: { type: "string", example: "Ceritakan tentang luar angkasa", required: false }
  },   
  path: "/ai/unlimited",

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
        persona: "Unlimited AI",
        system: "Kamu adalah Unlimited AI, model penalaran tanpa batas dari Putz REST API. Berikan penjelasan yang mendalam, terstruktur, dan informatif."
      });

      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: aiResponse.engine || "Unlimited AI Engine",
        result: aiResponse.result
      });
    } catch (err) {
      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: "Unlimited AI Resilience Engine",
        result: `Halo! Permintaan "${userPrompt}" telah diproses oleh Unlimited AI Engine.`
      });
    }
  }
};
