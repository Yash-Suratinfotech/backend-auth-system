const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  try {
    // Clear existing data (optional - be careful in production!)
    if (process.env.NODE_ENV === "development") {
      console.log("🧹 Cleaning existing data...");
      await prisma.notification.deleteMany();
      await prisma.session.deleteMany();
      await prisma.user.deleteMany();
    }

    // Create admin user
    const adminPassword = await bcrypt.hash("Admin@123456", 12);
    const admin = await prisma.user.create({
      data: {
        email: "admin@example.com",
        password: adminPassword,
        firstName: "Super",
        lastName: "Admin",
        role: "SUPER_ADMIN",
        isEmailVerified: true,
        isActive: true,
        phoneNumber: "+919876543210",
      },
    });
    console.log("✅ Admin user created:", admin.email);

    // Create moderator user
    const moderatorPassword = await bcrypt.hash("Moderator@123", 12);
    const moderator = await prisma.user.create({
      data: {
        email: "moderator@example.com",
        password: moderatorPassword,
        firstName: "John",
        lastName: "Moderator",
        role: "MODERATOR",
        isEmailVerified: true,
        isActive: true,
        phoneNumber: "+919876543211",
      },
    });
    console.log("✅ Moderator user created:", moderator.email);

    // Create test users
    const testUsers = [];
    const userPassword = await bcrypt.hash("User@123456", 12);

    for (let i = 1; i <= 10; i++) {
      const user = await prisma.user.create({
        data: {
          email: `user${i}@example.com`,
          password: userPassword,
          firstName: `User${i}`,
          lastName: `Test${i}`,
          role: "USER",
          isEmailVerified: i <= 5, // First 5 users are verified
          isActive: i <= 8, // First 8 users are active
          phoneNumber: `+91987654${3200 + i}`,
          avatar: `https://ui-avatars.com/api/?name=User${i}&background=random`,
        },
      });
      testUsers.push(user);
      console.log(`✅ Test user ${i} created:`, user.email);
    }

    // Create some users with various states
    const specialUsers = [
      {
        email: "unverified@example.com",
        password: userPassword,
        firstName: "Unverified",
        lastName: "User",
        isEmailVerified: false,
        emailVerifyToken: uuidv4(),
        emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      {
        email: "locked@example.com",
        password: userPassword,
        firstName: "Locked",
        lastName: "User",
        isEmailVerified: true,
        loginAttempts: 5,
        lockUntil: new Date(Date.now() + 30 * 60 * 1000),
      },
      {
        email: "banned@example.com",
        password: userPassword,
        firstName: "Banned",
        lastName: "User",
        isEmailVerified: true,
        isBanned: true,
        bannedReason: "Violation of terms of service",
      },
      {
        email: "inactive@example.com",
        password: userPassword,
        firstName: "Inactive",
        lastName: "User",
        isEmailVerified: true,
        isActive: false,
      },
    ];

    for (const userData of specialUsers) {
      const user = await prisma.user.create({ data: userData });
      console.log(`✅ Special user created:`, user.email);
    }

    // Create sample notifications for admin
    const notificationTypes = [
      "INFO",
      "SUCCESS",
      "WARNING",
      "ERROR",
      "SECURITY",
    ];
    const notifications = [];

    for (let i = 0; i < 15; i++) {
      notifications.push({
        userId: admin.id,
        title: `Sample Notification ${i + 1}`,
        message: `This is a sample ${notificationTypes[
          i % 5
        ].toLowerCase()} notification message.`,
        type: notificationTypes[i % 5],
        isRead: i < 5, // First 5 are read
        readAt: i < 5 ? new Date() : null,
        metadata: {
          source: "system",
          priority: i < 3 ? "high" : "normal",
        },
      });
    }

    await prisma.notification.createMany({ data: notifications });
    console.log("✅ Sample notifications created");

    // Create active sessions for admin and first test user
    const adminSession = await prisma.session.create({
      data: {
        userId: admin.id,
        token: uuidv4(),
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        ipAddress: "127.0.0.1",
        deviceInfo: {
          browser: "Chrome",
          os: "Windows",
          device: "Desktop",
        },
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    console.log("✅ Admin session created");

    // Display summary
    console.log("\n📊 Seeding Summary:");
    console.log("====================");
    const userCount = await prisma.user.count();
    const sessionCount = await prisma.session.count();
    const notificationCount = await prisma.notification.count();

    console.log(`Total Users: ${userCount}`);
    console.log(`Total Sessions: ${sessionCount}`);
    console.log(`Total Notifications: ${notificationCount}`);

    console.log("\n🔐 Test Credentials:");
    console.log("====================");
    console.log("Admin: admin@example.com / Admin@123456");
    console.log("Moderator: moderator@example.com / Moderator@123");
    console.log(
      "Regular Users: user1@example.com to user10@example.com / User@123456"
    );
    console.log("Unverified User: unverified@example.com / User@123456");
    console.log("Locked User: locked@example.com / User@123456");
    console.log("Banned User: banned@example.com / User@123456");
    console.log("Inactive User: inactive@example.com / User@123456");

    console.log("\n✅ Database seeding completed successfully!");
  } catch (error) {
    console.error("❌ Error during seeding:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error("Fatal error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
