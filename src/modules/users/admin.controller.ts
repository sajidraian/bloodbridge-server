import { Response } from "express";
import User from "./user.model";
import { AuthRequest } from "../../middlewares/auth.middleware";

// Get all users
export const getAllUsers = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { status } = req.query;

    const filter: Record<string, string> = {};

    if (status === "active" || status === "blocked") {
      filter.status = status;
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Block or unblock user
export const updateUserStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { status } = req.body;

    if (!["active", "blocked"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user status.",
      });
    }

    if (req.params.id === req.user?.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own account status.",
      });
    }

    const target = await User.findById(req.params.id).select("role status");
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (target.role === "admin" && status === "blocked" && target.status !== "blocked") {
      const activeAdmins = await User.countDocuments({ role: "admin", status: "active" });
      if (activeAdmins <= 1) {
        return res.status(409).json({ success: false, message: "The last active admin cannot be blocked." });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User ${status} successfully.`,
      data: user,
    });
  } catch (error) {
    console.error("Update user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Change user role
export const updateUserRole = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { role } = req.body;

    if (!["donor", "admin", "volunteer"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    if (req.params.id === req.user?.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const target = await User.findById(req.params.id).select("role status");
    if (!target) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (target.role === "admin" && role !== "admin" && target.status === "active") {
      const activeAdmins = await User.countDocuments({ role: "admin", status: "active" });
      if (activeAdmins <= 1) {
        return res.status(409).json({ success: false, message: "The last active admin cannot be demoted." });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: user,
    });
  } catch (error) {
    console.error("Update user role error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};