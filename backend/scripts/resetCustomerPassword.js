import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../config/database.js";

const resetPassword = async () => {
  try {
    const email = process.env.RESET_EMAIL?.trim().toLowerCase();
    const password = process.env.RESET_PASSWORD;

    if (!email || !password || password.length < 12 || password.length > 128) {
      throw new Error("Provide a valid email and a password between 12 and 128 characters.");
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error("Customer account not found.");
    }

    if (user.role !== "CUSTOMER") {
      throw new Error("This script only resets customer accounts.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    console.log("Customer password reset successfully.");
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

resetPassword();