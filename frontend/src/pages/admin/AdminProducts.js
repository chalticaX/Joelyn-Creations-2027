import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Package,
  RefreshCw,
  Image,
  X,
  Pencil,
  Trash2,
  Upload,
  Star,
  ArrowUpDown,
} from "lucide-react";

import api from "../../services/api";
import AdminSidebar from "../../components/admin/AdminSidebar";
import AdminHeader from "../../components/admin/AdminHeader";

import "./AdminProducts.css";

const initialFormData = {
  name: "",
  slug: "",
  description: "",
  type: "PHYSICAL",
  category: "PAINTING",
  price: "",
  currency: "USD",
  stockQuantity: "1",
  isActive: false,
};

const validImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maximumImageSize = 5 * 1024 * 1024;

const getImageUrl = (imageUrl) => {
  if (!imageUrl) return "";

  if (imageUrl.startsWith("http")) return imageUrl;

  const backendUrl = (
    process.env.REACT_APP_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  return `${backendUrl}${imageUrl}`;
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);

  const [selectedImages, setSelectedImages] = useState([]);
  const [imageError, setImageError] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageActionLoading, setImageActionLoading] = useState("");

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/products");

      setProducts(response.data.products || []);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to retrieve products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm) ||
        product.slug.toLowerCase().includes(searchTerm);

      const matchesCategory =
        category === "ALL" || product.category === category;

      const matchesStatus =
        status === "ALL" ||
        (status === "ACTIVE" && product.isActive) ||
        (status === "INACTIVE" && !product.isActive);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, category, status]);

  const formatCurrency = (price, currency = "USD") =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(price));

  const releaseSelectedImages = () => {
    selectedImages.forEach((image) => {
      URL.revokeObjectURL(image.previewUrl);
    });

    setSelectedImages([]);
  };

  const openCreateForm = () => {
    releaseSelectedImages();
    setEditingProduct(null);
    setFormData(initialFormData);
    setFormError("");
    setImageError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving || imageUploading || imageActionLoading) return;

    releaseSelectedImages();
    setShowForm(false);
    setEditingProduct(null);
    setFormData(initialFormData);
    setFormError("");
    setImageError("");
  };

  const handleNameChange = (value) => {
    setFormData((previous) => ({
      ...previous,
      name: value,
      slug: value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    }));
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEditProduct = (product) => {
    releaseSelectedImages();

    setEditingProduct({
      ...product,
      images: [...(product.images || [])].sort(
        (a, b) => a.sortOrder - b.sortOrder
      ),
    });

    setFormData({
      name: product.name,
      slug: product.slug,
      description: product.description,
      type: product.type,
      category: product.category,
      price: String(product.price),
      currency: product.currency || "USD",
      stockQuantity: String(product.stockQuantity ?? 0),
      isActive: product.isActive,
    });

    setFormError("");
    setImageError("");
    setShowForm(true);
  };

  const handleImageSelection = (event) => {
    const files = Array.from(event.target.files || []);

    const invalidFile = files.find(
      (file) =>
        !validImageTypes.includes(file.type) ||
        file.size > maximumImageSize
    );

    if (invalidFile) {
      setImageError(
        "Only JPEG, PNG and WebP images up to 5MB are supported."
      );

      event.target.value = "";
      return;
    }

    setImageError("");

    const newImages = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setSelectedImages((previous) => [
      ...previous,
      ...newImages,
    ]);

    event.target.value = "";
  };

  const removeSelectedImage = (index) => {
    setSelectedImages((previous) => {
      const updated = [...previous];

      URL.revokeObjectURL(updated[index].previewUrl);
      updated.splice(index, 1);

      return updated;
    });
  };

  const uploadProductImages = async (productId) => {
    if (selectedImages.length === 0) return;

    setImageUploading(true);
    setImageError("");

    try {
      for (let index = 0; index < selectedImages.length; index++) {
        const selectedImage = selectedImages[index];
        const file = selectedImage.file;

        await api.post(
          `/admin/products/${productId}/images`,
          file,
          {
            headers: {
              "Content-Type": file.type,
              "x-image-alt": file.name.replace(/\.[^/.]+$/, ""),
              "x-image-sort-order": String(
                (editingProduct?.images?.length || 0) + index
              ),
            },
          }
        );
      }

      releaseSelectedImages();
    } catch (error) {
      setImageError(
        error.response?.data?.message ||
          "Unable to upload one or more images. You can retry the remaining uploads."
      );

      throw error;
    } finally {
      setImageUploading(false);
    }
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");
      setImageError("");

      const payload = {
        ...formData,
        price: Number(formData.price),
      };

      if (formData.type === "PHYSICAL") {
        payload.stockQuantity = Number(formData.stockQuantity);
      } else {
        delete payload.stockQuantity;
      }

      let productId = editingProduct?.id;

      if (editingProduct) {
        await api.patch(
          `/admin/products/${editingProduct.id}`,
          payload
        );
      } else {
        const response = await api.post(
          "/admin/products",
          payload
        );

        const createdProduct =
          response.data.product || response.data;

        productId = createdProduct.id;

        setEditingProduct({
          ...createdProduct,
          images: createdProduct.images || [],
        });
      }

      if (selectedImages.length > 0) {
        await uploadProductImages(productId);
      }

      setFormData(initialFormData);
      setEditingProduct(null);
      setShowForm(false);

      await fetchProducts();
    } catch (error) {
      if (!imageError) {
        setFormError(
          error.response?.data?.message ||
            "Unable to save product."
        );
      }

      await fetchProducts();
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimaryImage = async (image) => {
    if (!editingProduct) return;

    try {
      setImageActionLoading(image.imageId);
      setImageError("");

      const response = await api.patch(
        `/admin/products/${editingProduct.id}/images/${image.imageId}/primary`
      );

      setEditingProduct((previous) => ({
        ...previous,
        images: previous.images.map((item) => ({
          ...item,
          isPrimary: item.imageId === image.imageId,
        })),
      }));

      setProducts((previous) =>
        previous.map((product) =>
          product.id === editingProduct.id
            ? {
                ...product,
                images: product.images.map((item) => ({
                  ...item,
                  isPrimary: item.imageId === image.imageId,
                })),
              }
            : product
        )
      );

      if (response.data.status !== "success") {
        throw new Error("Unable to update primary image.");
      }
    } catch (error) {
      setImageError(
        error.response?.data?.message ||
          "Unable to set primary image."
      );
    } finally {
      setImageActionLoading("");
    }
  };

  const handleImageOrderChange = (imageId, value) => {
    const sortOrder = Number(value);

    setEditingProduct((previous) => ({
      ...previous,
      images: previous.images.map((image) =>
        image.imageId === imageId
          ? { ...image, sortOrder }
          : image
      ),
    }));
  };

  const handleSaveImageOrder = async (image) => {
    try {
      setImageActionLoading(image.imageId);
      setImageError("");

      await api.patch(
        `/admin/products/${editingProduct.id}/images/${image.imageId}/order`,
        {
          sortOrder: Number(image.sortOrder),
        }
      );

      setEditingProduct((previous) => ({
        ...previous,
        images: [...previous.images].sort(
          (a, b) => a.sortOrder - b.sortOrder
        ),
      }));

      await fetchProducts();
    } catch (error) {
      setImageError(
        error.response?.data?.message ||
          "Unable to update image order."
      );
    } finally {
      setImageActionLoading("");
    }
  };

  const handleDeleteImage = async (image) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product image?"
    );

    if (!confirmed) return;

    try {
      setImageActionLoading(image.imageId);
      setImageError("");

      await api.delete(
        `/admin/products/${editingProduct.id}/images/${image.imageId}`
      );

      setEditingProduct((previous) => ({
        ...previous,
        images: previous.images.filter(
          (item) => item.imageId !== image.imageId
        ),
      }));

      await fetchProducts();
    } catch (error) {
      setImageError(
        error.response?.data?.message ||
          "Unable to delete product image."
      );
    } finally {
      setImageActionLoading("");
    }
  };

  const handleToggleStatus = async (product) => {
    try {
      setError("");

      await api.patch(`/admin/products/${product.id}`, {
        isActive: !product.isActive,
      });

      await fetchProducts();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to update product status."
      );
    }
  };

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/admin/products/${product.id}`);

      await fetchProducts();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to delete product."
      );
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-products-content">
          <div className="admin-products-heading">
            <div>
              <h2>Product Management</h2>
              <p>Manage your artwork and store inventory.</p>
            </div>

            <button
              className="admin-add-product-button"
              type="button"
              onClick={openCreateForm}
            >
              <Plus size={18} />
              Add Product
            </button>
          </div>

          <div className="admin-products-summary">
            <div>
              <Package size={23} />
              <div>
                <strong>{products.length}</strong>
                <span>Total Products</span>
              </div>
            </div>

            <div>
              <strong>
                {products.filter((product) => product.isActive).length}
              </strong>
              <span>Published</span>
            </div>

            <div>
              <strong>
                {products.filter((product) => !product.isActive).length}
              </strong>
              <span>Unpublished</span>
            </div>
          </div>

          <section className="admin-products-panel">
            <div className="admin-products-toolbar">
              <div className="admin-products-search">
                <Search size={18} />

                <input
                  type="search"
                  placeholder="Search artwork..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="ALL">All Categories</option>
                <option value="PAINTING">Paintings</option>
                <option value="ART_PRINT">Art Prints</option>
                <option value="DIGITAL_ART">Digital Art</option>
              </select>

              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Published</option>
                <option value="INACTIVE">Unpublished</option>
              </select>

              <button
                className="admin-products-refresh"
                type="button"
                onClick={fetchProducts}
                disabled={loading}
                title="Refresh products"
              >
                <RefreshCw size={17} />
              </button>
            </div>

            {error && (
              <div className="admin-products-error">{error}</div>
            )}

            {loading ? (
              <div className="admin-products-message">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="admin-products-message">
                No products match your search.
              </div>
            ) : (
              <div className="admin-products-table-wrapper">
                <table className="admin-products-table">
                  <thead>
                    <tr>
                      <th>Artwork</th>
                      <th>Category</th>
                      <th>Type</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => {
                      const primaryImage =
                        product.images?.find((image) => image.isPrimary) ||
                        product.images?.[0];

                      return (
                        <tr key={product.id}>
                          <td>
                            <div className="admin-product-identity">
                              {primaryImage?.imageUrl ? (
                                <img
                                  src={getImageUrl(primaryImage.imageUrl)}
                                  alt={
                                    primaryImage.altText || product.name
                                  }
                                />
                              ) : (
                                <div className="admin-product-image-placeholder">
                                  <Image size={22} />
                                </div>
                              )}

                              <div>
                                <strong>{product.name}</strong>
                                <span>{product.slug}</span>
                              </div>
                            </div>
                          </td>

                          <td>{product.category.replace("_", " ")}</td>

                          <td>{product.type}</td>

                          <td>
                            {formatCurrency(
                              product.price,
                              product.currency
                            )}
                          </td>

                          <td>
                            {product.type === "DIGITAL"
                              ? "Unlimited"
                              : product.stockQuantity ?? 0}
                          </td>

                          <td>
                            <span
                              className={`admin-product-status ${
                                product.isActive
                                  ? "published"
                                  : "unpublished"
                              }`}
                            >
                              {product.isActive
                                ? "Published"
                                : "Unpublished"}
                            </span>
                          </td>

                          <td>
                            <div className="admin-product-actions">
                              <button
                                type="button"
                                onClick={() => handleEditProduct(product)}
                                title="Edit product"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleStatus(product)}
                                title={
                                  product.isActive
                                    ? "Unpublish product"
                                    : "Publish product"
                                }
                              >
                                {product.isActive
                                  ? "Unpublish"
                                  : "Publish"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                title="Delete product"
                                className="delete"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="admin-products-footer">
              Showing {filteredProducts.length} of {products.length} products
            </div>
          </section>
        </div>

        {showForm && (
          <div className="admin-product-modal-overlay">
            <div
              className="admin-product-modal"
              style={{
                maxHeight: "90vh",
                overflowY: "auto",
              }}
            >
              <div className="admin-product-modal-header">
                <div>
                  <h2>
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h2>

                  <p>
                    {editingProduct
                      ? "Update your artwork details and images."
                      : "Add a new artwork to your store inventory."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || imageUploading || !!imageActionLoading}
                  aria-label="Close form"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSaveProduct}>
                <div className="admin-product-form-grid">
                  <label>
                    Product Name

                    <input
                      type="text"
                      value={formData.name}
                      onChange={(event) =>
                        handleNameChange(event.target.value)
                      }
                      minLength="2"
                      maxLength="150"
                      required
                    />
                  </label>

                  <label>
                    Product Slug

                    <input
                      type="text"
                      name="slug"
                      value={formData.slug}
                      onChange={handleFormChange}
                      maxLength="180"
                      required
                    />
                  </label>

                  <label className="full-width">
                    Description

                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleFormChange}
                      minLength="10"
                      rows="4"
                      required
                    />
                  </label>

                  <label>
                    Product Type

                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleFormChange}
                    >
                      <option value="PHYSICAL">Physical</option>
                      <option value="DIGITAL">Digital</option>
                    </select>
                  </label>

                  <label>
                    Category

                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleFormChange}
                    >
                      <option value="PAINTING">Painting</option>
                      <option value="ART_PRINT">Art Print</option>
                      <option value="DIGITAL_ART">Digital Art</option>
                    </select>
                  </label>

                  <label>
                    Price

                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleFormChange}
                      min="0.01"
                      step="0.01"
                      required
                    />
                  </label>

                  <label>
                    Currency

                    <select
                      name="currency"
                      value={formData.currency}
                      onChange={handleFormChange}
                    >
                      <option value="USD">USD</option>
                      <option value="KES">KES</option>
                    </select>
                  </label>

                  {formData.type === "PHYSICAL" && (
                    <label>
                      Stock Quantity

                      <input
                        type="number"
                        name="stockQuantity"
                        value={formData.stockQuantity}
                        onChange={handleFormChange}
                        min="0"
                        step="1"
                        required
                      />
                    </label>
                  )}

                  <label className="admin-product-publish-toggle">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleFormChange}
                    />

                    Publish product immediately
                  </label>
                </div>

                <section
                  style={{
                    marginTop: "28px",
                    paddingTop: "22px",
                    borderTop: "1px solid #e5e7eb",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0 }}>Product Images</h3>

                      <p style={{ margin: "5px 0 0", fontSize: "13px" }}>
                        Upload and manage artwork images.
                      </p>
                    </div>

                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 14px",
                        border: "1px solid #d1d5db",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: 600,
                      }}
                    >
                      <Upload size={16} />
                      Select Images

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleImageSelection}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>

                  {!editingProduct && (
                    <p
                      style={{
                        fontSize: "13px",
                        color: "#6b7280",
                        marginBottom: "14px",
                      }}
                    >
                      Create the product first. Selected images will upload
                      automatically after the product is created.
                    </p>
                  )}

                  {editingProduct?.images?.length > 0 && (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(145px, 1fr))",
                        gap: "14px",
                        marginBottom: "20px",
                      }}
                    >
                      {editingProduct.images.map((image) => (
                        <div
                          key={image.imageId}
                          style={{
                            border: image.isPrimary
                              ? "2px solid #111827"
                              : "1px solid #e5e7eb",
                            borderRadius: "8px",
                            overflow: "hidden",
                            background: "#fff",
                          }}
                        >
                          <img
                            src={getImageUrl(image.imageUrl)}
                            alt={image.altText || editingProduct.name}
                            style={{
                              width: "100%",
                              height: "125px",
                              objectFit: "cover",
                              display: "block",
                            }}
                          />

                          <div style={{ padding: "10px" }}>
                            {image.isPrimary && (
                              <span
                                style={{
                                  display: "block",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  marginBottom: "8px",
                                }}
                              >
                                PRIMARY IMAGE
                              </span>
                            )}

                            <label
                              style={{
                                display: "block",
                                fontSize: "12px",
                                marginBottom: "5px",
                              }}
                            >
                              Display order

                              <input
                                type="number"
                                min="0"
                                value={image.sortOrder}
                                onChange={(event) =>
                                  handleImageOrderChange(
                                    image.imageId,
                                    event.target.value
                                  )
                                }
                                style={{
                                  width: "100%",
                                  marginTop: "5px",
                                  padding: "6px",
                                  boxSizing: "border-box",
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => handleSaveImageOrder(image)}
                              disabled={
                                !!imageActionLoading ||
                                !Number.isSafeInteger(
                                  Number(image.sortOrder)
                                ) ||
                                Number(image.sortOrder) < 0
                              }
                              style={{
                                width: "100%",
                                padding: "7px",
                                marginTop: "5px",
                                cursor: "pointer",
                              }}
                            >
                              <ArrowUpDown
                                size={13}
                                style={{
                                  verticalAlign: "middle",
                                  marginRight: "5px",
                                }}
                              />
                              Save Order
                            </button>

                            {!image.isPrimary && (
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryImage(image)}
                                disabled={!!imageActionLoading}
                                style={{
                                  width: "100%",
                                  padding: "7px",
                                  marginTop: "7px",
                                  cursor: "pointer",
                                }}
                              >
                                <Star
                                  size={13}
                                  style={{
                                    verticalAlign: "middle",
                                    marginRight: "5px",
                                  }}
                                />
                                Set Primary
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteImage(image)}
                              disabled={!!imageActionLoading}
                              style={{
                                width: "100%",
                                padding: "7px",
                                marginTop: "7px",
                                color: "#dc2626",
                                cursor: "pointer",
                              }}
                            >
                              <Trash2
                                size={13}
                                style={{
                                  verticalAlign: "middle",
                                  marginRight: "5px",
                                }}
                              />
                              Delete Image
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedImages.length > 0 && (
                    <>
                      <h4 style={{ marginBottom: "12px" }}>
                        Selected Images ({selectedImages.length})
                      </h4>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fill, minmax(145px, 1fr))",
                          gap: "14px",
                          marginBottom: "16px",
                        }}
                      >
                        {selectedImages.map((image, index) => (
                          <div
                            key={`${image.file.name}-${index}`}
                            style={{
                              border: "1px solid #e5e7eb",
                              borderRadius: "8px",
                              overflow: "hidden",
                              background: "#fff",
                            }}
                          >
                            <img
                              src={image.previewUrl}
                              alt={image.file.name}
                              style={{
                                width: "100%",
                                height: "125px",
                                objectFit: "cover",
                                display: "block",
                              }}
                            />

                            <div style={{ padding: "10px" }}>
                              <p
                                style={{
                                  fontSize: "12px",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  margin: "0 0 8px",
                                }}
                              >
                                {image.file.name}
                              </p>

                              <button
                                type="button"
                                onClick={() =>
                                  removeSelectedImage(index)
                                }
                                style={{
                                  width: "100%",
                                  padding: "7px",
                                  color: "#dc2626",
                                  cursor: "pointer",
                                }}
                              >
                                <X
                                  size={13}
                                  style={{
                                    verticalAlign: "middle",
                                    marginRight: "5px",
                                  }}
                                />
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {editingProduct?.images?.length === 0 &&
                    selectedImages.length === 0 && (
                      <div
                        style={{
                          padding: "28px 15px",
                          textAlign: "center",
                          border: "1px dashed #d1d5db",
                          borderRadius: "8px",
                          color: "#6b7280",
                        }}
                      >
                        <Image
                          size={30}
                          style={{ marginBottom: "8px" }}
                        />

                        <p style={{ margin: 0 }}>
                          No images have been added to this product.
                        </p>
                      </div>
                    )}

                  {imageError && (
                    <div
                      className="admin-products-error"
                      style={{ marginTop: "12px" }}
                    >
                      {imageError}
                    </div>
                  )}

                  {imageUploading && (
                    <p
                      style={{
                        fontSize: "13px",
                        marginTop: "12px",
                      }}
                    >
                      Uploading product images...
                    </p>
                  )}
                </section>

                {formError && (
                  <div className="admin-products-error">
                    {formError}
                  </div>
                )}

                <div className="admin-product-modal-actions">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={
                      saving ||
                      imageUploading ||
                      !!imageActionLoading
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      imageUploading ||
                      !!imageActionLoading
                    }
                  >
                    {saving
                      ? "Saving..."
                      : imageUploading
                        ? "Uploading Images..."
                        : editingProduct
                          ? "Save Changes"
                          : "Create Product"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminProducts;