import { Request, Response } from "express";

const fallback = (question: string): string => {
  const q = question.toLowerCase();
  if (/eligib|age|weight|health|medicine/.test(q)) return "Blood donation eligibility depends on age, health, hemoglobin, medicines and local blood-service rules. A qualified blood-bank professional must assess your individual eligibility.";
  if (/prepar|before|eat|water|sleep/.test(q)) return "Before a planned donation, follow the blood service's instructions, eat regular meals, drink water, sleep well and bring required identification. Do not donate if you feel unwell; ask the blood-bank team if unsure.";
  if (/process|how.*donat|donation process|basic steps/.test(q)) return "A trained blood-bank team registers you, asks health-screening questions, checks eligibility, collects the donation using sterile single-use equipment and provides a short recovery period.";
  if (/after|aftercare|recover/.test(q)) return "After donation, follow staff advice: rest briefly, drink fluids, have a snack and avoid strenuous activity for the period they recommend. Tell staff if you feel unwell.";
  if (/compatib|match|blood group/.test(q)) return "Blood compatibility is more complex than matching ABO/Rh labels. Hospitals perform compatibility testing before transfusion; never use a chatbot to decide a blood match.";
  return "I can provide general educational information about blood donation, including preparation, the donation process and aftercare. For personal medical questions or individual eligibility, please consult a qualified healthcare professional or licensed blood-bank team.";
};

const systemInstruction = "You are BloodBridge's helpful blood-donation information assistant. Answer the user's actual question clearly and naturally, in the same language as the user (Bangla or English). You may explain general blood donation topics. Never diagnose, determine an individual's eligibility, prescribe, recommend medication changes, or decide transfusion compatibility. For personal medical questions, symptoms, medicines, pregnancy, or uncertainty, direct the person to a qualified healthcare professional or licensed blood-bank team. For emergencies, tell them to contact emergency services or the treating hospital immediately. Do not invent local blood availability. Keep answers concise and understandable.";

type GeminiPayload = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string; status?: string; code?: number };
};

export const getChatbotStatus = (_req: Request, res: Response) => {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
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
      notice: "Gemini is not configured. Showing the built-in blood-donation guidance instead.",
    });
  }

  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    console.log("[CHATBOT] Gemini request started", { model });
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

    const rawBody = await response.text();
    let payload: GeminiPayload = {};
    try {
      payload = rawBody ? JSON.parse(rawBody) as GeminiPayload : {};
    } catch {
      payload = {};
    }

    if (!response.ok) {
      const diagnostic = {
        httpStatus: response.status,
        providerCode: payload.error?.status || String(payload.error?.code || response.status),
        providerMessage: payload.error?.message || response.statusText || "Gemini returned an unreadable error response.",
      };
      console.error("[GEMINI DIAGNOSTIC]", JSON.stringify(diagnostic));
      return res.status(200).json({
        success: true,
        mode: "knowledge-base",
        answer: fallback(question),
        notice: "Gemini is temporarily unavailable. Showing built-in blood-donation guidance.",
        diagnostic,
      });
    }

    const answer = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      console.error("[GEMINI DIAGNOSTIC]", JSON.stringify({ issue: "empty-response", model }));
      return res.status(200).json({
        success: true,
        mode: "knowledge-base",
        answer: fallback(question),
        notice: "Gemini returned an empty response. Showing built-in guidance instead.",
        diagnostic: { issue: "empty-response", model },
      });
    }

    console.log("[CHATBOT] Gemini response received");
    return res.status(200).json({ success: true, mode: "ai", provider: "gemini", answer });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    const diagnostic = {
      type: timedOut ? "timeout" : "connection-error",
      message: error instanceof Error ? error.message : "Unknown network or runtime error",
      model,
    };
    console.error("[GEMINI DIAGNOSTIC]", JSON.stringify(diagnostic));
    return res.status(200).json({
      success: true,
      mode: "knowledge-base",
      answer: fallback(question),
      notice: timedOut
        ? "Gemini took too long to respond. Showing built-in guidance instead."
        : "Could not connect to Gemini. Showing built-in guidance instead.",
      diagnostic,
    });
  } finally {
    clearTimeout(timeout);
  }
};
