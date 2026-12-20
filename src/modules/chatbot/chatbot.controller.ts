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

const systemInstruction = "You are BloodBridge's helpful blood-donation information assistant. Answer the user's actual question clearly and naturally, in the same language as the user (Bangla or English). You may explain general blood donation topics. Never diagnose, determine an individual's eligibility, prescribe, recommend medication changes, or decide transfusion compatibility. For personal medical questions, symptoms, medicines, pregnancy, or uncertainty, direct the person to a qualified healthcare professional or licensed blood-bank team. For emergencies, tell them to contact emergency services or the treating hospital immediately. Do not invent local blood availability. Keep answers concise and understandable.";

export const getChatbotStatus = (_req: Request, res: Response) => {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  console.log("[CHATBOT CHECK] Gemini key loaded:", configured);
  return res.status(200).json({
    success: true,
    configured,
    mode: configured ? "gemini" : "knowledge-base",
    model: configured ? (process.env.GEMINI_MODEL || "gemini-2.5-flash") : null,
  });
};

export const askDonationAssistant = async (req: Request, res: Response) => {
  const question = String(req.body?.question || "").trim();
  if (!question || question.length > 1000) {
    return res.status(400).json({ success: false, message: "Enter a question of up to 1,000 characters." });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(200).json({
      success: true,
      mode: "knowledge-base",
      answer: fallback(question),
      notice: "Gemini API key is not configured on the backend. Add GEMINI_API_KEY to the server environment to enable AI-generated answers.",
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: question }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 450 },
      }),
    });

    const payload = await response.json() as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      error?: { message?: string; status?: string; code?: number };
    };

    if (!response.ok) {
      const code = payload.error?.status || String(payload.error?.code || response.status);
      const providerMessage = payload.error?.message || response.statusText || "No provider error message was returned.";
      console.error("[GEMINI DIAGNOSTIC]", JSON.stringify({
        httpStatus: response.status,
        providerCode: code,
        providerMessage,
      }));
      if (response.status === 400 || response.status === 403) {
        return res.status(503).json({
          success: false,
          code: "GEMINI_AUTH_OR_REQUEST_ERROR",
          message: "Gemini rejected the API key or request.",
          diagnostic: { httpStatus: response.status, providerCode: code, providerMessage },
        });
      }
      if (response.status === 429) {
        return res.status(503).json({
          success: false,
          code: "GEMINI_QUOTA_OR_RATE_LIMIT",
          message: "Gemini API quota or rate limit reached.",
          diagnostic: { httpStatus: response.status, providerCode: code, providerMessage },
        });
      }
      return res.status(503).json({
        success: false,
        code: "GEMINI_PROVIDER_ERROR",
        message: "Gemini could not process the request.",
        diagnostic: { httpStatus: response.status, providerCode: code, providerMessage },
      });
    }

    const answer = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!answer) {
      return res.status(503).json({ success: false, code: "EMPTY_AI_RESPONSE", message: "Gemini returned an empty answer. Please try again." });
    }

    return res.status(200).json({ success: true, mode: "ai", provider: "gemini", answer });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    console.error("Donation assistant Gemini request failed:", error);
    return res.status(503).json({
      success: false,
      code: timedOut ? "GEMINI_TIMEOUT" : "GEMINI_CONNECTION_ERROR",
      message: timedOut ? "The Gemini request timed out. Please try again." : "Could not connect to Gemini. Check the backend internet connection and try again.",
    });
  } finally {
    clearTimeout(timeout);
  }
};
