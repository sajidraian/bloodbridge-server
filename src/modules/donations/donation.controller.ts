import { Request, Response } from "express";
import Donation from "./donation.model";
import User from "../users/user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

// 1. Create Donation Request
export const createDonationRequest = async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== "donor") {
      return res.status(403).json({ success: false, message: "Only donors can create donation requests." });
    }
    const {
      recipientName, recipientDistrict, recipientUpazila, hospitalName,
      fullAddress, bloodGroup, donationDate, donationTime, requestMessage,
    } = req.body;
    const user = await User.findById(req.user.id);
    if (!user || user.status !== "active") {
      return res.status(403).json({ success: false, message: "Your account cannot create donation requests." });
    }
    const requiredValues = [recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime];
    if (requiredValues.some((value) => typeof value !== "string" || !value.trim())) {
      return res.status(400).json({ success: false, message: "Please provide all required fields." });
    }
    const normalizedBloodGroup = bloodGroup.trim().toUpperCase();
    const validBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    if (!validBloodGroups.includes(normalizedBloodGroup)) {
      return res.status(400).json({ success: false, message: "Please select a valid blood group." });
    }
    const parsedDonationDate = new Date(donationDate);
    if (Number.isNaN(parsedDonationDate.getTime())) {
      return res.status(400).json({ success: false, message: "Please provide a valid donation date." });
    }
    if (requestMessage !== undefined && typeof requestMessage !== "string") {
      return res.status(400).json({ success: false, message: "Request message must be text." });
    }
    const donation = await Donation.create({
      requester: user._id, requesterName: user.name, requesterEmail: user.email,
      recipientName: recipientName.trim(), recipientDistrict: recipientDistrict.trim(),
      recipientUpazila: recipientUpazila.trim(), hospitalName: hospitalName.trim(),
      fullAddress: fullAddress.trim(), bloodGroup: normalizedBloodGroup,
      donationDate: parsedDonationDate, donationTime: donationTime.trim(),
      requestMessage: typeof requestMessage === "string" ? requestMessage.trim().slice(0, 1000) : "",
    });
    return res.status(201).json({ success: true, message: "Donation request created successfully.", data: donation });
  } catch (error) {
    console.error("Create donation error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

// 2. Get My Donation Requests
export const getMyDonationRequests = async (req: AuthRequest, res: Response) => {
  try {
    const donations = await Donation.find({ requester: req.user?.id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, message: "Your donation requests retrieved successfully.", data: donations });
  } catch (error) {
    console.error("Get my donations error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

// 3. Get Public Pending Requests
export const getPendingDonationRequests = async (_req: Request, res: Response) => {
  try {
    const donations = await Donation.find({ status: "pending" })
      .select("recipientName recipientDistrict recipientUpazila hospitalName bloodGroup donationDate donationTime status createdAt")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, message: "Pending donation requests retrieved successfully.", data: donations });
  } catch (error) {
    console.error("Get pending donations error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

// 4. Get Donation Details (authenticated route; includes private contact details)
export const getDonationById = async (req: AuthRequest, res: Response) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: "Donation request not found." });
    const userId = req.user?.id;
    const isRequester = donation.requester.toString() === userId;
    const isAssignedDonor = donation.donor?.toString() === userId;
    const isStaff = req.user?.role === "admin" || req.user?.role === "volunteer";
    const isEligibleDonor = req.user?.role === "donor" && donation.status === "pending" && !isRequester;

    if (!isRequester && !isAssignedDonor && !isStaff && !isEligibleDonor) {
      return res.status(403).json({ success: false, message: "Private contact details are available only to the requester, assigned donor, or staff." });
    }

    // Let an eligible donor view a pending request so they can decide whether to accept it,
    // but never expose the requester's private contact information before assignment.
    if (isEligibleDonor) {
      const publicDetails = donation.toObject();
      publicDetails.requesterEmail = "";
      publicDetails.fullAddress = "Available after accepting the request";
      publicDetails.donorEmail = undefined;
      return res.status(200).json({
        success: true,
        message: "Public donation request details retrieved successfully.",
        data: publicDetails,
      });
    }

    return res.status(200).json({ success: true, message: "Donation details retrieved successfully.", data: donation });
  } catch (error) {
    console.error("Get donation details error:", error);
    return res.status(400).json({ success: false, message: "Invalid request or internal server error." });
  }
};

export const updateDonationRequest = async (req: AuthRequest, res: Response) => {
  try {
    // Volunteers may only update donation status in the staff management page.
    // They must never edit request details, including requests they created
    // before their account role was changed.
    if (req.user?.role === "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteers are only allowed to update donation request status.",
      });
    }

    const allowedFields = ["recipientName", "recipientDistrict", "recipientUpazila", "hospitalName", "fullAddress", "bloodGroup", "donationDate", "donationTime", "requestMessage"] as const;
    const updates: Record<string, string> = {};
    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        if (typeof req.body[field] !== "string") {
          return res.status(400).json({ success: false, message: `Invalid ${field} value.` });
        }
        updates[field] = req.body[field].trim();
      }
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "Provide at least one field to update." });
    }
    const requiredFields = ["recipientName", "recipientDistrict", "recipientUpazila", "hospitalName", "fullAddress", "bloodGroup", "donationDate", "donationTime"];
    if (requiredFields.some((field) => field in updates && !updates[field])) {
      return res.status(400).json({ success: false, message: "Required donation request fields cannot be empty." });
    }
    const isAdmin = req.user?.role === "admin";
    const ownershipFilter = isAdmin ? {} : { requester: req.user?.id };
    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, ...ownershipFilter, status: "pending" },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!donation) {
      const exists = await Donation.exists({ _id: req.params.id });
      if (!exists) return res.status(404).json({ success: false, message: "Donation request not found." });
      const owned = await Donation.exists({ _id: req.params.id, requester: req.user?.id });
      if (!isAdmin && !owned) return res.status(403).json({ success: false, message: "You can only update your own requests." });
      return res.status(409).json({ success: false, message: "Only pending requests can be edited." });
    }
    return res.status(200).json({ success: true, message: "Donation request updated successfully.", data: donation });
  } catch (error) {
    console.error("Update donation error:", error);
    return res.status(400).json({ success: false, message: "Invalid donation request data." });
  }
};

export const deleteDonationRequest = async (req: AuthRequest, res: Response) => {
  try {
    // Volunteers have read-only access to request details and cannot delete
    // requests, even if they were the requester before becoming a volunteer.
    if (req.user?.role === "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteers are not allowed to delete donation requests.",
      });
    }

    const isAdmin = req.user?.role === "admin";
    const ownershipFilter = isAdmin ? {} : { requester: req.user?.id };
    const donation = await Donation.findOneAndDelete({
      _id: req.params.id,
      ...ownershipFilter,
      status: "pending",
    });
    if (donation) {
      return res.status(200).json({ success: true, message: "Donation request deleted successfully." });
    }
    const exists = await Donation.exists({ _id: req.params.id });
    if (!exists) return res.status(404).json({ success: false, message: "Donation request not found." });
    const owned = await Donation.exists({ _id: req.params.id, requester: req.user?.id });
    if (!isAdmin && !owned) return res.status(403).json({ success: false, message: "You can only delete your own requests." });
    return res.status(409).json({ success: false, message: "Only pending requests can be deleted." });
  } catch (error) {
    console.error("Delete donation error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

export const acceptDonationRequest = async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== "donor") {
      return res.status(403).json({ success: false, message: "Only donor accounts can accept donation requests." });
    }
    const user = await User.findById(req.user.id);
    if (!user || user.status !== "active") {
      return res.status(403).json({ success: false, message: "Your account cannot accept donation requests." });
    }
    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, status: "pending", requester: { $ne: user._id } },
      { $set: { status: "inprogress", donor: user._id, donorName: user.name, donorEmail: user.email } },
      { new: true, runValidators: true }
    );
    if (!donation) {
      const exists = await Donation.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        success: false,
        message: exists ? "This request is no longer available or belongs to you." : "Donation request not found.",
      });
    }
    return res.status(200).json({ success: true, message: "You have accepted this donation request.", data: donation });
  } catch (error) {
    console.error("Accept donation error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

export const updateDonationStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (!["done", "canceled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status." });
    }
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: "Donation request not found." });
    if (donation.status !== "inprogress") {
      return res.status(400).json({ success: false, message: "Only in-progress requests can be completed or canceled." });
    }

    const isRequester = donation.requester.toString() === req.user?.id;
    const isAssignedDonor = donation.donor?.toString() === req.user?.id;
    const isStaff = req.user?.role === "admin" || req.user?.role === "volunteer";
    const allowed = isStaff || (status === "canceled" && isRequester) || (status === "done" && isAssignedDonor);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: status === "done"
          ? "Only the assigned donor or staff can mark this request as completed."
          : "Only the requester or staff can cancel this request.",
      });
    }

    const updated = await Donation.findOneAndUpdate(
      { _id: donation._id, status: "inprogress" },
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(409).json({ success: false, message: "This request status was already changed." });
    return res.status(200).json({ success: true, message: `Donation request ${status} successfully.`, data: updated });
  } catch (error) {
    console.error("Update status error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};

export const getAllDonationRequests = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.query;
    const filter: Record<string, string> = {};
    if (["pending", "inprogress", "done", "canceled"].includes(String(status))) filter.status = String(status);
    const donations = await Donation.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, total: donations.length, data: donations });
  } catch (error) {
    console.error("Get all donations error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};
