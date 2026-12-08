import { randomBytes } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prisma from "../config/database.js";

const storageDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../uploads/products"
);

const allowedMimeTypes = {
  "image/jpeg": {
    extension: ".jpg",
    signature: (buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  "image/png": {
    extension: ".png",
    signature: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ),
  },
  "image/webp": {
    extension: ".webp",
    signature: (buffer) =>
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  },
};

const maximumFileSize = 5 * 1024 * 1024;

export const addProductImage = async (req, res) => {
  let filePath;

  try {
    const mimeType = req.headers["content-type"]?.toLowerCase();
    const imageType = allowedMimeTypes[mimeType];

    if (!imageType) {
      return res.status(415).json({
        status: "error",
        message: "Only JPEG, PNG and WebP images are supported.",
      });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Image file is required.",
      });
    }

    if (req.body.length > maximumFileSize) {
      return res.status(413).json({
        status: "error",
        message: "Image exceeds the 5MB file size limit.",
      });
    }

    if (!imageType.signature(req.body)) {
      return res.status(400).json({
        status: "error",
        message: "Image file content does not match its declared format.",
      });
    }

    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });

    if (!product) {
      return res.status(404).json({
        status: "error",
        message: "Product not found.",
      });
    }

    const altText = req.headers["x-image-alt"]?.toString().trim() || null;
    const sortOrderValue = req.headers["x-image-sort-order"] || "0";
    const sortOrder = Number(sortOrderValue);

    if (
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0 ||
      (altText && altText.length > 200)
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid image metadata.",
      });
    }

    const existingPrimary = await prisma.productImage.findFirst({
      where: {
        productId: product.id,
        isPrimary: true,
      },
      select: { id: true },
    });

    const isPrimary = !existingPrimary;

    const imageId = `img_${randomBytes(6).toString("hex")}`;
    const filename = `${imageId}${imageType.extension}`;

    filePath = path.join(storageDirectory, filename);

    await mkdir(storageDirectory, { recursive: true });
    await writeFile(filePath, req.body, { flag: "wx" });

    const image = await prisma.$transaction(async (transaction) => {
      if (isPrimary) {
        await transaction.productImage.updateMany({
          where: { productId: product.id },
          data: { isPrimary: false },
        });
      }

      return transaction.productImage.create({
        data: {
          imageId,
          productId: product.id,
          imageUrl: `/uploads/products/${filename}`,
          altText,
          mimeType,
          fileSize: req.body.length,
          sortOrder,
          isPrimary,
        },
      });
    });

    return res.status(201).json({
      status: "success",
      message: "Product image uploaded successfully.",
      image,
    });
  } catch (error) {
    if (filePath) {
      await unlink(filePath).catch(() => {});
    }

    console.error("Product image upload error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to upload product image.",
    });
  }
};

export const setPrimaryProductImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    const image = await prisma.$transaction(async (transaction) => {
      const existingImage = await transaction.productImage.findFirst({
        where: { imageId, productId: id },
      });

      if (!existingImage) {
        return null;
      }

      await transaction.productImage.updateMany({
        where: { productId: id },
        data: { isPrimary: false },
      });

      return transaction.productImage.update({
        where: { id: existingImage.id },
        data: { isPrimary: true },
      });
    });

    if (!image) {
      return res.status(404).json({
        status: "error",
        message: "Product image not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Primary product image updated successfully.",
      image,
    });
  } catch (error) {
    console.error("Primary image update error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to update primary product image.",
    });
  }
};
export const updateProductImageOrder = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const { sortOrder } = req.body;

    if (!Number.isSafeInteger(sortOrder) || sortOrder < 0) {
      return res.status(400).json({
        status: "error",
        message: "Invalid image sort order.",
      });
    }

    const image = await prisma.productImage.updateMany({
      where: {
        imageId,
        productId: id,
      },
      data: { sortOrder },
    });

    if (image.count === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product image not found.",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Image order updated successfully.",
    });
  } catch (error) {
    console.error("Image order update error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to update image order.",
    });
  }
};

export const deleteProductImage = async (req, res) => {
  try {
    const image = await prisma.productImage.findFirst({
      where: {
        imageId: req.params.imageId,
        productId: req.params.id,
      },
    });

    if (!image) {
      return res.status(404).json({
        status: "error",
        message: "Product image not found.",
      });
    }

    await prisma.productImage.delete({
      where: { id: image.id },
    });

    const filename = path.basename(image.imageUrl);
    const expectedFilename = `${image.imageId}${path.extname(filename)}`;

    if (
      filename === expectedFilename &&
      /^img_[a-f0-9]{12}\.(jpg|png|webp)$/.test(filename)
    ) {
      await unlink(path.join(storageDirectory, filename)).catch((error) => {
        if (error.code !== "ENOENT") {
          console.error("Image filesystem deletion error:", error);
        }
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Product image deleted successfully.",
    });
  } catch (error) {
    console.error("Product image deletion error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to delete product image.",
    });
  }
};