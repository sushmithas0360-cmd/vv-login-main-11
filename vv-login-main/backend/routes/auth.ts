import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import type { ApiResponse, LoginBody, SignupBody, UpdateProfileBody } from "../../shared/types";

const router = Router();

router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      const { name, email, dept, password } = req.body;

      if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      const hashedPassword = await Bun.password.hash(password);
      const user = await User.create({ name, email, dept, password: hashedPassword });

      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          dept: user.dept,
          usn: user.usn,
        },
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      res.json({
        message: `Welcome back, ${user.name}!`,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          dept: user.dept,
          usn: user.usn,
        },
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

router.put(
  "/profile",
  async (req: Request<{}, ApiResponse, Partial<UpdateProfileBody>>, res: Response<ApiResponse>) => {
    try {
      const { id, currentPassword, name, email, dept, usn, newPassword } = req.body;

      if (!id || !currentPassword || !name?.trim() || !email?.trim() || !dept?.trim()) {
        res.status(400).json({ message: "Please fill in all required fields." });
        return;
      }
      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ message: "Invalid profile." });
        return;
      }
      if (newPassword && newPassword.length < 6) {
        res.status(400).json({ message: "New password must be at least 6 characters." });
        return;
      }

      const user = await User.findById(id);
      if (!user) {
        res.status(404).json({ message: "Profile not found." });
        return;
      }

      const isMatch = await Bun.password.verify(currentPassword, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Current password is incorrect." });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }
      const normalizedUsn = usn?.trim().toUpperCase();
      const emailInUse = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (emailInUse) {
        res.status(409).json({ message: "This email is already in use." });
        return;
      }

      if (normalizedUsn) {
        const usnInUse = await User.findOne({
          usn: normalizedUsn,
          _id: { $ne: user._id },
        });
        if (usnInUse) {
          res.status(409).json({ message: "This USN is already in use." });
          return;
        }
      }

      user.name = name.trim();
      user.email = normalizedEmail;
      user.dept = dept.trim().toUpperCase();
      user.usn = normalizedUsn || undefined;
      if (newPassword) {
        user.password = await Bun.password.hash(newPassword);
      }
      await user.save();

      res.json({
        message: "Profile updated successfully.",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          dept: user.dept,
          usn: user.usn,
        },
      });
    } catch (err) {
      if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
        res.status(409).json({ message: "This email or USN is already in use." });
        return;
      }
      console.error("Profile update error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
