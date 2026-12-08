import React, { useEffect, useState } from "react";
import {
  Package,
  Users,
  ShoppingBag,
  Clock,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import AdminSidebar from "../../components/admin/AdminSidebar";
import AdminHeader from "../../components/admin/AdminHeader";

import "./AdminDashboard.css";

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setError("");

      const response = await api.get("/admin/dashboard/overview");

      setDashboard(response.data.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to retrieve dashboard information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const statistics = dashboard?.statistics;

  const cards = [
    {
      title: "Active Products",
      value: statistics?.totalProducts ?? 0,
      icon: Package,
      description: "Published artworks",
    },
    {
      title: "Total Customers",
      value: statistics?.totalCustomers ?? 0,
      icon: Users,
      description: "Registered customers",
    },
    {
      title: "Total Orders",
      value: statistics?.totalOrders ?? 0,
      icon: ShoppingBag,
      description: "All recorded orders",
    },
    {
      title: "Pending Orders",
      value: statistics?.pendingOrders ?? 0,
      icon: Clock,
      description: "Awaiting processing",
    },
  ];

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const formatCurrency = (amount, currency = "USD") =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(amount));

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard-content">
          <div className="admin-dashboard-heading">
            <div>
              <h2>Overview</h2>
              <p>Monitor your store's performance and activity.</p>
            </div>

            <button
              className="admin-refresh-button"
              onClick={fetchDashboard}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {error && (
            <div className="admin-dashboard-error">
              {error}
            </div>
          )}

          <section className="admin-statistics-grid">
            {cards.map(({ title, value, icon: Icon, description }) => (
              <div className="admin-stat-card" key={title}>
                <div className="admin-stat-top">
                  <span>{title}</span>
                  <div className="admin-stat-icon">
                    <Icon size={21} />
                  </div>
                </div>

                <h3>
                  {loading ? "—" : value.toLocaleString()}
                </h3>

                <p>{description}</p>
              </div>
            ))}
          </section>

          <section className="admin-revenue-card">
            <div>
              <span>Total Revenue</span>
              <h2>
                {loading
                  ? "Loading..."
                  : formatCurrency(statistics?.totalRevenue ?? 0)}
              </h2>
              <p>Based on successfully paid, non-cancelled orders.</p>
            </div>

            <div className="admin-revenue-icon">
              <ShoppingBag size={28} />
            </div>
          </section>

          <section className="admin-recent-orders">
            <div className="admin-section-heading">
              <div>
                <h2>Recent Orders</h2>
                <p>Your latest customer transactions.</p>
              </div>
            </div>

            {loading ? (
              <div className="admin-table-message">
                Loading recent orders...
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dashboard?.recentOrders?.length > 0 ? (
                      dashboard.recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td>{order.orderNumber}</td>
                          <td>{order.customerEmail}</td>
                          <td>{formatDate(order.createdAt)}</td>
                          <td>
                            {formatCurrency(order.total, order.currency)}
                          </td>
                          <td>
                            <span
                              className={`admin-order-status ${order.status.toLowerCase()}`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="admin-empty-orders">
                          No orders have been recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;