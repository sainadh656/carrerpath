import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const router = express.Router();

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

router.post("/", async (req, res) => {
  try {
    const rawMessage = req.body?.message?.trim();
    const { answers, history } = req.body || {};

    const contextLines = [];
    if (answers?.currentStatus) contextLines.push(`Current Stage: ${answers.currentStatus}`);
    if (answers?.targetRole) contextLines.push(`Target Role: ${answers.targetRole}`);
    if (answers?.weeklyHoursAndGoal) contextLines.push(`Time & Goal: ${answers.weeklyHoursAndGoal}`);

    const contextBlock =
      contextLines.length > 0 ? `\nStudent Context:\n${contextLines.join("\n")}\n` : "";

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m) => `${m.sender === "user" ? "Student" : "Mentor"}: ${m.text}`)
          .join("\n")
      : "";

    const historyBlock = recentHistory ? `\nRecent Chat:\n${recentHistory}\n` : "";

    const message =
      rawMessage ||
      (contextLines.length > 0
        ? "Create my complete career roadmap based on my details."
        : "Give me career guidance");

    const prompt = `
You are a friendly, practical Career Path Mentor AI guiding students and early-career learners.
Explain things clearly in simple, everyday language with short points so a student can follow it without feeling overwhelmed.

Rule for choosing format:
- Use FORMAT 1 whenever the user asks for a career path, career options, roadmap, how to become a role, or when enough context is given to map out a career.
- Use FORMAT 2 for quick questions, doubts, encouragement, or general career mentor advice.

FORMAT 1 (Use for career paths & roadmaps):
🎯 Career: <Career Name>

📚 Path:
- Step 1 (what to learn or study first)
- Step 2 (next stage)
- Step 3 (practical/project stage)

🧠 Skills:
- Core Skill 1
- Core Skill 2
- Core Skill 3
- Tool / Framework

💰 Salary:
- Fresher: <realistic range, e.g. ₹4–7 LPA or entry range>
- Experienced: <realistic range, e.g. ₹12–25+ LPA>

🚀 Steps:
1. First action to take this week
2. Build 2–3 real projects
3. Practice interviews & apply

📌 Tips:
- One practical mentor tip

FORMAT 2 (Use for short mentor advice & Q&A):
Give a warm, direct, easy-to-read mentor answer in 3–5 short bullet points or 2–3 concise sentences.
${contextBlock}${historyBlock}
User Input:
${message}
`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error("Gemini ERROR:", error);
    res.json({
      reply: "⚠️ AI is temporarily unavailable. Please try again in a moment.",
    });
  }
});

export default router;