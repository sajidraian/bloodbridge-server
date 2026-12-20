import { Request, Response } from "express";
import { createHmac, timingSafeEqual } from "crypto";
import Funding from "./funding.model";
import User from "../users/user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

const frontend = () => (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim().replace(/\/$/, "");
const backend = () => (process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");
const stripeKey = () => {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || !key.startsWith("sk_test_")) throw new Error("Stripe test-mode key is not configured.");
  return key;
};

const stripeRequest = async (path: string, init?: RequestInit): Promise<any> => {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${stripeKey()}`, ...(init?.headers || {}) },
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `Stripe API error (${response.status})`);
  return data;
};

const markSessionPaid = async (sessionId: string) => {
  const session = await stripeRequest(`checkout/sessions/${encodeURIComponent(sessionId)}`);
  if (session.payment_status !== "paid" || !session.metadata?.fundingId) return false;
  const funding = await Funding.findById(session.metadata.fundingId);
  if (!funding) return false;
  if (funding.paymentStatus === "paid") return true;
  if (session.currency?.toUpperCase() !== "BDT" || Number(session.amount_total) !== funding.amount * 100) return false;
  const updated = await Funding.findOneAndUpdate(
    { _id: funding._id, paymentStatus: "pending", transactionId: session.id },
    { $set: { paymentStatus: "paid", paidAt: new Date() } }, { new: true }
  );
  const current = updated || await Funding.findById(funding._id);
  return current?.paymentStatus === "paid";
};

export const createFundingSession = async (req: AuthRequest, res: Response) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 10 || amount > 500000) {
      return res.status(400).json({ success: false, message: "Enter a whole-number amount between ৳10 and ৳500,000." });
    }
    const user = await User.findById(req.user?.id);
    if (!user || user.status !== "active") return res.status(403).json({ success: false, message: "An active account is required." });

    const funding = await Funding.create({
      user: user._id, userName: user.name, userEmail: user.email, amount,
      currency: "BDT", paymentStatus: "pending", paymentGateway: "stripe",
    });

    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("allowed_payment_method_types[0]", "card");
    form.set("line_items[0][quantity]", "1");
    form.set("line_items[0][price_data][currency]", "bdt");
    form.set("line_items[0][price_data][unit_amount]", String(amount * 100));
    form.set("line_items[0][price_data][product_data][name]", "BloodBridge Community Funding");
    form.set("customer_email", user.email);
    form.set("metadata[fundingId]", String(funding._id));
    form.set("success_url", `${backend()}/api/funding/success?session_id={CHECKOUT_SESSION_ID}`);
    form.set("cancel_url", `${frontend()}/funding?payment=failed`);

    const session = await stripeRequest("checkout/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });

    funding.transactionId = session.id;
    funding.paymentSessionId = session.id;
    await funding.save();
    if (!session.url) throw new Error("Stripe did not return a Checkout URL.");
    return res.status(200).json({ success: true, data: { checkoutUrl: session.url, fundingId: funding._id } });
  } catch (error) {
    console.error("Create Stripe funding session error:", error);
    return res.status(503).json({ success: false, message: "Unable to start Stripe test checkout. Check server configuration and try again." });
  }
};

export const stripeWebhook = async (req: Request, res: Response) => {
  const signature = req.headers["stripe-signature"];
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
    return res.status(400).send("Missing Stripe webhook configuration.");
  }
  try {
    const parts = Object.fromEntries(signature.split(",").map((part) => {
      const index = part.indexOf("="); return [part.slice(0, index), part.slice(index + 1)];
    }));
    const timestamp = parts.t;
    const received = parts.v1;
    if (!timestamp || !received || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
      return res.status(400).send("Invalid Stripe webhook timestamp.");
    }
    const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(req.body).digest("hex");
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(received, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(400).send("Invalid Stripe webhook signature.");

    const event = JSON.parse(req.body.toString("utf8"));
    if (event.type === "checkout.session.completed" && event.data?.object?.id) {
      await markSessionPaid(String(event.data.object.id));
    }
    return res.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    return res.status(400).send("Invalid Stripe webhook event.");
  }
};

export const verifyStripeSuccess = async (req: Request, res: Response) => {
  try {
    const sessionId = String(req.query.session_id || "");
    if (!sessionId) return res.redirect(`${frontend()}/funding?payment=unverified`);
    const verified = await markSessionPaid(sessionId);
    return res.redirect(`${frontend()}/funding?payment=${verified ? "success" : "unverified"}`);
  } catch (error) {
    console.error("Stripe checkout verification error:", error);
    return res.redirect(`${frontend()}/funding?payment=error`);
  }
};

export const getFundingHistory = async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await Funding.find({ paymentStatus: "paid" }).select("userName amount currency paidAt createdAt").sort({ paidAt: -1, createdAt: -1 }).limit(200);
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("Funding history error:", error);
    return res.status(500).json({ success: false, message: "Unable to load funding history." });
  }
};

export const getMyFunding = async (req: AuthRequest, res: Response) => {
  try {
    const rows = await Funding.find({ user: req.user?.id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error("My funding history error:", error);
    return res.status(500).json({ success: false, message: "Unable to load your funding history." });
  }
};

export const fundingFailure = (_req: Request, res: Response) => res.redirect(`${frontend()}/funding?payment=failed`);
