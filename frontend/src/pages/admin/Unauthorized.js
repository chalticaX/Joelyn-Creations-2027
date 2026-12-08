import React from "react";
import { Link } from "react-router-dom";

function Unauthorized() {
  return (
    <div style={{ textAlign: "center", padding: "100px 20px" }}>
      <h1>403 — Access Denied</h1>
      <p>You do not have permission to access this resource.</p>
      <Link to="/">Return to Store</Link>
    </div>
  );
}

export default Unauthorized;