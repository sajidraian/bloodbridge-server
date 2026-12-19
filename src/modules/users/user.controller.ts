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
    const { name, avatar, bloodGroup, district, upazila } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user?.id,
      {
        name,
        avatar,
        bloodGroup,
        district,
        upazila,
      },
      {
        new: true,
        runValidators: true,
      }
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
    if (bloodGroup) filter.bloodGroup = String(bloodGroup);
    if (district) filter.district = new RegExp(String(district).replace(/[.*+?^${}()|[\]\\]/g, "\\if (district) filter.district = String(district);"), "i");
    if (upazila) filter.upazila = new RegExp(String(upazila).replace(/[.*+?^${}()|[\]\\]/g, "\\if (upazila) filter.upazila = String(upazila);"), "i");
    if (!bloodGroup && !district && !upazila) return res.status(400).json({ success: false, message: "Choose at least one search filter." });
    const donors = await User.find(filter).select("name avatar bloodGroup district upazila").sort({ name: 1 }).limit(100);
    return res.status(200).json({ success: true, total: donors.length, data: donors });
  } catch (error) {
    console.error("Search donors error:", error);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
};
