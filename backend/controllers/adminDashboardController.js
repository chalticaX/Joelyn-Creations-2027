import prisma from "../config/database.js";

export const getDashboardOverview = async (req, res) => {
  try {
    const [
      totalProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      revenue,
      recentOrders,
    ] = await Promise.all([
      prisma.product.count({
        where: { isActive: true },
      }),

      prisma.user.count({
        where: { role: "CUSTOMER" },
      }),

      prisma.order.count(),

      prisma.order.count({
        where: { status: "PENDING" },
      }),

      prisma.order.aggregate({
        where: {
          payments: {
            some: { status: "SUCCESSFUL" },
          },
          status: {
            notIn: ["CANCELLED", "REFUNDED"],
          },
        },
        _sum: {
          total: true,
        },
      }),

      prisma.order.findMany({
        take: 5,
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          orderNumber: true,
          customerEmail: true,
          status: true,
          total: true,
          currency: true,
          createdAt: true,
        },
      }),
    ]);

    res.status(200).json({
      status: "success",
      data: {
        statistics: {
          totalProducts,
          totalCustomers,
          totalOrders,
          pendingOrders,
          totalRevenue: revenue._sum.total || 0,
        },
        recentOrders,
      },
    });
  } catch (error) {
    console.error("Dashboard overview error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to retrieve dashboard overview.",
    });
  }
};