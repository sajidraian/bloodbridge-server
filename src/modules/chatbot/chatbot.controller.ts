import { Request, Response } from "express";

const fallback = (question: string): string => {
  const q = question.toLowerCase();
  if (/eligib|age|weight|health|medicine/.test(q)) return "Blood donation eligibility depends on age, health, hemoglobin, medicines and local blood-service rules. A qualified blood-bank professional must assess your individual eligibility.";
  if (/prepar|before|eat|water|sleep/.test(q)) return "Before a planned donation, follow the blood service's instructions, eat regular meals, drink water, sleep well and bring required identification. Do not donate if you feel unwell; ask the blood-bank team if unsure.";
  if (/process|how.*donat|donation process/.test(q)) return "A trained blood-bank team registers you, asks health-screening questions, checks eligibility, collects the donation using sterile single-use equipment and provides a short recovery period.";
  if (/after|aftercare|recover/.test(q)) return "After donation, follow staff advice: rest briefly, drink fluids, have a snack and avoid strenuous activity for the period they recommend. Tell staff if you feel unwell.";
  if (/compatib|match|blood group/.test(q)) return "Blood compatibility is more complex than matching ABO/Rh labels. Hospitals perform compatibility testing before transfusion; never use a chatbot to decide a blood match.";
  return "I can provide general educational information about blood donation, including preparation, the donation process and aftercare. For personal medical questions or individual eligibility, please consult a qualified healthcare professional or licensed blood-bank team.";
};

export const getChatbotStatus = (_req: Request, res: Response) => {
  const configured = Boolean(process.env.OPENAI_API_KEY?.trim());
  return res.status(200).json({
    success: true,
    configured,
    mode: configured ? "openai" : "knowledge-base",
    model: configured ? (process.env.OPENAI_MODEL || "gpt-4o-mini") : null,
  });
};

export const askDonationAssistant = async (req: Request, res: Response) => {
  const question = String(req.body?.question || "").trim();
  if (!question || question.length > 1000) {
    return res.status(400).json({ success: false, message: "Enter a question of up to 1,000 characters." });
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(200).json({
      success: true,
      mode: "knowledge-base",
      answer: fallback(question),
      notice: "OpenAI API key is not configured on the backend. Add OPENAI_API_KEY to the server environment to enable AI-generated answers.",
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 450,
        messages: [
          {
            role: "system",
            content: "You are BloodBridge's helpful blood-donation information assistant. Answer the user's actual question clearly and naturally, in the same language as the user (Bangla or English). You may explain general blood donation topics. Never diagnose, determine an individual's eligibility, prescribe, recommend medication changes, or decide transfusion compatibility. For personal medical questions, symptoms, medicines, pregnancy, or uncertainty, direct the person to a qualified healthcare professional or licensed blood-bank team. For emergencies, tell them to contact emergency services or the treating hospital immediately. Do not invent local blood availability. Keep answers concise and understandable.",
          },
          { role: "user", content: question },
        ],
      }),
    });

    const payload = await response.json() as {
      choices?: { message?: { content?: string } }[];
      error?: { message?: string; type?: string; code?: string };
    };

    if (!response.ok) {
      const code = payload.error?.code || payload.error?.type || "";
      console.error("OpenAI API error:", response.status, code, payload.error?.message);
      if (response.status === 401) {
        return res.status(503).json({ success: false, code: "OPENAI_AUTH_ERROR", message: "OpenAI API key is invalid or expired. Update OPENAI_API_KEY in the backend environment." });
      }
      if (response.status === 429) {
        return res.status(503).json({ success: false, code: "OPENAI_QUOTA_OR_RATE_LIMIT", message: "OpenAI quota or rate limit reached. Check API billing and usage limits." });
      }
      return res.status(503).json({ success: false, code: "OPENAI_PROVIDER_ERROR", message: "The AI provider could not process the request. Check the backend logs and OpenAI project settings." });
    }

    const answer = payload.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return res.status(503).json({ success: false, code: "EMPTY_AI_RESPONSE", message: "The AI provider returned an empty answer. Please try again." });
    }

    return res.status(200).json({ success: true, mode: "ai", answer });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    console.error("Donation assistant request failed:", error);
    return res.status(503).json({
      success: false,
      code: timedOut ? "OPENAI_TIMEOUT" : "OPENAI_CONNECTION_ERROR",
      message: timedOut ? "The AI request timed out. Please try again." : "Could not connect to the AI provider. Check the backend internet connection and try again.",
    });
  } finally {
    clearTimeout(timeout);
  }
};
