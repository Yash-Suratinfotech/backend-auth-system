const crypto = require("crypto");

const generateRandomToken = (length = 32) => {
  return crypto.randomBytes(length).toString("hex");
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const generateOTP = (length = 6) => {
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += Math.floor(Math.random() * 10);
  }
  return otp;
};

const isTokenExpired = (expiryDate) => {
  return new Date() > new Date(expiryDate);
};

module.exports = {
  generateRandomToken,
  hashToken,
  generateOTP,
  isTokenExpired,
};
