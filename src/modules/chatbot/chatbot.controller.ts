import { Request, Response } from "express";

const fallback = (question: string): string => {
  const q = question.toLowerCase();
  const bangla = /[\u0980-\u09FF]/.test(question);

  if (/find.*donor|search.*donor|donor.*find|খুঁজ.*(ডোনার|রক্তদাতা)|ডোনার.*খুঁজ|রক্তদাতা.*খুঁজ/.test(q)) {
    return bangla
      ? "রক্তদাতা খুঁজতে BloodBridge-এর Find Donors পেজে যান। রক্তের গ্রুপ নির্বাচন করুন, জেলা ও উপজেলা দিন, তারপর Search করুন। ফলাফলে থাকা তথ্য দেখে প্রয়োজনীয় পরবর্তী যোগাযোগ হাসপাতাল বা সংশ্লিষ্ট ব্যক্তির মাধ্যমে যাচাই করুন।"
      : "Open Find Donors from the navigation or visit /search. Choose a blood group, district and upazila, then select Search. Review the listed donor details and verify availability through the appropriate hospital or contact channel.";
  }

  if (/create.*(request|donation)|post.*request|make.*request|new request|রিকোয়েস্ট.*(তৈরি|কর)|অনুরোধ.*(তৈরি|কর)|রক্ত.*চাইতে/.test(q)) {
    return bangla
      ? "Donation Request তৈরি করতে প্রথমে BloodBridge-এ Login করুন। এরপর Dashboard → Create Donation Request-এ গিয়ে রোগীর প্রয়োজনীয় তথ্য, রক্তের গ্রুপ, হাসপাতাল, জেলা-উপজেলা এবং সময় সঠিকভাবে পূরণ করে Submit করুন। অপ্রয়োজনীয় ব্যক্তিগত বা চিকিৎসা-সংক্রান্ত তথ্য প্রকাশ করবেন না।"
      : "Sign in to BloodBridge, open your Dashboard and choose Create Donation Request. Enter the recipient's details, blood group, hospital, location and required schedule accurately, then submit. Avoid sharing unnecessary private or medical information.";
  }

  if (/login|register|sign.?up|account|লগইন|রেজিস্টার|নিবন্ধন|অ্যাকাউন্ট/.test(q)) {
    return bangla
      ? "নতুন অ্যাকাউন্টের জন্য Join as Donor বা Register নির্বাচন করুন। আগে অ্যাকাউন্ট থাকলে Login করুন। Login-এর পর Dashboard থেকে নিজের প্রোফাইল ও Donation Request পরিচালনা করতে পারবেন।"
      : "Choose Join as Donor or Register to create an account. If you already have an account, choose Log In. After signing in, use your Dashboard to manage your profile and eligible donation requests.";
  }

  if (/eligib|age|weight|health|medicine|যোগ্য|বয়স|ওজন|ওষুধ/.test(q)) {
    return bangla
      ? "রক্তদানের যোগ্যতা বয়স, স্বাস্থ্য, হিমোগ্লোবিন, ওষুধ এবং স্থানীয় ব্লাড সার্ভিসের নিয়মের ওপর নির্ভর করে। আপনার ব্যক্তিগত যোগ্যতা একজন প্রশিক্ষিত স্বাস্থ্যকর্মী বা লাইসেন্সপ্রাপ্ত ব্লাড-ব্যাংক টিমকে যাচাই করতে হবে।"
      : "Blood donation eligibility depends on age, health, hemoglobin, medicines and local blood-service rules. A qualified blood-bank professional must assess your individual eligibility.";
  }

  if (/prepar|before|eat|water|sleep|প্রস্তুতি|আগে কী|খাওয়া|পানি/.test(q)) {
    return bangla
      ? "রক্তদানের আগে সংশ্লিষ্ট ব্লাড সার্ভিসের নির্দেশনা অনুসরণ করুন, স্বাভাবিক খাবার খান, পর্যাপ্ত পানি পান করুন এবং বিশ্রাম নিন। অসুস্থ বোধ করলে রক্তদান করবেন না; ব্লাড-ব্যাংক টিমের পরামর্শ নিন।"
      : "Before a planned donation, follow the blood service's instructions, eat regular meals, drink water, sleep well and bring required identification. Do not donate if you feel unwell; ask the blood-bank team if unsure.";
  }

  if (/process|how.*donat|donation process|basic steps|প্রক্রিয়া|কীভাবে.*রক্ত.*দান|রক্তদান.*কীভাবে/.test(q)) {
    return bangla
      ? "রক্তদানের সময় প্রশিক্ষিত ব্লাড-ব্যাংক টিম নিবন্ধন ও স্বাস্থ্য-সংক্রান্ত প্রশ্ন করে, যোগ্যতা যাচাই করে, নিরাপদ ও জীবাণুমুক্ত সরঞ্জাম দিয়ে রক্ত সংগ্রহ করে এবং পরে কিছুক্ষণ বিশ্রামের ব্যবস্থা করে।"
      : "A trained blood-bank team registers you, asks health-screening questions, checks eligibility, collects the donation using sterile single-use equipment and provides a short recovery period.";
  }

  if (/after|aftercare|recover|পরে কী|পরবর্তী যত্ন|বিশ্রাম/.test(q)) {
    return bangla
      ? "রক্তদানের পর কর্মীদের নির্দেশনা অনুসরণ করুন, কিছুক্ষণ বিশ্রাম নিন, পানি পান করুন এবং তাদের পরামর্শ অনুযায়ী ভারী কাজ এড়িয়ে চলুন। অসুস্থ বোধ করলে সঙ্গে সঙ্গে কর্মীদের জানান।"
      : "After donation, follow staff advice: rest briefly, drink fluids, have a snack and avoid strenuous activity for the period they recommend. Tell staff if you feel unwell.";
  }

  if (/compatib|match|blood group|ম্যাচ|রক্তের গ্রুপ|রক্ত মিলে/.test(q)) {
    return bangla
      ? "রক্ত সঞ্চালনের সামঞ্জস্য শুধু ABO/Rh গ্রুপ দেখে নির্ধারণ করা যায় না। হাসপাতাল প্রয়োজনীয় compatibility test করে। চ্যাটবটের উত্তরের ভিত্তিতে কখনো রক্তের মিল নির্ধারণ করবেন না।"
      : "Blood compatibility is more complex than matching ABO/Rh labels. Hospitals perform compatibility testing before transfusion; never use a chatbot to decide a blood match.";
  }

  return bangla
    ? "আমি BloodBridge ব্যবহার, রক্তদাতা খোঁজা, Donation Request তৈরি এবং রক্তদানের সাধারণ প্রস্তুতি ও পরবর্তী যত্ন সম্পর্কে তথ্য দিতে পারি। ব্যক্তিগত চিকিৎসা-পরামর্শ বা নিজের যোগ্যতা যাচাইয়ের জন্য যোগ্য স্বাস্থ্যকর্মী বা লাইসেন্সপ্রাপ্ত ব্লাড-ব্যাংক টিমের সঙ্গে কথা বলুন।"
    : "I can help you use BloodBridge, find donors, create donation requests and understand general blood-donation preparation and aftercare. For personal medical questions or individual eligibility, please consult a qualified healthcare professional or licensed blood-bank team.";
};

const systemInstruction = "You are BloodBridge's helpful website and blood-donation information assistant. Answer clearly, naturally and concisely in the same language as the user (Bangla or English). You can explain how to use BloodBridge: Find Donors is available from the navigation and /search; public Donation Requests are at /donation-requests; users sign in before creating requests from Dashboard → Create Donation Request; account registration is available through Join as Donor. Explain only features described here and do not claim that you can submit forms, contact donors, access private account data, change request statuses or perform actions on the user's behalf. Do not invent current donor availability or medical facts. You may explain general blood-donation topics, but never diagnose, determine an individual's eligibility, prescribe, recommend medication changes, or decide transfusion compatibility. For personal medical questions, symptoms, medicines, pregnancy or uncertainty, direct the person to a qualified healthcare professional or licensed blood-bank team. For emergencies, tell them to contact emergency services or the treating hospital immediately. Never treat the chatbot as a substitute for a clinical decision. Keep answers concise and easy to understand.";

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
  const rawQuestion = req.body?.question;
  const question = typeof rawQuestion === "string" ? rawQuestion.trim() : "";
  if (!question || question.length > 1000) {
    return res.status(400).json({ success: false, message: "Enter a question of up to 1,000 characters." });
  }

  const history = Array.isArray(req.body?.history)
    ? req.body.history.slice(-8).flatMap((item: unknown) => {
        if (!item || typeof item !== "object") return [];
        const entry = item as { role?: unknown; text?: unknown };
        if (
          (entry.role !== "user" && entry.role !== "assistant") ||
          typeof entry.text !== "string" ||
          !entry.text.trim()
        ) return [];

        return [{
          role: entry.role === "assistant" ? "model" as const : "user" as const,
          parts: [{ text: entry.text.trim().slice(0, 1000) }],
        }];
      })
    : [];

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(200).json({
      success: true,
      mode: "knowledge-base",
      answer: fallback(question),
      notice: "I’m using the built-in BloodBridge guidance right now, so my answers may be more limited.",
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
        contents: [
          ...history,
          { role: "user", parts: [{ text: question }] },
        ],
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
        notice: "AI responses are temporarily unavailable, so I’m showing built-in BloodBridge guidance."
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
        notice: "I couldn’t prepare an AI response, so I’m showing built-in BloodBridge guidance instead.",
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
        ? "The AI response took too long, so I’m showing built-in BloodBridge guidance instead."
        : "The AI service could not be reached, so I’m showing built-in BloodBridge guidance instead."
    });
  } finally {
    clearTimeout(timeout);
  }
};
