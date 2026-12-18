import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import prisma from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import publicProductRoutes from "./routes/publicProductRoutes.js";
import productImageRoutes from "./routes/productImageRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import customerOrderRoutes from "./routes/customerOrderRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import { fileURLToPath } from "node:url";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from environment variables.");
}

const app = express();
app.use(
  "/uploads",
  express.static(fileURLToPath(new URL("./uploads", import.meta.url)))
);

app.use(helmet());

const allowedOrigins = [
  "http://localhost:3000",
  "https://joelyn-creations.timothy-2k21.workers.dev",
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.use("/api/admin/products", productRoutes);
app.use("/api/products", publicProductRoutes);
app.use("/api/admin/products", productImageRoutes);

app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/customer/orders", customerOrderRoutes);
app.use("/api/customer/wishlist", wishlistRoutes);


app.get("/api/health", async (req, res) => {
  try {
    const result = await prisma.$queryRaw`
      SELECT
        current_database() AS database,
        current_user AS database_user,
        NOW() AS server_time
    `;

    res.status(200).json({
      status: "success",
      message: "Backend and PostgreSQL connected successfully.",
      database: result[0],
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed.",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Joelyn Creations API running on port ${PORT}`);
});