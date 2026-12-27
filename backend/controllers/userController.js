import User from "../models/userModel.js";
import sendToken from "../utils/jwtToken.js";
import sendMail from "../utils/sendMail.js";
import crypto from "crypto";

export const registerUser = async (req, res) => {
  try {
  const { name, email, password, profile } = req.body;
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ success: false, message: "Enter a name, valid email, and password of at least 8 characters" });
  }

  const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      profile: profile && typeof profile === "object"
        ? { public_id: String(profile.public_id || "").slice(0, 255), url: String(profile.url || "") }
        : undefined,
    });

    sendToken(user, 201, res);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to register account",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    const isPasswordMatched = await user.comparePassword(password);

    if (!isPasswordMatched) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    sendToken(user, 200, res);
  } catch (error) {
    return res.status(500).json({
      success: false,
    message: "Unable to sign in",
    });
  }
};

export const logoutUser = async (req, res) => {
  try {
    res.cookie("token", null, {
      expires: new Date(Date.now()),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    if (req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ success: false, message: "You may only update your own account" });
    }
    const updates = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) {
      updates.name = req.body.name.trim();
    }
    if (req.body.profile && typeof req.body.profile.url === "string") {
      updates.profile = {
        public_id: String(req.body.profile.public_id || "").slice(0, 255),
        url: req.body.profile.url,
      };
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "Provide a valid name or profile image" });
    }
    let user = await User.findById(req.params.id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password -resetPasswordToken -resetPasswordExpire");

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to update account" });
  }
};

export const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account" });
    }
    let user = await User.findById(req.params.id);
    if (!user) {
      return res.status(400).json({
        sucess: false,
        message: "User not found",
      });
    }
    if (user.role === "superAdmin") {
      return res.status(403).json({ success: false, message: "Super Admin accounts cannot be deleted here" });
    }
    user = await User.findByIdAndDelete(req.params.id);
    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    if (req.user._id.toString() !== req.params.id && req.user.role !== "admin" && req.user.role !== "superAdmin") {
      return res.status(403).json({ success: false, message: "You may only view your own account" });
    }
    const user = await User.findById(req.params.id).select("-password -resetPasswordToken -resetPasswordExpire");
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};

export const resetPasswordRequest = async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address" });
    }

    const user = await User.findOne({ email });
    if (user) {
      const resetToken = user.getResetPasswordToken();
      await user.save({ validateBeforeSave: false });

      const url = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password/${resetToken}`;
      const message = `Click on the link to reset your password ${url}`;

      await sendMail(user.email, "Reset Password", message);
    }
    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, password reset instructions have been sent.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to send password reset instructions",
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const resetPasswordToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    })

    if(!user){
      return res.status(400).json({
        success: false,
        message: "Reset password token is invalid or has expired",
      });
    }

    const { newPassword, confirmNewPassword } = req.body;
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword !== confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords must match and contain at least 8 characters",
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();
    sendToken(user, 200, res);

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });
  }
};

export const updatePassword = async (req, res) => {
  try{
    if (req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ success: false, message: "You may only change your own password" });
    }
    const user = await User.findById(req.params.id);
    if(!user){
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    const { oldPassword, newPassword, confirmNewPassword } = req.body;
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword !== confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords must match and contain at least 8 characters",
      });
    }

    const isMatch = await user.comparePassword(oldPassword);
    if(!isMatch){
      return res.status(400).json({
        success: false,
        message: "Old password is incorrect",
      })
    }

    user.password = newPassword;
    await user.save();
    sendToken(user, 200, res);
  }

  catch (error) {
    console.log(error)
    return res.status(500).json({
      success: false,
      error
    })
  }
}