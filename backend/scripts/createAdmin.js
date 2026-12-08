import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../config/database.js";

const name = process.env.ADMIN_NAME;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

const createAdmin = async () => {
  try {
    if (!name || !email || !password) {
      throw new Error("Administrator credentials are incomplete.");
    }

    if (password.length < 12 || password.length > 128) {
      throw new Error("Administrator password must be between 12 and 128 characters.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error("An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "ADMIN",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("Administrator created successfully.");
    console.log(admin);
  } catch (error) {
    console.error("Administrator creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

createAdmin();