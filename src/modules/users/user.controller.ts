import { Request, Response } from "express";
import User from "./user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

// Get logged-in user's profile
export const getMyProfile = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const user = await User.findById(req.user?.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      data: user,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Update logged-in user's profile
export const updateMyProfile = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const allowedFields = ["name", "avatar", "bloodGroup", "district", "upazila"] as const;
    const updates: Record<string, string> = {};
    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        const value = req.body[field];
        if (typeof value !== "string") {
          return res.status(400).json({ success: false, message: `Invalid ${field} value.` });
        }
        updates[field] = value.trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No valid profile fields provided." });
    }
    if ("name" in updates && !updates.name) {
      return res.status(400).json({ success: false, message: "Name cannot be empty." });
    }
    if ("avatar" in updates && updates.avatar) {
      try {
        const avatarUrl = new URL(updates.avatar);
        if (avatarUrl.protocol !== "https:" || avatarUrl.hostname !== "i.ibb.co") {
          return res.status(400).json({
            success: false,
            message: "Please upload your profile avatar through ImgBB.",
          });
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid ImgBB avatar URL.",
        });
      }
    }
    if ("district" in updates && !updates.district) {
      return res.status(400).json({ success: false, message: "District cannot be empty." });
    }
    if ("upazila" in updates && !updates.upazila) {
      return res.status(400).json({ success: false, message: "Upazila cannot be empty." });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user?.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Public donor search. Only minimal public profile fields are returned.
export const searchDonors = async (req: Request, res: Response) => {
  try {
    const { bloodGroup, district, upazila } = req.query;
    const filter: Record<string, any> = { role: "donor", status: "active" };
    const escapeRegex = (value: string) => value.replace(/[.*+?^$|(){}[\]\\]/g, "\\$&");
    if (bloodGroup) filter.bloodGroup = String(bloodGroup);
    if (district) filter.district = new RegExp(escapeRegex(String(district)), "i");
    if (upazila) filter.upazila = new RegExp(escapeRegex(String(upazila)), "i");
    if (!bloodGroup && !district && !upazila) {
      return res.status(400).json({ success: false, message: "Choose at least one search filter." });
    }
    const donors = await User.find(filter)
      .select("name avatar bloodGroup district upazila")
      .sort({ name: 1 })
      .limit(100);
    return res.status(200).json({ success: true, total: donors.length, data: donors });
  } catch (error) {
    console.error("Search donors error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};
