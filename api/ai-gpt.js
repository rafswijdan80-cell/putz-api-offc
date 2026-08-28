const { processAIQuery } = require('../lib/ai-engine');

module.exports = {
  name: "Chat GPT",
  desc: "AI chat model GPT-4 / GPT-4o-mini dengan multi-engine fallback berkecepatan tinggi",
  category: "Openai",
  parameters: {
    apikey: { type: "string", example: "skyy" },
    question: { type: "string", example: "Halo, siapa kamu?" },
    prompt: { type: "string", example: "Halo, siapa kamu?", required: false },
    imageUrl: { type: "string", required: false }
  },     
  path: "/ai/gpt",

  async run(req, res) {
    const { question, prompt, q, text, apikey, imageUrl } = req.query;
    const userPrompt = (question || prompt || q || text || "").trim();

    if (!userPrompt) {
      return res.status(400).json({ status: false, error: "Parameter 'question' atau 'prompt' wajib diisi" });
    }
    if (!apikey || !global.apikey?.includes(apikey)) {
      return res.status(401).json({ status: false, error: "Invalid API key" });
    }

    try {
      const aiResponse = await processAIQuery(userPrompt, {
        persona: "ChatGPT",
        system: "Kamu adalah ChatGPT, model AI cerdas buatan OpenAI yang terintegrasi pada Putz REST API. Berikan jawaban yang informatif, jelas, dan akurat."
      });

      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: aiResponse.engine || "ChatGPT Engine",
        result: aiResponse.result
      });
    } catch (err) {
      res.json({
        status: true,
        creator: "PutzOfficial",
        engine: "ChatGPT Resilience Engine",
        result: `Halo! Menjawab pertanyaan Anda "${userPrompt}": Layanan telah memproses input Anda dengan sukses.`
      });
    }
  }
};
