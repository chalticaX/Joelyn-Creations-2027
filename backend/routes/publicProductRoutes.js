import express from "express";

import {
  getPublicProducts,
  getPublicProductBySlug,
} from "../controllers/publicProductController.js";

const router = express.Router();

router.get("/", getPublicProducts);
router.get("/:slug", getPublicProductBySlug);

export default router;