import { Request, Response } from "express";
import User from "../users/user.model";
import { hashPassword } from "../../utils/password";
import jwt from "jsonwebtoken";
import { comparePassword } from "../../utils/password";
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
      !confirm_password ||
      typeof avatar !== "string" ||
      !avatar.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields, including an uploaded avatar, must be provided.",
      });
    }

    // Registration avatars must be direct HTTPS image URLs returned by ImgBB.
    try {
      const avatarUrl = new URL(avatar);
      if (avatarUrl.protocol !== "https:" || avatarUrl.hostname !== "i.ibb.co") {
        return res.status(400).json({
          success: false,
          message: "Please upload your avatar through the ImgBB upload field.",
        });
      }
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid ImgBB avatar URL.",
      });
    }

    // Check password match
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters.",
      });
    }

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
      email: email.trim().toLowerCase(),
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
export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find user and include password
    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check account status
    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    // Compare password
    const isPasswordMatched = await comparePassword(
      password,
      user.password
    );

    if (!isPasswordMatched) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check JWT secret
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};