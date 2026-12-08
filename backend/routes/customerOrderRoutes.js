import express from "express";

import {
  getMyOrders,
  getMyOrderById,
} from "../controllers/customerOrderController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", getMyOrders);
router.get("/:id", getMyOrderById);

export default router;