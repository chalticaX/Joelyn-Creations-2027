import { z } from "zod";
import prisma from "../config/database.js";

const productSchema = z.object({
  productId: z.string().uuid(),
});

const wishlistInclude = {
  items: {
    orderBy: {
      createdAt: "desc",
    },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          type: true,
          category: true,
          price: true,
          currency: true,
          stockQuantity: true,
          isActive: true,
          images: {
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
      },
    },
  },
};

export const getMyWishlist = async (req, res) => {
  try {
    const wishlist = await prisma.wishlist.upsert({
      where: {
        userId: req.user.id,
      },
      create: {
        userId: req.user.id,
      },
      update: {},
      include: wishlistInclude,
    });

    return res.status(200).json({
      status: "success",
      wishlist,
    });
  } catch (error) {
    console.error("Get wishlist error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve wishlist.",
    });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const validation = productSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid product details.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { productId } = validation.data;

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!product) {
      return res.status(404).json({
        status: "error",
        message: "Product not found or unavailable.",
      });
    }

    const wishlist = await prisma.wishlist.upsert({
      where: {
        userId: req.user.id,
      },
      create: {
        userId: req.user.id,
      },
      update: {},
    });

    const item = await prisma.wishlistItem.upsert({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
      create: {
        wishlistId: wishlist.id,
        productId,
      },
      update: {},
      include: {
        product: {
          include: {
            images: {
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      status: "success",
      message: "Product added to wishlist.",
      item,
    });
  } catch (error) {
    console.error("Add wishlist item error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to add product to wishlist.",
    });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const validation = z.string().uuid().safeParse(req.params.productId);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid product ID.",
      });
    }

    const wishlist = await prisma.wishlist.findUnique({
      where: {
        userId: req.user.id,
      },
      select: {
        id: true,
      },
    });

    if (!wishlist) {
      return res.status(404).json({
        status: "error",
        message: "Wishlist not found.",
      });
    }

    const result = await prisma.wishlistItem.deleteMany({
      where: {
        wishlistId: wishlist.id,
        productId: validation.data,
      },
    });

    if (result.count === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product is not in your wishlist.",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Product removed from wishlist.",
    });
  } catch (error) {
    console.error("Remove wishlist item error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to remove product from wishlist.",
    });
  }
};