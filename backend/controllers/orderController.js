import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "../config/database.js";

const orderSchema = z.object({
  customerEmail: z.string().trim().email().max(255),
  paymentMethod: z.enum([
    "MPESA",
    "CARD",
    "APPLE_PAY",
    "GOOGLE_PAY",
    "OTHER",
  ]),
  promoCode: z.string().trim().max(50).optional().default(""),
  shipping: z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(7).max(25),
    address: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(100),
    county: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().min(2).max(100).default("Kenya"),
  }),
  items: z.array(
    z.object({
      productId: z.string().uuid(),
      variantId: z.string().uuid().optional(),
      quantity: z.number().int().min(1).max(100),
    })
  ).min(1).max(50),
});

const SHIPPING_COST = new Prisma.Decimal("2.00");
const TAX_AMOUNT = new Prisma.Decimal("1.00");
const DISCOUNT_RATE = new Prisma.Decimal("0.10");

export const createOrder = async (req, res) => {
  try {
    const validation = orderSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid checkout details.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const {
      customerEmail,
      paymentMethod,
      promoCode,
      shipping,
      items,
    } = validation.data;

    const order = await prisma.$transaction(async (transaction) => {
      const orderItems = [];
      let subtotal = new Prisma.Decimal(0);
      let currency = null;

      for (const item of items) {
        const product = await transaction.product.findFirst({
          where: {
            id: item.productId,
            isActive: true,
          },
          include: {
            variants: true,
          },
        });

        if (!product) {
          throw new Error(`PRODUCT_NOT_FOUND:${item.productId}`);
        }

        if (currency && currency !== product.currency) {
          throw new Error("MIXED_CURRENCIES");
        }

        currency = product.currency;

        let variant = null;

        if (item.variantId) {
          variant = product.variants.find(
            (entry) => entry.id === item.variantId
          );

          if (!variant) {
            throw new Error("INVALID_PRODUCT_VARIANT");
          }
        }

        const availableStock =
          variant?.stockQuantity ?? product.stockQuantity;

        if (
          product.type === "PHYSICAL" &&
          availableStock !== null &&
          availableStock < item.quantity
        ) {
          throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
        }

        const unitPrice = variant?.price ?? product.price;
        const totalPrice = unitPrice.mul(item.quantity);

        subtotal = subtotal.plus(totalPrice);

        orderItems.push({
          productId: product.id,
          variantId: variant?.id,
          productName: product.name,
          variantName: variant?.name,
          productType: product.type,
          quantity: item.quantity,
          unitPrice,
          totalPrice,
        });
      }

      const normalizedPromo = promoCode.toUpperCase();

      let discountAmount = new Prisma.Decimal(0);

      if (normalizedPromo === "JOELYN10") {
        discountAmount = subtotal
          .mul(DISCOUNT_RATE)
          .toDecimalPlaces(2);
      } else if (normalizedPromo) {
        throw new Error("INVALID_PROMO_CODE");
      }

      const shippingCost = SHIPPING_COST;
      const taxAmount = TAX_AMOUNT;

      const total = subtotal
        .minus(discountAmount)
        .plus(shippingCost)
        .plus(taxAmount);

      return transaction.order.create({
        data: {
          orderNumber: `JC-${randomUUID().slice(0, 8).toUpperCase()}`,
          userId: req.user?.id || null,
          customerEmail,
          shippingName: shipping.name,
          shippingPhone: shipping.phone,
          shippingAddress: shipping.address,
          shippingCity: shipping.city,
          shippingCounty: shipping.county,
          shippingPostalCode: shipping.postalCode || null,
          shippingCountry: shipping.country,
          subtotal,
          discountAmount,
          shippingCost,
          taxAmount,
          total,
          currency,
          status: "PENDING",
          items: {
            create: orderItems,
          },
          payments: {
            create: {
              method: paymentMethod,
              status: "PENDING",
              amount: total,
              currency,
            },
          },
        },
        include: {
          items: true,
          payments: {
            select: {
              id: true,
              method: true,
              status: true,
              amount: true,
              currency: true,
            },
          },
        },
      });
    });

    return res.status(201).json({
      status: "success",
      message: "Order created successfully.",
      order,
    });
  } catch (error) {
    if (error.message.startsWith("PRODUCT_NOT_FOUND:")) {
      return res.status(404).json({
        status: "error",
        message: "One or more products are unavailable.",
      });
    }

    if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
      return res.status(409).json({
        status: "error",
        message: "Insufficient stock for one or more products.",
      });
    }

    if (error.message === "INVALID_PRODUCT_VARIANT") {
      return res.status(400).json({
        status: "error",
        message: "Invalid product variant.",
      });
    }

    if (error.message === "MIXED_CURRENCIES") {
      return res.status(400).json({
        status: "error",
        message: "Products with different currencies cannot be combined.",
      });
    }

    if (error.message === "INVALID_PROMO_CODE") {
      return res.status(400).json({
        status: "error",
        message: "Invalid promo code.",
      });
    }

    console.error("Order creation error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to create order.",
    });
  }
};