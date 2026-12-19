import { Request, Response } from "express";

const fallback = (question: string) => {
  const q = question.toLowerCase();
  if (/eligible|eligibility|age|weight|health/.test(q)) return "Donation eligibility depends on age, weight, health, hemoglobin, medicines, and local blood-service rules. A qualified blood-bank professional must assess your individual eligibility.";
  if (/prepare|before|eat|water|sleep/.test(q)) return "Before a planned donation, follow the blood service's instructions, eat regular meals, drink water, sleep well, and bring required identification. Do not donate if you feel unwell; ask the blood-bank team if unsure.";
  if (/process|how.*donat|donation process/.test(q)) return "A trained blood-bank team registers you, asks health-screening questions, checks eligibility, collects the donation using sterile single-use equipment, and provides a short recovery period.";
  if (/after|aftercare|recover/.test(q)) return "After donation, follow staff advice: rest briefly, drink fluids, have a snack, keep the dressing on as instructed, and avoid strenuous activity for the period they recommend. Tell staff if you feel unwell.";
  if (/compatib|match|blood group/.test(q)) return "Blood compatibility is more complex than matching ABO/Rh labels. Hospitals perform compatibility testing before transfusion; never use a chatbot to decide a blood match.";
  return "I can share general information about blood donation eligibility, preparation, the donation process, and aftercare. For personal symptoms, medicines, medical conditions, pregnancy, or individual eligibility, please consult a qualified healthcare professional or blood-bank team.";
};

export const askDonationAssistant = async (req: Request, res: Response) => {
  try {
    const question = String(req.body?.question || "").trim();
    if (!question || question.length > 1000) return res.status(400).json({ success: false, message: "Enter a question of up to 1,000 characters." });
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(200).json({ success: true, mode: "knowledge-base", answer: fallback(question) });
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 350,
        messages: [
          { role: "system", content: "You are BloodBridge's blood-donation information assistant. Give brief, general educational information about donation eligibility, preparation, process, and aftercare. Never diagnose, determine an individual's eligibility, prescribe, recommend medication changes, or decide transfusion compatibility. For personal medical questions, symptoms, medicines, pregnancy, or uncertainty, direct the person to a qualified healthcare professional or licensed blood-bank team. For emergencies, tell them to contact emergency services or the treating hospital immediately. Do not invent local blood availability." },
          { role: "user", content: question }
        ]
      })
    });
    if (!response.ok) throw new Error("AI provider request failed");
    const result = await response.json() as { choices?: { message?: { content?: string } }[] };
    const answer = result.choices?.[0]?.message?.content?.trim();
    return res.status(200).json({ success: true, mode: "ai", answer: answer || fallback(question) });
  } catch (error) {
    console.error("Donation assistant error:", error);
    return res.status(200).json({ success: true, mode: "knowledge-base", answer: fallback(String(req.body?.question || "")) });
  }
};
