import { Request, Response } from "express";
import User from "../users/user.model";
import { hashPassword } from "../../utils/password";

export const registerUser = async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      bloodGroup,
      district,
      upazila,
      password,
      confirm_password,
      avatar,
    } = req.body;

    // Check required fields
    if (
      !name ||
      !email ||
      !bloodGroup ||
      !district ||
      !upazila ||
      !password ||
      !confirm_password
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided.",
      });
    }

    // Check password match
    if (password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const newUser = await User.create({
      name,
      email,
      avatar: avatar || "",
      bloodGroup,
      district,
      upazila,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful!",
      data: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        bloodGroup: newUser.bloodGroup,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};