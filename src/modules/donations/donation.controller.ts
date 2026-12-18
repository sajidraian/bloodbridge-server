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