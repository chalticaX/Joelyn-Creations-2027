import { z } from "zod";
import prisma from "../config/database.js";

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum([
    "ART_PRINT",
    "DIGITAL_ART",
    "PAINTING",
  ]).optional(),
  type: z.enum([
    "PHYSICAL",
    "DIGITAL",
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const publicProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  type: true,
  category: true,
  price: true,
  currency: true,
  stockQuantity: true,
  images: {
    select: {
      id: true,
      imageUrl: true,
      altText: true,
      sortOrder: true,
    },
    orderBy: {
      sortOrder: "asc",
    },
  },
  variants: {
    select: {
      id: true,
      name: true,
      price: true,
      stockQuantity: true,
    },
  },
};

export const getPublicProducts = async (req, res) => {
  try {
    const validation = querySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid product filters.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const {
      search,
      category,
      type,
      page,
      limit,
    } = validation.data;

    const where = {
      isActive: true,
      ...(category && { category }),
      ...(type && { type }),
      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive",
            },
          },
        ],
      }),
    };

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        select: publicProductSelect,
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return res.status(200).json({
      status: "success",
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      products,
    });
  } catch (error) {
    console.error("Public product retrieval error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve products.",
    });
  }
};

export const getPublicProductBySlug = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: {
        slug: req.params.slug,
        isActive: true,
      },
      select: publicProductSelect,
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
    console.error("Public product details error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve product details.",
    });
  }
};