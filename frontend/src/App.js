import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import Hero from "./components/Hero";
import Market from "./pages/Market";
import ProductDetails from "./pages/ProductDetails";
import Checkout from "./pages/Checkout";
import Wishlist from "./pages/Wishlist";

import AdminLogin from "./pages/admin/AdminLogin";
import Unauthorized from "./pages/admin/Unauthorized";
import AdminProtectedRoute from "./components/admin/AdminProtectedRoute";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import { AuthProvider } from "./context/AuthContext";

import "./App.css";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Hero />} />
          <Route path="/market" element={<Market />} />
          <Route path="/product/:productId" element={<ProductDetails />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/wishlist" element={<Wishlist />} />

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route element={<AdminProtectedRoute />}>
            <Route
              path="/admin"
              element={<AdminDashboard/>}
            />
            <Route path="/admin" element={<AdminDashboard />} />
<Route path="/admin/products" element={<AdminProducts />} />
          </Route>

          <Route
            path="*"
            element={
              <div className="not-found">
                <h1>404</h1>
                <p>Sorry, this page could not be found.</p>
                <Link to="/">Return Home</Link>
              </div>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;