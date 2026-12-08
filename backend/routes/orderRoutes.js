import express from "express";
import rateLimit from "express-rate-limit";
import { createOrder } from "../controllers/orderController.js";
import { optionalProtect } from "../middleware/authMiddleware.js";

const router = express.Router();

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

router.post("/", orderLimiter, optionalProtect, createOrder);

export default router;