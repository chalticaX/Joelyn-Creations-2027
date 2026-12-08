import jwt from "jsonwebtoken";
import prisma from "../config/database.js";

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.joelyn_token;

    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Account no longer exists.",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    return res.status(401).json({
      status: "error",
      message: "Invalid or expired authentication session.",
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      status: "error",
      message: "Administrator access required.",
    });
  }

  next();
};
export const optionalProtect = async (req, res, next) => {
  const token = req.cookies?.joelyn_token;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Account no longer exists.",
      });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({
      status: "error",
      message: "Invalid or expired authentication session.",
    });
  }
};

// customerlogin
// $loginBody = @{
//     email = "customer@example.com"
//     password = Read-Host "Enter customer password"
// } | ConvertTo-Json

// Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body $loginBody -SessionVariable customerSession

// customerauthetication
// Invoke-RestMethod -Method GET -Uri "http://localhost:5000/api/auth/me" -WebSession $customerSession


// adminlogin
// $adminLogin = @{
//     email = "admin@joelyncreations.com"
//     password = Read-Host "Enter admin password"
// } | ConvertTo-Json

// Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body $adminLogin -SessionVariable adminSession

// adminauthentication
// Invoke-RestMethod -Method GET -Uri "http://localhost:5000/api/auth/me" -WebSession $customerSession