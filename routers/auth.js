const router = require("express").Router();
const authController = require("../controller/auth.js");
const { authenticate } = require("../middleware/auth.js");
const { authValidation, validate } = require("../validation/auth.js");
const {
  authLimiter,
  passwordResetLimiter,
} = require("../middleware/rateLimiter.js");

// Public routes
router.post(
  "/register",
  authLimiter,
  validate(authValidation.register),
  authController.register
);
router.post(
  "/login",
  authLimiter,
  validate(authValidation.login),
  authController.login
);
router.post(
  "/refresh-token",
  validate(authValidation.refreshToken),
  authController.refreshToken
);
router.get(
  "/verify-email/:token",
  validate(authValidation.verifyEmail),
  authController.verifyEmail
);
router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(authValidation.forgotPassword),
  authController.forgotPassword
);
router.post(
  "/reset-password",
  passwordResetLimiter,
  validate(authValidation.resetPassword),
  authController.resetPassword
);

// Protected routes
router.post("/logout", authenticate, authController.logout);
router.post(
  "/change-password",
  authenticate,
  validate(authValidation.changePassword),
  authController.changePassword
);

module.exports = router;
