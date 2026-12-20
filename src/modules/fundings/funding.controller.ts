import { Request, Response } from "express";
import Stripe from "stripe";
import Funding from "./funding.model";
import User from "../users/user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

const frontend = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || !key.startsWith("sk_test_")) {
    throw new Error("Stripe test-mode secret key is not configured.");
  }
  return new Stripe(key);
};

const markSessionPaid = async (sessionId: string) => {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid" || !session.metadata?.fundingId) return false;

  const funding = await Funding.findById(session.metadata.fundingId);
  if (!funding) return false;
  if (funding.paymentStatus === "paid") return true;

  const amount = Number(session.amount_total);
  if (session.currency?.toUpperCase() !== "BDT" || amount !== funding.amount * 100) return false;

  const updated = await Funding.findOneAndUpdate(
    { _id: funding._id, paymentStatus: "pending", transactionId: session.id },
    { $set: { paymentStatus: "paid", paidAt: new Date() } },
    { new: true }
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
    if (!user || user.status !== "active") {
      return res.status(403).json({ success: false, message: "An active account is required." });
    }

    const funding = await Funding.create({
      user: user._id,
      userName: user.name,
      userEmail: user.email,
      amount,
      currency: "BDT",
      paymentStatus: "pending",
      paymentGateway: "stripe",
    });

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: amount * 100,
          product_data: { name: "BloodBridge Community Funding" },
        },
      }],
      customer_email: user.email,
      metadata: { fundingId: String(funding._id) },
      success_url: `${frontend()}/funding?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontend()}/funding?payment=failed`,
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
  if (!secret || typeof signature !== "string") {
    return res.status(400).send("Missing Stripe webhook signature configuration.");
  }
  try {
    const event = getStripe().webhooks.constructEvent(req.body, signature, secret);
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      await markSessionPaid(session.id);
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
    const rows = await Funding.find({ paymentStatus: "paid" })
      .select("userName amount currency paidAt createdAt")
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(200);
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

export const fundingFailure = (_req: Request, res: Response) =>
  res.redirect(`${frontend()}/funding?payment=failed`);
