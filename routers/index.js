const router = require("express").Router();
const authRoutes = require("./auth.js");
const userRoutes = require("./user.js");

// Mount routes
router.use("/auth", authRoutes);
router.use("/user", userRoutes);

// API documentation endpoint
router.get("/", (req, res) => {
  res.json({
    message: "API is running",
    version: "1.0.0",
    endpoints: {
      auth: {
        register: "POST /api/auth/register",
        login: "POST /api/auth/login",
        logout: "POST /api/auth/logout",
        refreshToken: "POST /api/auth/refresh-token",
        verifyEmail: "GET /api/auth/verify-email/:token",
        forgotPassword: "POST /api/auth/forgot-password",
        resetPassword: "POST /api/auth/reset-password",
        changePassword: "POST /api/auth/change-password",
      },
      user: {
        profile: "GET /api/user/profile",
        updateProfile: "PUT /api/user/profile",
        deleteAccount: "DELETE /api/user/account",
        getAllUsers: "GET /api/user/users (Admin only)",
      },
    },
  });
});

module.exports = router;
