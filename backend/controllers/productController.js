import { z } from "zod";
import prisma from "../config/database.js";

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(180),
  description: z.string().trim().min(10),
  type: z.enum(["PHYSICAL", "DIGITAL"]),
  category: z.enum(["ART_PRINT", "DIGITAL_ART", "PAINTING"]),
  price: z.number().positive(),
  currency: z.string().length(3).default("USD"),
  stockQuantity: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().default(false),
});

export const createProduct = async (req, res) => {
  try {
    const validation = productSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid product details.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const product = await prisma.product.create({
      data: validation.data,
    });

    return res.status(201).json({
      status: "success",
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        status: "error",
        message: "A product with this slug already exists.",
      });
    }

    console.error("Product creation error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to create product.",
    });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        images: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        variants: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      status: "success",
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Product retrieval error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve products.",
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        images: true,
        variants: true,
      },
    });

    if (!product) {
      return res.status(404).json({
        status: "error",
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      product,
    });
  } catch (error) {
    console.error("Product retrieval error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve product.",
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const validation = productSchema.partial().safeParse(req.body);

    if (!validation.success || Object.keys(validation.data || {}).length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Invalid product update details.",
        errors: validation.success
          ? {}
          : validation.error.flatten().fieldErrors,
      });
    }

    const product = await prisma.product.update({
      where: {
        id: req.params.id,
      },
      data: validation.data,
    });

    return res.status(200).json({
      status: "success",
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        status: "error",
        message: "Product not found.",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        status: "error",
        message: "A product with this slug already exists.",
      });
    }

    console.error("Product update error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to update product.",
    });
  }
};
export const deleteProduct = async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        orderItems: true,
        variants: {
          include: {
            orderItems: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        status: "error",
        message: "Product not found.",
      });
    }

    const hasOrders =
      product.orderItems.length > 0 ||
      product.variants.some((variant) => variant.orderItems.length > 0);

    if (hasOrders) {
      return res.status(409).json({
        status: "error",
        message: "Products associated with existing orders cannot be deleted.",
      });
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.wishlistItem.deleteMany({
        where: {
          productId: product.id,
        },
      });

      await transaction.productImage.deleteMany({
        where: {
          productId: product.id,
        },
      });

      await transaction.productVariant.deleteMany({
        where: {
          productId: product.id,
        },
      });

      await transaction.product.delete({
        where: {
          id: product.id,
        },
      });
    });

    return res.status(200).json({
      status: "success",
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Product deletion error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to delete product.",
    });
  }
};