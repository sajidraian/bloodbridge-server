import { Request, Response } from "express";
import Donation from "./donation.model";
import User from "../users/user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

// 1. Create Donation Request
export const createDonationRequest = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const {
      recipientName,
      recipientDistrict,
      recipientUpazila,
      hospitalName,
      fullAddress,
      bloodGroup,
      donationDate,
      donationTime,
      requestMessage,
    } = req.body;

    // Find logged-in user
    const user = await User.findById(req.user?.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Check blocked user
    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Blocked users cannot create donation requests.",
      });
    }

    // Validate required fields
    if (
      !recipientName ||
      !recipientDistrict ||
      !recipientUpazila ||
      !hospitalName ||
      !fullAddress ||
      !bloodGroup ||
      !donationDate ||
      !donationTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // Create request
    const donation = await Donation.create({
      requester: user._id,
      requesterName: user.name,
      requesterEmail: user.email,
      recipientName,
      recipientDistrict,
      recipientUpazila,
      hospitalName,
      fullAddress,
      bloodGroup,
      donationDate,
      donationTime,
      requestMessage,
    });

    return res.status(201).json({
      success: true,
      message: "Donation request created successfully.",
      data: donation,
    });
  } catch (error) {
    console.error("Create donation error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 2. Get My Donation Requests
export const getMyDonationRequests = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const donations = await Donation.find({
      requester: req.user?.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Your donation requests retrieved successfully.",
      data: donations,
    });
  } catch (error) {
    console.error("Get my donations error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 3. Get Public Pending Requests
export const getPendingDonationRequests = async (
  req: Request,
  res: Response
) => {
  try {
    const donations = await Donation.find({
      status: "pending",
    })
      .select(
        "recipientName recipientDistrict recipientUpazila hospitalName bloodGroup donationDate donationTime status createdAt"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Pending donation requests retrieved successfully.",
      data: donations,
    });
  } catch (error) {
    console.error("Get pending donations error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// 4. Get Donation Details
export const getDonationById = async (
  req: Request,
  res: Response
) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donation details retrieved successfully.",
      data: donation,
    });
  } catch (error) {
    console.error("Get donation details error:", error);

    return res.status(500).json({
      success: false,
      message: "Invalid request or internal server error.",
    });
  }
};
export const updateDonationRequest = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found.",
      });
    }

    if (donation.requester.toString() !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own requests.",
      });
    }

    if (donation.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be edited.",
      });
    }

    const allowedFields = [
      "recipientName",
      "recipientDistrict",
      "recipientUpazila",
      "hospitalName",
      "fullAddress",
      "bloodGroup",
      "donationDate",
      "donationTime",
      "requestMessage",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        (donation as any)[field] = req.body[field];
      }
    });

    await donation.save();

    return res.status(200).json({
      success: true,
      message: "Donation request updated successfully.",
      data: donation,
    });
  } catch (error) {
    console.error("Update donation error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
export const deleteDonationRequest = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found.",
      });
    }

    if (donation.requester.toString() !== req.user?.id) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own requests.",
      });
    }

    if (donation.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be deleted.",
      });
    }

    await donation.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Donation request deleted successfully.",
    });
  } catch (error) {
    console.error("Delete donation error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
export const acceptDonationRequest = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const user = await User.findById(req.user?.id);

    if (!user || user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account cannot accept donation requests.",
      });
    }

    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found.",
      });
    }

    if (donation.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request is no longer available.",
      });
    }

    if (donation.requester.toString() === user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot accept your own donation request.",
      });
    }

    donation.status = "inprogress";
    donation.donor = user._id as any;
    donation.donorName = user.name;
    donation.donorEmail = user.email;

    await donation.save();

    return res.status(200).json({
      success: true,
      message: "You have accepted this donation request.",
      data: donation,
    });
  } catch (error) {
    console.error("Accept donation error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
export const updateDonationStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { status } = req.body;

    if (!["done", "canceled"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status.",
      });
    }

    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation request not found.",
      });
    }

    const isRequester =
      donation.requester.toString() === req.user?.id;

    const isStaff =
      req.user?.role === "admin" ||
      req.user?.role === "volunteer";

    if (!isRequester && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this request.",
      });
    }

    if (donation.status !== "inprogress") {
      return res.status(400).json({
        success: false,
        message: "Only in-progress requests can be completed or canceled.",
      });
    }

    donation.status = status;
    await donation.save();

    return res.status(200).json({
      success: true,
      message: `Donation request ${status} successfully.`,
      data: donation,
    });
  } catch (error) {
    console.error("Update status error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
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
