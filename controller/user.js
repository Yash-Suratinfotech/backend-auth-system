const prisma = require("../models");
const { createResponse, createError } = require("../helper/responseHelper");

class UserController {
  // Get current user profile
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isEmailVerified: true,
          lastLogin: true,
          createdAt: true,
        },
      });

      if (!user) {
        return res.status(404).json(createError("User not found"));
      }

      res
        .status(200)
        .json(createResponse("Profile fetched successfully", user));
    } catch (error) {
      next(error);
    }
  }

  // Update profile
  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const { firstName, lastName } = req.body;

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName,
          lastName,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      });

      res
        .status(200)
        .json(createResponse("Profile updated successfully", user));
    } catch (error) {
      next(error);
    }
  }

  // Get all users (Admin only)
  async getAllUsers(req, res, next) {
    try {
      const { page = 1, limit = 10, search = "" } = req.query;
      const skip = (page - 1) * limit;

      const where = search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" } },
              { firstName: { contains: search, mode: "insensitive" } },
              { lastName: { contains: search, mode: "insensitive" } },
            ],
          }
        : {};

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: parseInt(limit),
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            isEmailVerified: true,
            lastLogin: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.user.count({ where }),
      ]);

      res.status(200).json(
        createResponse("Users fetched successfully", {
          users,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / limit),
          },
        })
      );
    } catch (error) {
      next(error);
    }
  }

  // Delete user account
  async deleteAccount(req, res, next) {
    try {
      const userId = req.user.id;
      const { password } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return res.status(401).json(createError("Password is incorrect"));
      }

      // Delete user (cascades to sessions)
      await prisma.user.delete({
        where: { id: userId },
      });

      res.status(200).json(createResponse("Account deleted successfully"));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
