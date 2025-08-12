const bcrypt = require("bcrypt");
const crypto = require("crypto");
const prisma = require("../models");
const { generateTokens, verifyToken } = require("../config/jwt");
const { sendEmail } = require("../config/email");
const { createResponse, createError } = require("../helper/responseHelper");

class AuthController {
  // User Registration
  async register(req, res, next) {
    try {
      const { email, password, firstName, lastName } = req.body;

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return res.status(400).json(createError("User already exists"));
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Generate email verification token
      const emailVerifyToken = crypto.randomBytes(32).toString("hex");

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          emailVerifyToken,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isEmailVerified: true,
        },
      });

      // Send verification email
      await sendEmail({
        to: email,
        subject: "Verify Your Email",
        template: "verification",
        data: {
          firstName: firstName || "User",
          verificationLink: `${process.env.FRONTEND_URL}/verify-email?token=${emailVerifyToken}`,
        },
      });

      res
        .status(201)
        .json(
          createResponse(
            "Registration successful. Please check your email for verification.",
            { user }
          )
        );
    } catch (error) {
      next(error);
    }
  }

  // User Login
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const userAgent = req.headers["user-agent"];
      const ipAddress = req.ip;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        return res.status(401).json(createError("Invalid credentials"));
      }

      // Check if account is locked
      if (user.lockUntil && user.lockUntil > new Date()) {
        return res
          .status(423)
          .json(createError("Account temporarily locked. Try again later."));
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        // Increment login attempts
        await prisma.user.update({
          where: { id: user.id },
          data: {
            loginAttempts: user.loginAttempts + 1,
            lockUntil:
              user.loginAttempts >= 4
                ? new Date(Date.now() + 30 * 60 * 1000) // Lock for 30 minutes
                : null,
          },
        });

        return res.status(401).json(createError("Invalid credentials"));
      }

      // Check if email is verified
      if (!user.isEmailVerified) {
        return res
          .status(401)
          .json(createError("Please verify your email first"));
      }

      // Check if account is active
      if (!user.isActive) {
        return res.status(401).json(createError("Account is deactivated"));
      }

      // Generate tokens
      const { accessToken, refreshToken } = generateTokens({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // Create session
      await prisma.session.create({
        data: {
          userId: user.id,
          token: refreshToken,
          userAgent,
          ipAddress,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: {
          refreshToken,
          lastLogin: new Date(),
          loginAttempts: 0,
          lockUntil: null,
        },
      });

      // Remove sensitive data
      delete user.password;
      delete user.refreshToken;
      delete user.emailVerifyToken;

      res.status(200).json(
        createResponse("Login successful", {
          user,
          accessToken,
          refreshToken,
        })
      );
    } catch (error) {
      next(error);
    }
  }

  // Refresh Token
  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(401).json(createError("Refresh token required"));
      }

      // Verify refresh token
      const decoded = verifyToken(refreshToken, true);

      // Find user and validate token
      const user = await prisma.user.findFirst({
        where: {
          id: decoded.id,
          refreshToken,
        },
      });

      if (!user) {
        return res.status(401).json(createError("Invalid refresh token"));
      }

      // Check session validity
      const session = await prisma.session.findFirst({
        where: {
          userId: user.id,
          token: refreshToken,
          isValid: true,
          expiresAt: { gt: new Date() },
        },
      });

      if (!session) {
        return res.status(401).json(createError("Session expired"));
      }

      // Generate new tokens
      const tokens = generateTokens({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // Update session
      await prisma.session.update({
        where: { id: session.id },
        data: {
          token: tokens.refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      res.status(200).json(createResponse("Token refreshed", tokens));
    } catch (error) {
      next(error);
    }
  }

  // Logout
  async logout(req, res, next) {
    try {
      const userId = req.user.id;
      const { refreshToken } = req.body;

      // Invalidate session
      if (refreshToken) {
        await prisma.session.updateMany({
          where: {
            userId,
            token: refreshToken,
          },
          data: { isValid: false },
        });
      }

      // Clear refresh token
      await prisma.user.update({
        where: { id: userId },
        data: { refreshToken: null },
      });

      res.status(200).json(createResponse("Logout successful"));
    } catch (error) {
      next(error);
    }
  }

  // Verify Email
  async verifyEmail(req, res, next) {
    try {
      const { token } = req.params;

      const user = await prisma.user.findFirst({
        where: { emailVerifyToken: token },
      });

      if (!user) {
        return res.status(400).json(createError("Invalid or expired token"));
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          emailVerifyToken: null,
        },
      });

      res.status(200).json(createResponse("Email verified successfully"));
    } catch (error) {
      next(error);
    }
  }

  // Forgot Password
  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        // Don't reveal if user exists
        return res
          .status(200)
          .json(
            createResponse("If the email exists, a reset link has been sent")
          );
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: hashedToken,
          passwordResetExpires: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        },
      });

      // Send reset email
      await sendEmail({
        to: email,
        subject: "Password Reset Request",
        template: "reset-password",
        data: {
          firstName: user.firstName || "User",
          resetLink: `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`,
        },
      });

      res
        .status(200)
        .json(
          createResponse("If the email exists, a reset link has been sent")
        );
    } catch (error) {
      next(error);
    }
  }

  // Reset Password
  async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;

      const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

      const user = await prisma.user.findFirst({
        where: {
          passwordResetToken: hashedToken,
          passwordResetExpires: { gt: new Date() },
        },
      });

      if (!user) {
        return res.status(400).json(createError("Invalid or expired token"));
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpires: null,
          refreshToken: null, // Invalidate all sessions
        },
      });

      // Invalidate all sessions
      await prisma.session.updateMany({
        where: { userId: user.id },
        data: { isValid: false },
      });

      res.status(200).json(createResponse("Password reset successful"));
    } catch (error) {
      next(error);
    }
  }

  // Change Password
  async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { oldPassword, newPassword } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      // Verify old password
      const isPasswordValid = await bcrypt.compare(oldPassword, user.password);

      if (!isPasswordValid) {
        return res
          .status(401)
          .json(createError("Current password is incorrect"));
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      res.status(200).json(createResponse("Password changed successfully"));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
