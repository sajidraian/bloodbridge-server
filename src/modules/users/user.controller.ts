import { Response } from "express";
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