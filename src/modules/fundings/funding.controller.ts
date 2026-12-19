import { Request, Response } from "express";
import Funding from "./funding.model";
import User from "../users/user.model";
import sslcommerz from "../../config/sslcommerz";
import { AuthRequest } from "../../middlewares/auth.middleware";

const frontend = () => process.env.FRONTEND_URL || "http://localhost:3000";

export const createFundingSession = async (req: AuthRequest, res: Response) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 10 || amount > 500000) {
      return res.status(400).json({ success: false, message: "Enter an amount between ৳10 and ৳500,000." });
    }
    const user = await User.findById(req.user?.id);
    if (!user || user.status !== "active") return res.status(403).json({ success: false, message: "An active account is required." });
    const tranId = `BB-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const funding = await Funding.create({ user: user._id, userName: user.name, userEmail: user.email, amount, currency: "BDT", paymentStatus: "pending", paymentGateway: "sslcommerz", transactionId: tranId });
    const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
    const session = await sslcommerz.init({
      total_amount: amount, currency: "BDT", tran_id: tranId,
      success_url: `${base}/api/funding/success`,
      fail_url: `${base}/api/funding/fail`,
      cancel_url: `${base}/api/funding/cancel`,
      ipn_url: `${base}/api/funding/ipn`,
      shipping_method: "NO", product_name: "BloodBridge Community Funding",
      product_category: "Donation", product_profile: "non-physical-goods",
      cus_name: user.name, cus_email: user.email, cus_add1: user.district,
      cus_city: user.district, cus_postcode: "0000", cus_country: "Bangladesh",
      cus_phone: "01700000000", ship_name: user.name, ship_add1: user.district,
      ship_city: user.district, ship_postcode: "0000", ship_country: "Bangladesh"
    });
    if (!session?.GatewayPageURL) throw new Error("Payment gateway did not return a checkout URL.");
    funding.paymentSessionId = String(session.sessionkey || "");
    await funding.save();
    return res.status(200).json({ success: true, data: { checkoutUrl: session.GatewayPageURL, fundingId: funding._id } });
  } catch (error) {
    console.error("Create funding session error:", error);
    return res.status(500).json({ success: false, message: "Unable to start payment. Please try again." });
  }
};

export const getFundingHistory = async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await Funding.find({ paymentStatus: "paid" }).select("userName amount currency paidAt createdAt").sort({ createdAt: -1 }).limit(200);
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
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load your funding history." });
  }
};

export const fundingSuccess = async (req: Request, res: Response) => {
  try {
    const valId = String(req.body.val_id || "");
    const tranId = String(req.body.tran_id || "");
    if (!valId || !tranId) return res.redirect(`${frontend()}/funding?payment=invalid`);
    const verified = await sslcommerz.validate({ val_id: valId });
    const funding = await Funding.findOne({ transactionId: tranId, paymentStatus: "pending" });
    if (!funding || verified?.status !== "VALID" || Number(verified?.amount) !== funding.amount || verified?.tran_id !== tranId) {
      return res.redirect(`${frontend()}/funding?payment=unverified`);
    }
    funding.paymentStatus = "paid";
    funding.paidAt = new Date();
    await funding.save();
    return res.redirect(`${frontend()}/funding?payment=success`);
  } catch (error) {
    console.error("Funding verification error:", error);
    return res.redirect(`${frontend()}/funding?payment=error`);
  }
};

export const fundingFailure = async (req: Request, res: Response) => {
  const tranId = String(req.body.tran_id || "");
  if (tranId) await Funding.updateOne({ transactionId: tranId, paymentStatus: "pending" }, { $set: { paymentStatus: "failed" } });
  return res.redirect(`${frontend()}/funding?payment=failed`);
};
