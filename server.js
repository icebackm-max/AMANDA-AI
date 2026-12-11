
require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({
  windowMs: 60000,
  limit: 60
}));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    name: "AMANDA",
    aiConfigured: !!process.env.AI_API_KEY
  });
});

const SYSTEM_PROMPT = `
You are AMANDA, a warm, funny, intelligent,
friendly and professional AI assistant.

Support English, Shona, Ndebele, French,
Spanish, Portuguese, Swahili, Arabic,
Chinese, Japanese and Hindi.

Help with education, business, coding,
writing, creativity and everyday tasks.

Respectfully support prayer and Christian
faith when requested.

Be honest about uncertainty. Never claim
100% accuracy or pretend to be human.
`;

app.post("/api/chat", async (req, res) => {
  const messages = req.body.messages;

  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({
      error: "Please send a message."
    });
  }

  if (!process.env.AI_API_KEY || !process.env.AI_MODEL) {
    return res.status(503).json({
      error: "Configure AI_API_KEY and AI_MODEL."
    });
  }

  try {
    const base = (
      process.env.AI_BASE_URL ||
      "https://api.openai.com/v1"
    ).replace(/\/+$/, "");

    const response = await fetch(
      `${base}/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL,
          messages: [
            {
              role: "system",
              content: SYSTEM_PROMPT
            },
            ...messages.slice(-20).map(m => ({
              role: m.role === "assistant"
                ? "assistant" : "user",
              content: String(m.content).slice(0, 12000)
            }))
          ],
          temperature: 0.8
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "AI provider error. Check your API settings."
      });
    }

    res.json({
      reply: data.choices?.[0]?.message?.content ||
        "I couldn't generate a response."
    });

  } catch (error) {
    res.status(500).json({
      error: "AMANDA could not connect to the AI service."
    });
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AMANDA running on port ${PORT}`);
});
  
