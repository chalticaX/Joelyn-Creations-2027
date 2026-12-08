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

  const openCreateForm = () => {
    setEditingProduct(null);
    setFormData(initialFormData);
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setFormData(initialFormData);
    setFormError("");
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
    setEditingProduct(product);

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
    setShowForm(true);
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        ...formData,
        price: Number(formData.price),
      };

      if (formData.type === "PHYSICAL") {
        payload.stockQuantity = Number(formData.stockQuantity);
      } else {
        delete payload.stockQuantity;
      }

      if (editingProduct) {
        await api.patch(
          `/admin/products/${editingProduct.id}`,
          payload
        );
      } else {
        await api.post("/admin/products", payload);
      }

      setFormData(initialFormData);
      setEditingProduct(null);
      setShowForm(false);

      await fetchProducts();
    } catch (error) {
      setFormError(
        error.response?.data?.message || "Unable to save product."
      );
    } finally {
      setSaving(false);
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
        error.response?.data?.message || "Unable to delete product."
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
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="admin-product-identity">
                            {product.images?.[0]?.imageUrl ? (
                              <img
                                src={product.images[0].imageUrl}
                                alt={
                                  product.images[0].altText || product.name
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
                          {formatCurrency(product.price, product.currency)}
                        </td>

                        <td>
                          {product.type === "DIGITAL"
                            ? "Unlimited"
                            : product.stockQuantity ?? 0}
                        </td>

                        <td>
                          <span
                            className={`admin-product-status ${
                              product.isActive ? "published" : "unpublished"
                            }`}
                          >
                            {product.isActive ? "Published" : "Unpublished"}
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
                              {product.isActive ? "Unpublish" : "Publish"}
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
                    ))}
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
            <div className="admin-product-modal">
              <div className="admin-product-modal-header">
                <div>
                  <h2>
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h2>
                  <p>
                    {editingProduct
                      ? "Update your artwork details."
                      : "Add a new artwork to your store inventory."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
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

                {formError && (
                  <div className="admin-products-error">
                    {formError}
                  </div>
                )}

                <div className="admin-product-modal-actions">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button type="submit" disabled={saving}>
                    {saving
                      ? "Saving..."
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