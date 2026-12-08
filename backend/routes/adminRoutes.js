import express from "express";

import {
  protect,
  requireAdmin,
} from "../middleware/authMiddleware.js";

import {
  getDashboardOverview,
} from "../controllers/adminDashboardController.js";

const router = express.Router();

router.use(protect, requireAdmin);

router.get("/test", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Administrator access verified.",
    user: req.user,
  });
});

router.get("/dashboard/overview", getDashboardOverview);

export default router;