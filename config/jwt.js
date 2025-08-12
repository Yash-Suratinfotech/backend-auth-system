const jwt = require("jsonwebtoken");

const jwtConfig = {
  secret: process.env.JWT_SECRET_KEY,
  accessTokenExpiry: process.env.JWT_EXPIRES_IN || "15m",
  refreshTokenExpiry: "7d",
  issuer: "auth-system",
  audience: "auth-system-users",
};

const generateTokens = (payload) => {
  const accessToken = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: jwtConfig.accessTokenExpiry,
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  });

  const refreshToken = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: jwtConfig.refreshTokenExpiry,
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  });

  return { accessToken, refreshToken };
};

const verifyToken = (token, isRefreshToken = false) => {
  try {
    return jwt.verify(token, jwtConfig.secret, {
      issuer: jwtConfig.issuer,
      audience: jwtConfig.audience,
    });
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};

module.exports = { jwtConfig, generateTokens, verifyToken };
