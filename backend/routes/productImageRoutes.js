import express from "express";

import {
  addProductImage,
  deleteProductImage,
} from "../controllers/productImageController.js";

import {
  protect,
  requireAdmin,
} from "../middleware/authMiddleware.js";

import {
  setPrimaryProductImage
} from "../controllers/productImageController.js";

import{
  updateProductImageOrder
} from "../controllers/productImageController.js"

const router = express.Router();

router.use(protect, requireAdmin);

router.post(
  "/:id/images",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  addProductImage
);

router.patch("/:id/images/:imageId/primary", setPrimaryProductImage);
router.patch("/:id/images/:imageId/order", updateProductImageOrder);

router.delete("/:id/images/:imageId", deleteProductImage);

export default router;