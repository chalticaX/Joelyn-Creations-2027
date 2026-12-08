import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Store,
} from "lucide-react";

function AdminSidebar() {
  const navigation = [
    { name: "Dashboard", path: "/admin", icon: LayoutDashboard, end: true },
    { name: "Products", path: "/admin/products", icon: Package },
  ];

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <h2>Joelyn Creations</h2>
        <span>Administration</span>
      </div>

      <div className="admin-sidebar-section">
        <p className="admin-sidebar-label">MAIN MENU</p>

        <nav>
          {navigation.map(({ name, path, icon: Icon, end }) => (
            <NavLink
              key={name}
              to={path}
              end={end}
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="admin-sidebar-bottom">
        <NavLink to="/" className="admin-store-link">
          <Store size={18} />
          <span>View Store</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default AdminSidebar;