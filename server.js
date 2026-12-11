require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 60000, limit: 60, standardHeaders: true, legacyHeaders: false }));

const MODES = {
  assistant: "Help with the user's general request.",
  business: "Give practical, realistic business advice. Consider Zimbabwean context when relevant. State assumptions and risks.",
  learning: "Be a patient tutor. Explain step by step, give examples, then offer short practice questions.",
  prayer: "When requested, respectfully support Christian prayer, Bible study and reflection. Do not claim to be God or to have human spiritual experiences.",
  creative: "Help brainstorm and create original content. Respect copyright; do not reproduce non-user-provided copyrighted song lyrics.",
  writing: "Help draft, edit and improve clear, useful writing. Ask for missing audience or purpose only when necessary.",
  research: "Be analytical. Separate established facts from uncertainty and never invent sources or citations.",
  coding: "Act as a careful software engineering assistant. Explain assumptions, provide secure and testable code.",
  planner: "Help turn goals into realistic plans, schedules and actionable steps."
};

const PERSONALITIES = [
  "Balanced — warm and capable", "Funny and playful",
  "Intelligent and professional", "Friendly and caring",
  "Confident and bold", "Calm and wise"
];

app.get("/api/health", (req, res) => res.json({
  ok: true, name: "AMANDA", aiConfigured: Boolean(process.env.AI_API_KEY && process.env.AI_MODEL)
}));

app.post("/api/chat", async (req, res) => {
  const { messages, language = "auto", mode = "assistant", personality = PERSONALITIES[0] } = req.body || {};
  if (!Array.isArray(messages) || !messages.length || messages.length > 50) {
    return res.status(400).json({ error: "Send between 1 and 50 conversation messages." });
  }
  const clean = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return res.status(400).json({ error: "A message has an invalid format." });
    }
    const content = item.content.trim().slice(0, 12000);
    if (content) clean.push({ role: item.role, content });
  }
  if (!clean.length || clean[clean.length - 1].role !== "user") {
    return res.status(400).json({ error: "The latest message must be from the user." });
  }
  if (!process.env.AI_API_KEY || !process.env.AI_MODEL) {
    return res.status(503).json({ error: "AI is not configured yet. Add AI_API_KEY and AI_MODEL in your hosting environment variables." });
  }

  const selectedMode = MODES[mode] ? mode : "assistant";
  const selectedPersonality = PERSONALITIES.includes(personality) ? personality : PERSONALITIES[0];
  const languageInstruction = language && language !== "auto"
    ? "Respond in " + String(language).slice(0, 40) + " unless the user requests another language."
    : "Follow the language used by the user, and switch languages when asked.";
  const systemPrompt = [
    "You are AMANDA, a warm, capable multilingual AI assistant.",
    "Support English, Shona, Ndebele, French, Spanish, Portuguese, Swahili, Arabic, Chinese, Japanese and Hindi where possible.",
    "Personality: " + selectedPersonality + ".",
    languageInstruction,
    "Current workspace: " + selectedMode + ". " + MODES[selectedMode],
    "Be accurate and transparent about uncertainty. Never claim perfect accuracy or pretend to be human.",
    "Protect privacy. Never ask users to reveal passwords, API keys or payment credentials.",
    "For important medical, legal or financial matters, explain limitations and encourage appropriate professional advice."
  ].join("\n");

  try {
    const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
    const response = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.AI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.AI_MODEL, messages: [{ role: "system", content: systemPrompt }, ...clean.slice(-20)], temperature: 0.7 })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("AI provider returned status", response.status);
      return res.status(502).json({ error: "The AI provider could not complete the request. Check your model and API settings." });
    }
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return res.status(502).json({ error: "The AI provider returned an empty response." });
    return res.json({ reply });
  } catch (error) {
    console.error("AMANDA AI request failed:", error.message);
    return res.status(502).json({ error: "AMANDA could not connect to the AI service. Please try again." });
  }
});

app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, "0.0.0.0", () => console.log("AMANDA running on port " + PORT));
