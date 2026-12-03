
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import AdminSidebar from "../../components/admin/AdminSidebar";
import "./ReportPage.css";

function ReportPage() {
  const [period, setPeriod] = useState("7");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================
  // AMBIL DATA REPORT
  // =========================
  const fetchReport = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reports/sales");
      setReport(response.data);
    } catch (err) {
      console.error("Gagal mengambil laporan:", err);
      setError(
        "Data laporan belum dapat dimuat. Pastikan backend sedang berjalan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  // =========================
  // DATA ORDER
  // =========================
  const allOrders = useMemo(() => {
    return Array.isArray(report?.data) ? report.data : [];
  }, [report]);

  // =========================
  // FILTER PERIODE
  // =========================
  const filteredOrders = useMemo(() => {
    if (!allOrders.length) return [];

    const now = new Date();
    const startDate = new Date(now);

    if (period === "7") {
      startDate.setDate(now.getDate() - 6);
    } else if (period === "30") {
      startDate.setDate(now.getDate() - 29);
    } else if (period === "month") {
      startDate.setDate(1);
    } else if (period === "year") {
      startDate.setMonth(0);
      startDate.setDate(1);
    }

    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);

    return allOrders.filter((order) => {
      if (!order.created_at) return false;

      const orderDate = new Date(order.created_at);

      return (
        !Number.isNaN(orderDate.getTime()) &&
        orderDate >= startDate &&
        orderDate <= endDate
      );
    });
  }, [allOrders, period]);

  // =========================
  // SUMMARY
  // =========================
  const totalOrders = filteredOrders.length;

  const totalSales = filteredOrders.reduce(
    (total, order) => total + Number(order.total || 0),
    0
  );

  const averageOrder =
    totalOrders > 0
      ? Math.round(totalSales / totalOrders)
      : 0;

  // =========================
  // FORMAT DATA
  // =========================
  const formatRupiah = (value) => {
    return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
  };

  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString("id-ID");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // =========================
  // DATA PENJUALAN HARIAN
  // =========================
  const dailySales = useMemo(() => {
    const grouped = {};

    filteredOrders.forEach((order) => {
      if (!order.created_at) return;

      const date = new Date(order.created_at);

      if (Number.isNaN(date.getTime())) return;

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      if (!grouped[key]) {
        grouped[key] = {
          date: key,
          label: date.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
          }),
          total: 0,
          orders: 0,
          menu_sold: 0,
        };
      }

      grouped[key].total += Number(order.total || 0);
      grouped[key].orders += 1;

      if (Array.isArray(order.items)) {
        order.items.forEach((item) => {
          grouped[key].menu_sold += Number(item.quantity || 0);
        });
      }
    });

    return Object.values(grouped).sort(
      (a, b) => a.date.localeCompare(b.date)
    );
  }, [filteredOrders]);

  // =========================
  // MENU TERLARIS
  // =========================
  const topMenus = useMemo(() => {
    const menuMap = {};

    filteredOrders.forEach((order) => {
      if (!Array.isArray(order.items)) return;

      order.items.forEach((item) => {
        const menu = item.menu;

        if (!menu) return;

        const menuId = menu.id;

        if (!menuMap[menuId]) {
          menuMap[menuId] = {
            id: menu.id,
            name: menu.name,
            total_sold: 0,
            total_sales: 0,
          };
        }

        menuMap[menuId].total_sold += Number(item.quantity || 0);
        menuMap[menuId].total_sales += Number(item.subtotal || 0);
      });
    });

    return Object.values(menuMap).sort(
      (a, b) => b.total_sold - a.total_sold
    );
  }, [filteredOrders]);

  // =========================
  // NILAI MAKSIMAL GRAFIK
  // =========================
  const maxSale = useMemo(() => {
    if (!dailySales.length) return 1;

    return Math.max(
      ...dailySales.map((item) => Number(item.total || 0)),
      1
    );
  }, [dailySales]);

  // =========================
  // EXPORT EXCEL / PDF
  // =========================
  const handleExport = async (type) => {
    try {
      const response = await api.get(
        `/reports/sales/${type}`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download =
        type === "excel"
          ? "laporan-penjualan.xlsx"
          : "laporan-penjualan.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Gagal export laporan:", err);
      alert("Laporan belum dapat diekspor.");
    }
  };

  const periodLabel = {
    "7": "7 Hari Terakhir",
    "30": "30 Hari Terakhir",
    month: "Bulan Ini",
    year: "Tahun Ini",
  };

  return (
    <div className="report-layout">
      <AdminSidebar />

      <main className="admin-report-page">
        <div className="admin-report-container">
          {/* HEADER */}
          <header className="admin-report-header">
            <div className="report-heading">
              <div className="admin-breadcrumb">
                <span>LAPORAN</span>
                <span className="breadcrumb-separator">/</span>
                ANALISIS PENJUALAN
              </div>

              <h1>Laporan Penjualan</h1>

              <p>
                Pantau performa penjualan dan aktivitas pesanan restoran.
              </p>
            </div>

            <div className="admin-report-actions">
              <button
                type="button"
                className="report-export-button"
                onClick={() => handleExport("excel")}
              >
                <span className="export-icon">↓</span>
                Export Excel
              </button>

              <button
                type="button"
                className="report-export-primary"
                onClick={() => handleExport("pdf")}
              >
                <span className="export-icon">↓</span>
                Export PDF
              </button>
            </div>
          </header>

          {/* FILTER */}
          <section className="report-filter-card">
            <div className="report-filter-title">
              <span>PERIODE LAPORAN</span>
              <strong>Pilih rentang waktu</strong>
            </div>

            <div className="report-period-buttons">
              {[
                { value: "7", label: "7 Hari" },
                { value: "30", label: "30 Hari" },
                { value: "month", label: "Bulan Ini" },
                { value: "year", label: "Tahun Ini" },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={period === item.value ? "active" : ""}
                  onClick={() => setPeriod(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="report-refresh-button"
              onClick={fetchReport}
              disabled={loading}
            >
              <span className={loading ? "refresh-icon spinning" : "refresh-icon"}>
                ↻
              </span>
              {loading ? "Memuat..." : "Refresh"}
            </button>
          </section>

          {/* ERROR */}
          {error && (
            <div className="report-error">
              <div className="report-error-icon">!</div>
              <div>
                <strong>Data belum tersedia</strong>
                <span>{error}</span>
              </div>
              <button type="button" onClick={fetchReport}>
                Coba lagi
              </button>
            </div>
          )}

          {/* SUMMARY */}
          <section className="report-summary-grid">
            <article className="report-summary-card">
              <div className="report-summary-icon sales-icon">Rp</div>
              <div className="report-summary-content">
                <span>TOTAL PENJUALAN</span>
                <strong>{loading ? "..." : formatRupiah(totalSales)}</strong>
                <small>Pendapatan dari pesanan</small>
              </div>
            </article>

            <article className="report-summary-card">
              <div className="report-summary-icon orders-icon">#</div>
              <div className="report-summary-content">
                <span>JUMLAH PESANAN</span>
                <strong>{loading ? "..." : formatNumber(totalOrders)}</strong>
                <small>Pesanan pada periode terpilih</small>
              </div>
            </article>

            <article className="report-summary-card">
              <div className="report-summary-icon average-icon">↗</div>
              <div className="report-summary-content">
                <span>RATA-RATA PESANAN</span>
                <strong>{loading ? "..." : formatRupiah(averageOrder)}</strong>
                <small>Nilai rata-rata setiap pesanan</small>
              </div>
            </article>

            <article className="report-summary-card">
              <div className="report-summary-icon best-icon">★</div>
              <div className="report-summary-content">
                <span>MENU TERLARIS</span>
                <strong className="report-best-menu">
                  {topMenus.length > 0 ? topMenus[0].name : "-"}
                </strong>
                <small>
                  {topMenus.length > 0
                    ? `${formatNumber(topMenus[0].total_sold)} terjual`
                    : "Belum ada data menu"}
                </small>
              </div>
            </article>
          </section>

          {/* CHART & TOP MENU */}
          <section className="report-main-grid">
            <div className="report-chart-card">
              <div className="report-card-header">
                <div>
                  <span>PERFORMANCE</span>
                  <h2>Penjualan {periodLabel[period]}</h2>
                </div>

                <div className="report-chart-legend">
                  <span />
                  Penjualan
                </div>
              </div>

              {loading ? (
                <div className="report-loading-state">
                  Memuat grafik penjualan...
                </div>
              ) : (
                <div className="report-chart">
                  <div className="report-y-axis">
                    <span>{formatRupiah(maxSale)}</span>
                    <span>{formatRupiah(maxSale / 2)}</span>
                    <span>Rp 0</span>
                  </div>

                  <div className="report-chart-area">
                    <div className="report-grid-line top" />
                    <div className="report-grid-line middle" />
                    <div className="report-grid-line bottom" />

                    <div className="report-bars">
                      {dailySales.length > 0 ? (
                        dailySales.map((item, index) => {
                          const value = Number(item.total || 0);
                          const height = Math.max(
                            (value / maxSale) * 100,
                            3
                          );

                          return (
                            <div
                              className="report-bar-column"
                              key={item.date || index}
                              title={`${item.label}: ${formatRupiah(value)}`}
                            >
                              <div className="report-bar-value">
                                {formatRupiah(value)}
                              </div>

                              <div
                                className="report-bar"
                                style={{ height: `${height}%` }}
                              />

                              <span>{item.label}</span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="report-no-chart">
                          Belum ada data penjualan pada periode ini.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* TOP MENU */}
            <div className="report-top-menu-card">
              <div className="report-card-header">
                <div>
                  <span>PERFORMANCE MENU</span>
                  <h2>Menu Terlaris</h2>
                </div>

                <span className="report-today-label">TOP 5</span>
              </div>

              <div className="report-top-menu-list">
                {loading ? (
                  <div className="report-empty-list">
                    Memuat data menu...
                  </div>
                ) : topMenus.length > 0 ? (
                  topMenus.slice(0, 5).map((menu, index) => (
                    <div className="report-top-menu-item" key={menu.id || index}>
                      <div className={`report-ranking rank-${index + 1}`}>
                        {String(index + 1).padStart(2, "0")}
                      </div>

                      <div className="report-menu-info">
                        <strong>{menu.name || "Menu"}</strong>
                        <span>
                          {formatNumber(menu.total_sold)} terjual
                        </span>
                      </div>

                      <div className="report-menu-sales">
                        {formatRupiah(menu.total_sales)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="report-empty-list">
                    Belum ada data menu.
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* DETAIL TABLE */}
          <section className="report-table-card">
            <div className="report-card-header">
              <div>
                <span>DETAIL LAPORAN</span>
                <h2>Ringkasan Penjualan</h2>
              </div>

              <span className="report-period-label">
                {periodLabel[period]}
              </span>
            </div>

            <div className="report-table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>TANGGAL</th>
                    <th>PESANAN</th>
                    <th>MENU TERJUAL</th>
                    <th>TOTAL PENJUALAN</th>
                    <th>RATA-RATA</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="report-table-empty">
                        Memuat data laporan...
                      </td>
                    </tr>
                  ) : dailySales.length > 0 ? (
                    dailySales.map((item, index) => {
                      const sales = Number(item.total || 0);
                      const orders = Number(item.orders || 0);
                      const menuSold = Number(item.menu_sold || 0);
                      const average = orders > 0 ? sales / orders : 0;

                      return (
                        <tr key={item.date || index}>
                          <td>{formatDate(item.date)}</td>
                          <td>{formatNumber(orders)}</td>
                          <td>{formatNumber(menuSold)}</td>
                          <td>
                            <strong>{formatRupiah(sales)}</strong>
                          </td>
                          <td>{formatRupiah(average)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="report-table-empty">
                        Belum ada data laporan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="report-table-footer">
              <span>
                Menampilkan <strong>{loading ? "..." : dailySales.length}</strong> hari
                laporan
              </span>
              <span>Periode: {periodLabel[period]}</span>
            </div>
          </section>

          {/* FOOTER */}
          <footer className="report-footer-info">
            <span>
              Data laporan mengikuti transaksi yang tercatat pada sistem.
            </span>
            <span>
              Terakhir diperbarui melalui tombol Refresh.
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default ReportPage;
