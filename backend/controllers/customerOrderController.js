import { z } from "zod";
import prisma from "../config/database.js";

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const getMyOrders = async (req, res) => {
  try {
    const validation = paginationSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid pagination parameters.",
      });
    }

    const { page, limit } = validation.data;

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where: {
          userId: req.user.id,
        },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          subtotal: true,
          total: true,
          currency: true,
          createdAt: true,
          items: {
            select: {
              productName: true,
              variantName: true,
              quantity: true,
              unitPrice: true,
              totalPrice: true,
            },
          },
          payments: {
            select: {
              method: true,
              status: true,
              amount: true,
              currency: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({
        where: {
          userId: req.user.id,
        },
      }),
    ]);

    return res.status(200).json({
      status: "success",
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      orders,
    });
  } catch (error) {
    console.error("Customer order history error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve order history.",
    });
  }
};

export const getMyOrderById = async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        customerEmail: true,
        shippingName: true,
        shippingPhone: true,
        shippingAddress: true,
        shippingCity: true,
        shippingCounty: true,
        shippingPostalCode: true,
        shippingCountry: true,
        subtotal: true,
        discountAmount: true,
        shippingCost: true,
        total: true,
        currency: true,
        createdAt: true,
        updatedAt: true,
        items: true,
        payments: {
          select: {
            method: true,
            status: true,
            amount: true,
            currency: true,
            createdAt: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        status: "error",
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      order,
    });
  } catch (error) {
    console.error("Customer order details error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve order details.",
    });
  }
};