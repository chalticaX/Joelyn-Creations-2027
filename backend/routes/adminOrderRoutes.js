import express from "express";

import {
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatus,
} from "../controllers/adminOrderController.js";

import {
  protect,
  requireAdmin,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireAdmin);

router.get("/", getAdminOrders);
router.get("/:id", getAdminOrderById);
router.patch("/:id/status", updateOrderStatus);

export default router;