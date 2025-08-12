require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const http = require("http");
const path = require("path");
const serveStatic = require("serve-static");
const cron = require("node-cron");

// Import configurations
const { connectDatabase } = require("./config/database");
const { initializeSocket } = require("./socket");

// Import middlewares
const errorMiddleware = require("./middleware/errorMiddleware");
const rateLimiter = require("./middleware/rateLimiter");

// Import routes
const routes = require("./routers");

// Initialize express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.io
initializeSocket(server);

// Security middlewares
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// Body parsing middlewares
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Static files
app.use("/public", serveStatic(path.join(__dirname, "public")));

// Rate limiting
app.use("/api/", rateLimiter);

// API routes
app.use("/api", routes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Resource not found",
  });
});

// Global error handler
app.use(errorMiddleware);

// Cron jobs
cron.schedule("0 0 * * *", async () => {
  console.log("Running daily cleanup tasks...");
  // Clean expired tokens, sessions, etc.
});

// Start server
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  try {
    await connectDatabase();
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📱 Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled Rejection:", error);
  process.exit(1);
});

startServer();
