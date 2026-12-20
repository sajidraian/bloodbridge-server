import { Request, Response } from "express";
import Funding from "./funding.model";
import { getSslCommerz } from "../../config/sslcommerz";
import User from "../users/user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

const frontend = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const backend = () => (process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");

const initiateSslCommerz = async (payload: Record<string, string>): Promise<any> => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz Store credentials are missing.");
  }

  const form = new URLSearchParams({ store_id: storeId, store_passwd: storePassword, ...payload });
  const response = await fetch("https://sandbox.sslcommerz.com/gwprocess/v4/api.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    signal: AbortSignal.timeout(25000),
  });

  const responseText = await response.text();
  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(`SSLCommerz returned a non-JSON response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(`SSLCommerz API returned HTTP ${response.status}: ${String(data?.failedreason || data?.message || "Request rejected")}`);
  }
  return data;
};

const callbackValue = (req: Request, key: string): string =>
  String(req.body?.[key] ?? req.query?.[key] ?? "").trim();

const isVerifiedPayment = (verified: any, funding: any, tranId: string): boolean => {
  const status = String(verified?.status || "").toUpperCase();
  const verifiedAmount = Number(verified?.amount);
  const expectedAmount = Number(funding.amount);
  const verifiedCurrency = String(verified?.currency || verified?.currency_type || "BDT").toUpperCase();

  return (
    (status === "VALID" || status === "VALIDATED") &&
    verified?.tran_id === tranId &&
    Number.isFinite(verifiedAmount) &&
    Math.abs(verifiedAmount - expectedAmount) < 0.01 &&
    verifiedCurrency === "BDT"
  );
};

const verifyAndRecordPayment = async (req: Request) => {
  const valId = callbackValue(req, "val_id");
  const tranId = callbackValue(req, "tran_id");
  if (!valId || !tranId) return { ok: false as const, reason: "missing_data" };

  const funding = await Funding.findOne({ transactionId: tranId });
  if (!funding) return { ok: false as const, reason: "unknown_transaction" };
  if (funding.paymentStatus === "paid") return { ok: true as const, funding };

  const verified = await getSslCommerz().validate({ val_id: valId });
  if (!isVerifiedPayment(verified, funding, tranId)) {
    return { ok: false as const, reason: "verification_failed" };
  }

  // Atomic conditional update prevents two callbacks from recording the same
  // pending transaction more than once.
  const updated = await Funding.findOneAndUpdate(
    { _id: funding._id, paymentStatus: "pending" },
    { $set: { paymentStatus: "paid", paidAt: new Date() } },
    { new: true }
  );
  const current = updated || await Funding.findById(funding._id);
  return current?.paymentStatus === "paid"
    ? { ok: true as const, funding: current }
    : { ok: false as const, reason: "record_update_failed" };
};

export const createFundingSession = async (req: AuthRequest, res: Response) => {
  let tranId = "";
  try {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 10 || amount > 500000) {
      return res.status(400).json({ success: false, message: "Enter a whole-number amount between ৳10 and ৳500,000." });
    }

    const user = await User.findById(req.user?.id);
    if (!user || user.status !== "active") {
      return res.status(403).json({ success: false, message: "An active account is required." });
    }

    tranId = `BB-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const funding = await Funding.create({
      user: user._id,
      userName: user.name,
      userEmail: user.email,
      amount,
      currency: "BDT",
      paymentStatus: "pending",
      paymentGateway: "sslcommerz",
      transactionId: tranId,
    });

    const session = await initiateSslCommerz({
      total_amount: String(amount),
      currency: "BDT",
      tran_id: tranId,
      success_url: `${backend()}/api/funding/success`,
      fail_url: `${backend()}/api/funding/fail`,
      cancel_url: `${backend()}/api/funding/cancel`,
      ipn_url: `${backend()}/api/funding/ipn`,
      shipping_method: "NO",
      product_name: "BloodBridge Community Funding",
      product_category: "Donation",
      product_profile: "non-physical-goods",
      cus_name: user.name,
      cus_email: user.email,
      cus_add1: user.district || "Bangladesh",
      cus_city: user.district || "Bangladesh",
      cus_postcode: "0000",
      cus_country: "Bangladesh",
      cus_phone: "01700000000",
    });

    // Log only non-sensitive gateway diagnostics. Never log credentials,
    // customer details, session keys, or the full checkout URL.
    console.info("[SSLCOMMERZ] Init response:", {
      status: session?.status ?? null,
      failedreason: session?.failedreason ?? null,
      hasGatewayPageURL: Boolean(session?.GatewayPageURL),
      responseKeys: session && typeof session === "object" ? Object.keys(session) : [],
    });

    if (!session?.GatewayPageURL) {
      throw new Error(
        session?.failedreason
          ? `SSLCommerz rejected checkout initialization: ${String(session.failedreason)}`
          : "Payment gateway did not return a checkout URL."
      );
    }

    funding.paymentSessionId = String(session.sessionkey || "");
    await funding.save();

    return res.status(200).json({
      success: true,
      data: { checkoutUrl: session.GatewayPageURL, fundingId: funding._id },
    });
  } catch (error) {
    if (tranId) {
      await Funding.updateOne(
        { transactionId: tranId, paymentStatus: "pending" },
        { $set: { paymentStatus: "failed" } }
      ).catch(() => undefined);
    }
    console.error("Create funding session error:", error);
    const message = error instanceof Error && error.message.includes("not configured")
      ? "SSLCommerz credentials are not configured on the server."
      : "Unable to start payment. Please try again.";
    return res.status(503).json({ success: false, message });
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

export const fundingSuccess = async (req: Request, res: Response) => {
  try {
    const result = await verifyAndRecordPayment(req);
    const payment = result.ok ? "success" : "unverified";
    return res.redirect(`${frontend()}/funding?payment=${payment}`);
  } catch (error) {
    console.error("Funding verification error:", error);
    return res.redirect(`${frontend()}/funding?payment=error`);
  }
};

export const fundingIpn = async (req: Request, res: Response) => {
  try {
    const result = await verifyAndRecordPayment(req);
    if (!result.ok) {
      return res.status(400).json({ success: false, message: "IPN payment could not be verified.", reason: result.reason });
    }
    return res.status(200).json({ success: true, message: "Payment notification verified." });
  } catch (error) {
    console.error("Funding IPN verification error:", error);
    return res.status(500).json({ success: false, message: "Unable to process payment notification." });
  }
};

export const fundingFailure = (_req: Request, res: Response) => {
  // A browser failure/cancel callback is not trusted as proof of payment state.
  // Keep the record pending; only a verified SSLCommerz success/IPN marks it paid.
  return res.redirect(`${frontend()}/funding?payment=failed`);
};
