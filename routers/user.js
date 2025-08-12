const router = require("express").Router();
const userController = require("../controller/user.js");
const { authenticate, authorize } = require("../middleware/auth.js");
const { userValidation } = require("../validation/user.js");
const { validate } = require("../validation/auth.js");

// Protected routes
router.get("/profile", authenticate, userController.getProfile);
router.put(
  "/profile",
  authenticate,
  validate(userValidation.updateProfile),
  userController.updateProfile
);
router.delete(
  "/account",
  authenticate,
  validate(userValidation.deleteAccount),
  userController.deleteAccount
);

// Admin routes
router.get(
  "/users",
  authenticate,
  authorize("ADMIN"),
  validate(userValidation.getUsers),
  userController.getAllUsers
);

module.exports = router;
