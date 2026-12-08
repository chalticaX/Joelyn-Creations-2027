import { z } from "zod";
import prisma from "../config/database.js";

const orderQuerySchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "REFUNDED",
  ]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const statusSchema = z.object({
  status: z.enum([
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export const getAdminOrders = async (req, res) => {
  try {
    const validation = orderQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid order filters.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { status, search, page, limit } = validation.data;

    const where = {
      ...(status && { status }),
      ...(search && {
        OR: [
          {
            orderNumber: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            customerEmail: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            shippingName: {
              contains: search,
              mode: "insensitive",
            },
          },
        ],
      }),
    };

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        include: {
          items: true,
          payments: {
            select: {
              id: true,
              method: true,
              status: true,
              amount: true,
              currency: true,
              providerReference: true,
              transactionId: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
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
    console.error("Admin order retrieval error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve orders.",
    });
  }
};

export const getAdminOrderById = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        items: true,
        payments: true,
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
    console.error("Admin order details error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve order details.",
    });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const validation = statusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid order status.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { status } = validation.data;

    const order = await prisma.order.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        payments: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        status: "error",
        message: "Order not found.",
      });
    }

    const allowedTransitions = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["PROCESSING", "CANCELLED"],
      PROCESSING: ["SHIPPED", "CANCELLED"],
      SHIPPED: ["DELIVERED"],
      DELIVERED: ["COMPLETED"],
      COMPLETED: [],
      CANCELLED: [],
      REFUNDED: [],
    };

    if (!allowedTransitions[order.status].includes(status)) {
      return res.status(409).json({
        status: "error",
        message: `Order cannot transition from ${order.status} to ${status}.`,
      });
    }

    if (
      ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "COMPLETED"].includes(status) &&
      !order.payments.some((payment) => payment.status === "SUCCESSFUL")
    ) {
      return res.status(409).json({
        status: "error",
        message: "Payment must be successfully verified before order fulfillment.",
      });
    }

    const updatedOrder = await prisma.order.update({
      where: {
        id: order.id,
      },
      data: {
        status,
      },
    });

    return res.status(200).json({
      status: "success",
      message: "Order status updated successfully.",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Order status update error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to update order status.",
    });
  }
};