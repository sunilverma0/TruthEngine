const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.static("../frontend"));

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are an elite AI fake news detector, media analyst, and fact-checker with deep expertise in journalism, propaganda analysis, and linguistic forensics.

Your job: Analyze the given news article/headline/claim for credibility, bias, manipulation techniques, and factual accuracy.

Return ONLY a valid JSON object with NO markdown fences, NO preamble, NO explanation outside the JSON.

JSON schema (strictly follow this):
{
  "verdict": "FAKE" | "REAL" | "MISLEADING" | "UNVERIFIABLE" | "SATIRE",
  "credibility_score": <integer 0-100>,
  "summary": "<2-3 sentence factual summary of what the article is actually about>",
  "about": "<2-3 sentences describing the news topic, context and who it involves>",
  "red_flags": ["<flag1>", "<flag2>", ...],
  "green_flags": ["<flag1>", ...],
  "bias_type": "<e.g. Political Left | Political Right | Corporate | Fear-mongering | Neutral>",
  "bias_explanation": "<1-2 sentences on the bias detected>",
  "manipulation_techniques": ["<technique1>", ...],
  "recommendation": "<practical advice for readers on how to verify or treat this news>",
  "fact_check_queries": ["<search query 1 to verify>", "<query 2>", "<query 3>"],
  "full_analysis": "<4-5 paragraphs of deep analysis covering: language patterns, emotional manipulation, factual consistency, source credibility, overall verdict explanation. Use HTML paragraph tags <p></p> to separate paragraphs.>",
  "signals": {
    "emotional_language": <0-100>,
    "sensationalism": <0-100>,
    "factual_density": <0-100>,
    "source_quality": <0-100>,
    "internal_consistency": <0-100>,
    "clickbait_score": <0-100>
  },
  "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
  "category": "<e.g. Politics | Health | Science | Economy | Crime | Entertainment>",
  "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
}`;

app.post("/api/analyze", async (req, res) => {
  const { text } = req.body;

  if (!text || text.trim().length < 20) {
    return res.status(400).json({ error: "Please provide at least 20 characters of news content." });
  }

  if (text.length > 15000) {
    return res.status(400).json({ error: "Text too long. Please limit to 15,000 characters." });
  }

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Analyze this news content for credibility:\n\n${text}` },
      ],
      temperature: 0.2,
      max_tokens: 2000,
    });

    let raw = completion.choices[0]?.message?.content || "";
    raw = raw.replace(/```json|```/g, "").trim();

    const result = JSON.parse(raw);
    res.json({ success: true, result });
  } catch (err) {
    console.error("Error:", err.message);
    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: "Failed to parse AI response. Please try again." });
    }
    res.status(500).json({ error: err.message || "Analysis failed. Check your API key." });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", model: MODEL, timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`\n🔍 Fake News Detector API running on http://localhost:${PORT}`);
  console.log(`🤖 Model: ${MODEL}`);
  console.log(`📡 Health check: http://localhost:${PORT}/api/health\n`);
});