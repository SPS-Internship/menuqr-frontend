
import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";
import api from "../../services/api";
import { useAdminProfile } from "../../context/AdminProfileContext";
import "./DashboardPage.css";

// ==========================================
// KOMPONEN IKON SVG
// ==========================================

function DashboardIcon({ type }) {
  const commonProps = {
    width: 23,
    height: 23,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const icons = {
    orders: (
      <>
        <path d="M8 3H5.5A1.5 1.5 0 0 0 4 4.5v15A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-15A1.5 1.5 0 0 0 18.5 3H16" />
        <path d="M9 3h6v4H9z" />
        <path d="M8 12h8M8 16h8" />
      </>
    ),
    pending: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    completed: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    sales: (
      <>
        <path d="M4 19V5M4 19h16" />
        <path d="m7 15 4-4 3 2 5-6" />
        <path d="M15 7h4v4" />
      </>
    ),
    restaurant: (
      <>
        <path d="M3 21h18M5 21V8h14v13" />
        <path d="M3 8h18L19 3H5L3 8Z" />
        <path d="M9 21v-6h6v6" />
      </>
    ),
  };

  return <svg {...commonProps}>{icons[type]}</svg>;
}

// ==========================================
// DASHBOARD PAGE
// ==========================================

function DashboardPage() {
  const { profile } = useAdminProfile();

  const restaurantName =
    profile?.restaurant?.name || "Restaurant";

  const [dashboard, setDashboard] = useState({
    total_orders: 0,
    pending_orders: 0,
    completed_orders: 0,
    cancelled_orders: 0,
    total_sales: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // AMBIL DATA DASHBOARD
  // ==========================================

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/dashboard");

        setDashboard({
          total_orders:
            Number(response.data?.total_orders) || 0,
          pending_orders:
            Number(response.data?.pending_orders) || 0,
          completed_orders:
            Number(response.data?.completed_orders) || 0,
          cancelled_orders:
            Number(response.data?.cancelled_orders) || 0,
          total_sales:
            Number(response.data?.total_sales) || 0,
        });
      } catch (error) {
        console.error(
          "Gagal mengambil data dashboard:",
          error
        );

        setError(
          "Data dashboard gagal dimuat. Pastikan backend dan database aktif."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  // ==========================================
  // FORMAT RUPIAH
  // ==========================================

  const formatRupiah = (value) => {
    return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
  };

  // ==========================================
  // TOTAL STATUS PESANAN
  // ==========================================

  const totalStatusOrders =
    dashboard.pending_orders +
    dashboard.completed_orders +
    dashboard.cancelled_orders;

  // ==========================================
  // PERSENTASE STATUS
  // ==========================================

  const getPercentage = (value) => {
    if (totalStatusOrders === 0) {
      return 0;
    }

    return Math.round(
      (value / totalStatusOrders) * 100
    );
  };

  // ==========================================
  // DATA KARTU STATISTIK
  // ==========================================

  const statistics = [
    {
      title: "Total Pesanan",
      value: dashboard.total_orders.toLocaleString("id-ID"),
      description: "Total seluruh pesanan",
      icon: "orders",
      color: "maroon",
    },
    {
      title: "Pesanan Pending",
      value: dashboard.pending_orders.toLocaleString("id-ID"),
      description: "Menunggu proses",
      icon: "pending",
      color: "gold",
    },
    {
      title: "Pesanan Selesai",
      value: dashboard.completed_orders.toLocaleString("id-ID"),
      description: "Pesanan berhasil diselesaikan",
      icon: "completed",
      color: "green",
    },
    {
      title: "Total Penjualan",
      value: formatRupiah(dashboard.total_sales),
      description: "Dari pesanan yang selesai",
      icon: "sales",
      color: "dark",
    },
  ];

  // ==========================================
  // DATA STATUS PESANAN
  // ==========================================

  const orderStatuses = [
    {
      label: "Pending",
      value: dashboard.pending_orders,
      percentage: getPercentage(dashboard.pending_orders),
      color: "pending",
    },
    {
      label: "Selesai",
      value: dashboard.completed_orders,
      percentage: getPercentage(dashboard.completed_orders),
      color: "completed",
    },
    {
      label: "Dibatalkan",
      value: dashboard.cancelled_orders,
      percentage: getPercentage(dashboard.cancelled_orders),
      color: "cancelled",
    },
  ];

  return (
    <div className="admin-dashboard-layout">
      <AdminSidebar />

      <main className="admin-dashboard-main">
        {loading ? (
          <div className="dashboard-loading">
            <div className="dashboard-spinner" />
            <p>Memuat data dashboard...</p>
          </div>
        ) : (
          <>
            {/* HEADER */}
            <header className="dashboard-header">
              <div>
                <span className="dashboard-eyebrow">
                  RESTAURANT MANAGEMENT
                </span>

                <h1>Dashboard</h1>

                <p>
                  Selamat datang di panel administrasi{" "}
                  <strong>{restaurantName}</strong>.
                  Berikut ringkasan data restoran Anda.
                </p>
              </div>

              <div className="dashboard-header-brand">
                <div className="dashboard-header-brand-icon">
                  <DashboardIcon type="restaurant" />
                </div>

                <div>
                  <span>RESTORAN AKTIF</span>
                  <strong>{restaurantName}</strong>
                </div>
              </div>
            </header>

            {/* ERROR */}
            {error && (
              <div className="dashboard-error">
                <span>!</span>
                <p>{error}</p>
              </div>
            )}

            {/* STATISTICS */}
            <section className="dashboard-section">
              <div className="dashboard-section-heading">
                <div>
                  <span className="dashboard-section-label">
                    OVERVIEW
                  </span>
                  <h2>Ringkasan Statistik</h2>
                  <p>
                    Gambaran umum aktivitas dan penjualan restoran
                  </p>
                </div>
              </div>

              <div className="dashboard-stat-grid">
                {statistics.map((item) => (
                  <div
                    className="dashboard-stat-card"
                    key={item.title}
                  >
                    <div className="dashboard-stat-top">
                      <div
                        className={`dashboard-stat-icon ${item.color}`}
                      >
                        <DashboardIcon type={item.icon} />
                      </div>

                      <span className="dashboard-stat-dot" />
                    </div>

                    <p className="dashboard-stat-title">
                      {item.title}
                    </p>

                    <h3 className="dashboard-stat-value">
                      {item.value}
                    </h3>

                    <span className="dashboard-stat-description">
                      {item.description}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* ORDER STATUS AND SUMMARY */}
            <section className="dashboard-content-grid">
              {/* ORDER STATUS */}
              <div className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="dashboard-section-label">
                      ORDER ANALYTICS
                    </span>
                    <h2>Status Pesanan</h2>
                    <p>
                      Distribusi status pesanan dari database
                    </p>
                  </div>

                  <div className="dashboard-panel-icon">
                    <DashboardIcon type="orders" />
                  </div>
                </div>

                <div className="dashboard-order-total">
                  <div>
                    <span>Total status terhitung</span>
                    <strong>
                      {totalStatusOrders.toLocaleString("id-ID")}
                    </strong>
                  </div>

                  <span className="dashboard-order-total-badge">
                    Pesanan
                  </span>
                </div>

                <div className="dashboard-status-list">
                  {orderStatuses.map((status) => (
                    <div
                      className="dashboard-status-item"
                      key={status.label}
                    >
                      <div className="dashboard-status-info">
                        <div className="dashboard-status-name">
                          <span
                            className={`dashboard-status-dot ${status.color}`}
                          />
                          <span>{status.label}</span>
                        </div>

                        <strong>
                          {status.value.toLocaleString("id-ID")}
                          <span> ({status.percentage}%)</span>
                        </strong>
                      </div>

                      <div className="dashboard-progress-track">
                        <div
                          className={`dashboard-progress-bar ${status.color}`}
                          style={{
                            width: `${status.percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="dashboard-status-note">
                  Persentase dihitung berdasarkan total seluruh
                  status pesanan yang tersedia.
                </div>
              </div>

              {/* ORDER SUMMARY */}
              <div className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <span className="dashboard-section-label">
                      ORDER SUMMARY
                    </span>
                    <h2>Ringkasan Pesanan</h2>
                    <p>
                      Rincian jumlah pesanan berdasarkan status
                    </p>
                  </div>
                </div>

                <div className="dashboard-summary-list">
                  <div className="dashboard-summary-row">
                    <span>Total pesanan</span>
                    <strong>
                      {dashboard.total_orders.toLocaleString("id-ID")}
                    </strong>
                  </div>

                  <div className="dashboard-summary-row">
                    <span>Pesanan selesai</span>
                    <strong className="summary-green">
                      {dashboard.completed_orders.toLocaleString("id-ID")}
                    </strong>
                  </div>

                  <div className="dashboard-summary-row">
                    <span>Pesanan pending</span>
                    <strong className="summary-gold">
                      {dashboard.pending_orders.toLocaleString("id-ID")}
                    </strong>
                  </div>

                  <div className="dashboard-summary-row">
                    <span>Pesanan dibatalkan</span>
                    <strong className="summary-maroon">
                      {dashboard.cancelled_orders.toLocaleString("id-ID")}
                    </strong>
                  </div>
                </div>

                <div className="dashboard-revenue-box">
                  <div className="dashboard-revenue-icon">
                    <DashboardIcon type="sales" />
                  </div>

                  <div>
                    <span>Total Penjualan</span>
                    <strong>
                      {formatRupiah(dashboard.total_sales)}
                    </strong>
                    <small>Dari pesanan yang selesai</small>
                  </div>
                </div>
              </div>
            </section>

            {/* DASHBOARD INFORMATION */}
            <section className="dashboard-panel dashboard-information">
              <div className="dashboard-panel-heading">
                <div>
                  <span className="dashboard-section-label">
                    SYSTEM INFORMATION
                  </span>
                  <h2>Informasi Dashboard</h2>
                  <p>
                    Ringkasan informasi dari data API dashboard
                  </p>
                </div>

                <span className="dashboard-data-badge">
                  <span />
                  Data Asli
                </span>
              </div>

              <div className="dashboard-information-grid">
                <div className="dashboard-information-card">
                  <span>Total Status Terhitung</span>
                  <strong>
                    {totalStatusOrders.toLocaleString("id-ID")}
                  </strong>
                  <small>Jumlah seluruh status pesanan</small>
                </div>

                <div className="dashboard-information-card">
                  <span>Persentase Pesanan Selesai</span>
                  <strong className="summary-green">
                    {getPercentage(dashboard.completed_orders)}%
                  </strong>
                  <small>Dari total status pesanan</small>
                </div>

                <div className="dashboard-information-card">
                  <span>Total Penjualan</span>
                  <strong className="information-sales">
                    {formatRupiah(dashboard.total_sales)}
                  </strong>
                  <small>Penjualan dari pesanan selesai</small>
                </div>
              </div>
            </section>

            {/* FOOTER */}
            <footer className="dashboard-footer">
              <span>
                {restaurantName} · Admin Dashboard
              </span>
              <span>Restaurant Management System</span>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;
