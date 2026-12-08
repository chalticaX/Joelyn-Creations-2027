import React from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, UserCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";


function AdminHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <header className="admin-header">
      <div>
        <h1>Dashboard</h1>
        <p>Welcome back to your administration panel.</p>
      </div>

      <div className="admin-header-user">
        <UserCircle size={34} />

        <div className="admin-header-user-info">
          <strong>{user?.name || "Administrator"}</strong>
          <span>Administrator</span>
        </div>

        <button
          type="button"
          className="admin-logout-button"
          onClick={handleLogout}
          title="Logout"
        > Logout
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}

export default AdminHeader;