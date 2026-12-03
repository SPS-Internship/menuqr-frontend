
import { NavLink, useNavigate } from "react-router-dom";
import { useAdminProfile } from "../../context/AdminProfileContext";
import api from "../../services/api";
import "./AdminSidebar.css";

function AdminSidebar() {
  const { profile } = useAdminProfile();
  const navigate = useNavigate();

  // Data restoran dari AdminProfileContext
  const restaurant = profile?.restaurant;

  const menuItems = [
    { label: "Dashboard", path: "/admin/dashboard", icon: "⌂" },
    { label: "Menu", path: "/admin/menu", icon: "▦" },
    { label: "Kategori", path: "/admin/category", icon: "☷" },
    { label: "Variant", path: "/admin/variant", icon: "◈" },
    { label: "Add-on", path: "/admin/addon", icon: "+" },
    { label: "Pesanan", path: "/admin/orders", icon: "▤" },
    { label: "Meja & QR", path: "/admin/tables", icon: "▣" },
    { label: "Promo", path: "/admin/promo", icon: "%" },
    { label: "Report", path: "/admin/report", icon: "report" },
  ];

  // ==========================================
  // LOGOUT ADMIN
  // ==========================================

  const handleLogout = async () => {
    let restaurantSlug = null;

    const savedRestaurant = localStorage.getItem("adminRestaurant");

    if (savedRestaurant) {
      try {
        const parsedRestaurant = JSON.parse(savedRestaurant);
        restaurantSlug = parsedRestaurant?.slug || null;
      } catch (error) {
        console.error("Gagal membaca adminRestaurant:", error);
      }
    }

    if (!restaurantSlug) {
      restaurantSlug = restaurant?.slug || null;
    }

    try {
      await api.post("/logout");
    } catch (error) {
      console.error("Logout backend gagal:", error);
    } finally {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminProfile");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRestaurant");

      navigate(
        `/admin/login/${restaurantSlug || "hoshi-ramen"}`,
        { replace: true }
      );
    }
  };

  // ==========================================
  // INISIAL NAMA RESTORAN
  // ==========================================

  const getInitials = (name) => {
    if (!name) return "R";

    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <aside className="admin-sidebar">

      {/* BRAND RESTORAN */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-logo">
          {restaurant?.logo ? (
            <img
              src={restaurant.logo}
              alt={restaurant?.name || "Restaurant"}
            />
          ) : (
            <span>{getInitials(restaurant?.name)}</span>
          )}
        </div>

        <div className="sidebar-brand-info">
          <h2>{restaurant?.name || "Restaurant"}</h2>
          <span>RESTAURANT MANAGEMENT</span>
        </div>
      </div>

      <div className="sidebar-divider" />

      {/* MAIN MENU */}
      <div className="sidebar-section-title">
        <span>MENU UTAMA</span>
      </div>

      <nav className="sidebar-navigation">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-link-icon">
              {item.icon === "report" ? (
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M4 19V5M4 19H21"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M7 15L11 11L14 13L20 7"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M16 7H20V11"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                item.icon
              )}
            </span>

            <span className="sidebar-link-label">
              {item.label}
            </span>

            <span className="sidebar-active-indicator" />
          </NavLink>
        ))}
      </nav>

      {/* SYSTEM */}
      <div className="sidebar-section-title sidebar-system-title">
        <span>PREFERENSI</span>
      </div>

      {/* SETTINGS */}
      <NavLink
        to="/admin/settings"
        className={({ isActive }) =>
          `sidebar-link ${isActive ? "active" : ""}`
        }
      >
        <span className="sidebar-link-icon sidebar-settings-icon">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M12 8.5A3.5 3.5 0 1 0 12 15.5A3.5 3.5 0 0 0 12 8.5Z"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="M19.4 13.5A7.8 7.8 0 0 0 19.4 10.5L21 9.3L19.3 6.4L17.4 7.1A7.8 7.8 0 0 0 14.8 5.6L14.5 3.5H9.5L9.2 5.6A7.8 7.8 0 0 0 6.6 7.1L4.7 6.4L3 9.3L4.6 10.5A7.8 7.8 0 0 0 4.6 13.5L3 14.7L4.7 17.6L6.6 16.9A7.8 7.8 0 0 0 9.2 18.4L9.5 20.5H14.5L14.8 18.4A7.8 7.8 0 0 0 17.4 16.9L19.3 17.6L21 14.7L19.4 13.5Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        <span className="sidebar-link-label">Settings</span>
        <span className="sidebar-active-indicator" />
      </NavLink>

      <div className="sidebar-spacer" />

      {/* ADMIN PROFILE */}
      <div className="sidebar-bottom">

        <div className="sidebar-profile">
          <img
            src={
              profile?.photo ||
              "https://ui-avatars.com/api/?name=Admin&background=9f2740&color=fff"
            }
            alt="Admin"
            className="sidebar-profile-photo"
          />

          <div className="sidebar-profile-info">
            <strong>{profile?.name || "Admin"}</strong>
            <span>{profile?.role || "Administrator"}</span>
          </div>

          <span className="sidebar-profile-status" />
        </div>

        {/* LOGOUT */}
        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-logout"
        >
          <span className="sidebar-link-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M10 4H5.5C4.67 4 4 4.67 4 5.5V18.5C4 19.33 4.67 20 5.5 20H10"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M14 8L18 12L14 16M18 12H9"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          <span>Logout</span>
        </button>

        {/* FOOTER */}
        <div className="sidebar-footer">
          <span>POWERED BY</span>
          <strong>RESTAURANT SYSTEM</strong>
        </div>

      </div>
    </aside>
  );
}

export default AdminSidebar;
