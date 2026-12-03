
import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";
import api from "../../services/api";

import {
  getOrders,
  getOrderByCode,
  updateOrderStatus,
  updatePaymentStatus,
} from "../../services/ordersService";

import "./OrdersPage.css";

// =====================================
// KOMPONEN FOTO ITEM
// =====================================

function OrderItemImage({ src, name }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  if (!src || imageError) {
    return (
      <div className="orders-item-image-placeholder">
        🍽
      </div>
    );
  }

  return (
    <img
      className="orders-item-image"
      src={src}
      alt={name || "Foto menu"}
      loading="lazy"
      onError={() => setImageError(true)}
    />
  );
}

// =====================================
// HALAMAN PESANAN
// =====================================

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [printing, setPrinting] = useState(false);

  const [error, setError] = useState("");

  // =====================================
  // LOAD ORDERS
  // =====================================

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getOrders();

      const orderData =
        result?.data?.data ||
        result?.data?.orders ||
        result?.data ||
        result?.orders ||
        result ||
        [];

      setOrders(Array.isArray(orderData) ? orderData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data pesanan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // =====================================
  // HELPER
  // =====================================

  const getOrderCode = (order) => {
    return (
      order?.order_code ||
      order?.code ||
      `#${order?.id || "-"}`
    );
  };

  const getCustomerName = (order) => {
    return (
      order?.customer_name ||
      order?.customer?.name ||
      order?.name ||
      "-"
    );
  };

  const getTableName = (order) => {
    return (
      order?.table?.name ||
      order?.table?.table_number ||
      order?.table_name ||
      order?.table_code ||
      "-"
    );
  };

  const getTotal = (order) => {
    return (
      order?.total ??
      order?.grand_total ??
      order?.total_price ??
      0
    );
  };

  const getItemCount = (order) => {
    if (order?.items_count !== undefined) {
      return order.items_count;
    }

    if (order?.total_items !== undefined) {
      return order.total_items;
    }

    if (Array.isArray(order?.items)) {
      return order.items.reduce(
        (total, item) =>
          total + Number(item?.quantity || 1),
        0
      );
    }

    return 0;
  };

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  };

  const formatTime = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // =====================================
  // HELPER URL FOTO MENU
  // =====================================

  const getImageUrl = (image) => {
    if (!image) return null;

    // Jika backend mengirim object foto
    if (typeof image === "object") {
      image =
        image.url ||
        image.image_url ||
        image.path ||
        image.image_path ||
        null;
    }

    if (typeof image !== "string") {
      return null;
    }

    const imagePath = image.trim();

    if (!imagePath) return null;

    // URL lengkap atau data URL
    if (
      imagePath.startsWith("http://") ||
      imagePath.startsWith("https://") ||
      imagePath.startsWith("data:") ||
      imagePath.startsWith("blob:")
    ) {
      return imagePath;
    }

    // Mengambil alamat utama server Laravel dari api.js
    const baseURL = api.defaults.baseURL || window.location.origin;

    let serverOrigin;

    try {
      serverOrigin = new URL(baseURL, window.location.origin).origin;
    } catch {
      serverOrigin = window.location.origin;
    }

    // Menghapus slash di awal
    let cleanPath = imagePath.replace(/^\/+/, "");

    // Menghapus prefix public/ jika ada
    cleanPath = cleanPath.replace(/^public\//, "");

    // Jika path sudah mengandung storage
    if (cleanPath.startsWith("storage/")) {
      return `${serverOrigin}/${cleanPath}`;
    }

    // Jika path dimulai storage tanpa slash
    if (cleanPath.startsWith("app/public/")) {
      cleanPath = cleanPath.replace("app/public/", "");
    }

    // Path file gambar Laravel pada umumnya
    return `${serverOrigin}/storage/${cleanPath}`;
  };

  // =====================================
  // MENGAMBIL FOTO MENU DARI ITEM
  // =====================================

  const getItemImage = (item) => {
    const possibleImages = [
      item?.menu?.image_url,
      item?.menu?.image,
      item?.menu?.photo_url,
      item?.menu?.image_path,
      item?.menu?.photo,
      item?.menu?.thumbnail,

      item?.menu_image_url,
      item?.menu_image,
      item?.image_url,
      item?.image_path,
      item?.photo_url,
      item?.photo,
      item?.image,

      item?.product?.image_url,
      item?.product?.image,
      item?.product?.photo_url,
      item?.product?.image_path,
    ];

    const image = possibleImages.find((value) => {
      if (typeof value === "string") {
        return value.trim() !== "";
      }

      return (
        value &&
        typeof value === "object" &&
        Boolean(
          value.url ||
          value.image_url ||
          value.path ||
          value.image_path
        )
      );
    });

    return getImageUrl(image);
  };

  const getItemName = (item) => {
    return (
      item?.menu?.name ||
      item?.menu_name ||
      item?.product?.name ||
      item?.name ||
      "Menu"
    );
  };

  const getItemSubtotal = (item) => {
    return (
      item?.subtotal ??
      item?.total ??
      Number(item?.price || 0) *
        Number(item?.quantity || 1)
    );
  };

  // =====================================
  // STATUS PESANAN
  // =====================================

  const normalizeStatus = (status) => {
    if (!status) return "Baru";

    const value = String(status).toLowerCase();

    if (
      value === "pending" ||
      value === "baru" ||
      value === "new"
    ) {
      return "Baru";
    }

    if (
      value === "confirmed" ||
      value === "processing" ||
      value === "diproses" ||
      value === "process"
    ) {
      return "Diproses";
    }

    if (
      value === "completed" ||
      value === "selesai" ||
      value === "complete"
    ) {
      return "Selesai";
    }

    if (
      value === "cancelled" ||
      value === "canceled" ||
      value === "dibatalkan"
    ) {
      return "Dibatalkan";
    }

    return status;
  };

  // =====================================
  // STATUS PEMBAYARAN
  // =====================================

  const normalizePaymentStatus = (status) => {
    if (!status) return "Belum Dibayar";

    const value = String(status).toLowerCase();

    if (value === "paid") {
      return "Sudah Dibayar";
    }

    if (value === "unpaid") {
      return "Belum Dibayar";
    }

    return status;
  };

  // =====================================
  // SYARAT CETAK NOTA
  // =====================================

  const canPrintReceipt = (order) => {
    const isPaid =
      String(order?.payment_status || "").toLowerCase() === "paid";

    const isCancelled =
      normalizeStatus(order?.status) === "Dibatalkan";

    return isPaid && !isCancelled;
  };

  // =====================================
  // FILTER
  // =====================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderCode = getOrderCode(order).toLowerCase();
      const customer = getCustomerName(order).toLowerCase();
      const table = getTableName(order).toLowerCase();

      const keyword = search.toLowerCase();

      const matchSearch =
        orderCode.includes(keyword) ||
        customer.includes(keyword) ||
        table.includes(keyword);

      const status = normalizeStatus(order?.status);

      const matchStatus =
        statusFilter === "Semua" ||
        status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  // =====================================
  // STATISTIK
  // =====================================

  const totalOrders = orders.length;

  const newOrders = orders.filter(
    (order) => normalizeStatus(order?.status) === "Baru"
  ).length;

  const processingOrders = orders.filter(
    (order) => normalizeStatus(order?.status) === "Diproses"
  ).length;

  const completedOrders = orders.filter(
    (order) => normalizeStatus(order?.status) === "Selesai"
  ).length;

  const unpaidOrders = orders.filter(
    (order) =>
      String(order?.payment_status).toLowerCase() === "unpaid"
  ).length;

  // =====================================
  // DETAIL PESANAN
  // =====================================

  const handleDetail = async (order) => {
    try {
      setDetailLoading(true);
      setSelectedOrder(order);

      const orderCode = order?.order_code || order?.code;

      if (!orderCode) {
        return;
      }

      const result = await getOrderByCode(orderCode);

      const detail =
        result?.data?.data ||
        result?.data?.order ||
        result?.data ||
        result?.order ||
        result;

      setSelectedOrder(detail);

      // Pemeriksaan data item untuk membantu pengecekan foto
      console.log("DETAIL PESANAN:", detail);
      console.log("ITEM PESANAN:", detail?.items);
    } catch (err) {
      console.error("Gagal mengambil detail:", err);
      setSelectedOrder(order);
    } finally {
      setDetailLoading(false);
    }
  };

  // =====================================
  // CETAK NOTA PDF
  // =====================================

  const handlePrintReceipt = async (order) => {
    let printWindow = null;
    let pdfUrl = null;

    try {
      if (!order?.id) {
        alert("ID pesanan tidak ditemukan.");
        return;
      }

      printWindow = window.open("", "_blank");

      if (!printWindow) {
        alert(
          "Browser memblokir halaman cetak. Izinkan pop-up untuk website ini."
        );
        return;
      }

      setPrinting(true);

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Memuat Nota</title>
          </head>
          <body style="
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 30px;
          ">
            Sedang memuat nota...
          </body>
        </html>
      `);

      const response = await api.get(
        `/orders/${order.id}/receipt`,
        {
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob(
        [response.data],
        { type: "application/pdf" }
      );

      if (pdfBlob.size === 0) {
        throw new Error("File nota kosong.");
      }

      if (
        response.data?.type &&
        response.data.type !== "application/pdf"
      ) {
        throw new Error(
          "Server tidak mengembalikan file PDF."
        );
      }

      pdfUrl = URL.createObjectURL(pdfBlob);

      printWindow.location.replace(pdfUrl);

      const currentWindow = printWindow;

      const cleanupInterval = window.setInterval(() => {
        if (currentWindow.closed) {
          URL.revokeObjectURL(pdfUrl);
          window.clearInterval(cleanupInterval);
        }
      }, 1000);
    } catch (err) {
      console.error("Gagal mencetak nota:", err);

      if (printWindow && !printWindow.closed) {
        printWindow.close();
      }

      let errorMessage =
        "Gagal mengambil nota. Silakan coba kembali.";

      if (err.response?.data instanceof Blob) {
        try {
          const errorData = JSON.parse(
            await err.response.data.text()
          );

          errorMessage = errorData.message || errorMessage;
        } catch (parseError) {
          console.error(parseError);
        }
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }

      alert(errorMessage);
    } finally {
      setPrinting(false);
    }
  };

  // =====================================
  // UPDATE STATUS PESANAN
  // =====================================

  const handleUpdateStatus = async (order, newStatus) => {
    try {
      setUpdating(true);

      await updateOrderStatus(order.id, newStatus);

      if (newStatus === "confirmed") {
        await updatePaymentStatus(order.id, "paid");
      }

      if (newStatus === "confirmed") {
        alert(
          "Pesanan berhasil diproses ke dapur dan pembayaran sudah dikonfirmasi."
        );
      } else if (newStatus === "completed") {
        alert("Pesanan berhasil diselesaikan.");
      } else if (newStatus === "cancelled") {
        alert("Pesanan berhasil dibatalkan.");
      }

      setSelectedOrder(null);

      await loadOrders();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal memperbarui status pesanan."
      );
    } finally {
      setUpdating(false);
    }
  };

  // =====================================
  // BADGE STATUS PESANAN
  // =====================================

  const StatusBadge = ({ status }) => {
    const normalized = normalizeStatus(status);

    const statusClass = {
      Baru: "orders-status-new",
      Diproses: "orders-status-processing",
      Selesai: "orders-status-completed",
      Dibatalkan: "orders-status-cancelled",
    }[normalized] || "orders-status-default";

    return (
      <span className={`orders-status-badge ${statusClass}`}>
        <span className="orders-status-dot" />
        {normalized}
      </span>
    );
  };

  // =====================================
  // BADGE PEMBAYARAN
  // =====================================

  const PaymentBadge = ({ status }) => {
    const normalized = normalizePaymentStatus(status);
    const paid = String(status || "").toLowerCase() === "paid";

    return (
      <span
        className={`orders-payment-badge ${
          paid ? "orders-payment-paid" : "orders-payment-unpaid"
        }`}
      >
        {paid ? "✓" : "•"} {normalized}
      </span>
    );
  };

  // =====================================
  // TAMPILAN
  // =====================================

  return (
    <div className="orders-page">
      <AdminSidebar />

      <main className="orders-main">

        <header className="orders-header">
          <div>
            <div className="orders-eyebrow">
              ADMINISTRATION / TRANSAKSI
            </div>

            <h1>Pesanan</h1>

            <p>
              Kelola pesanan dan pembayaran pelanggan dengan mudah.
            </p>
          </div>

          <button
            type="button"
            className="orders-refresh-button"
            onClick={loadOrders}
            disabled={loading}
          >
            <span
              className={
                loading
                  ? "orders-refresh-icon spinning"
                  : "orders-refresh-icon"
              }
            >
              ↻
            </span>

            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </header>

        <section className="orders-statistics">
          <StatCard
            title="Total Pesanan"
            value={totalOrders}
            icon="▤"
            description="Seluruh pesanan"
            variant="total"
          />

          <StatCard
            title="Pesanan Baru"
            value={newOrders}
            icon="◷"
            description="Menunggu diproses"
            variant="new"
          />

          <StatCard
            title="Sedang Diproses"
            value={processingOrders}
            icon="◈"
            description="Dalam pengerjaan"
            variant="processing"
          />

          <StatCard
            title="Pesanan Selesai"
            value={completedOrders}
            icon="✓"
            description="Berhasil diselesaikan"
            variant="completed"
          />

          <StatCard
            title="Belum Dibayar"
            value={unpaidOrders}
            icon="Rp"
            description="Menunggu pembayaran"
            variant="unpaid"
          />
        </section>

        {error && (
          <div className="orders-error">
            <span>!</span>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Tutup pesan error"
            >
              ×
            </button>
          </div>
        )}

        <section className="orders-toolbar">
          <div className="orders-toolbar-heading">
            <div>
              <h2>Daftar Pesanan</h2>

              <p>
                Menampilkan {filteredOrders.length} dari {totalOrders} pesanan
              </p>
            </div>
          </div>

          <div className="orders-filter-controls">
            <div className="orders-search">
              <span className="orders-search-icon">⌕</span>

              <input
                type="text"
                placeholder="Cari kode, pelanggan, atau meja..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              )}
            </div>

            <div className="orders-select-wrapper">
              <span>Filter:</span>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="Semua">Semua Status</option>
                <option value="Baru">Baru</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
                <option value="Dibatalkan">Dibatalkan</option>
              </select>
            </div>
          </div>
        </section>

        <section className="orders-table-card">
          {loading ? (
            <div className="orders-empty-state">
              <div className="orders-loading-spinner" />
              <h3>Memuat pesanan</h3>
              <p>Sedang mengambil data pesanan...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="orders-empty-state">
              <div className="orders-empty-icon">▤</div>
              <h3>Pesanan tidak ditemukan</h3>

              <p>
                {search || statusFilter !== "Semua"
                  ? "Coba ubah kata kunci pencarian atau filter status."
                  : "Belum ada data pesanan yang masuk."}
              </p>
            </div>
          ) : (
            <div className="orders-table-wrapper">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Pesanan</th>
                    <th>Pelanggan</th>
                    <th>Meja</th>
                    <th>Item</th>
                    <th>Total</th>
                    <th>Status Pesanan</th>
                    <th>Pembayaran</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <div className="orders-code">
                          {getOrderCode(order)}
                        </div>

                        <div className="orders-time">
                          {formatTime(order.created_at)}
                        </div>
                      </td>

                      <td>
                        <div className="orders-customer">
                          {getCustomerName(order)}
                        </div>
                      </td>

                      <td>
                        <span className="orders-table-number">
                          {getTableName(order)}
                        </span>
                      </td>

                      <td>
                        <span className="orders-item-count">
                          {getItemCount(order)} item
                        </span>
                      </td>

                      <td>
                        <strong className="orders-total">
                          {formatRupiah(getTotal(order))}
                        </strong>
                      </td>

                      <td>
                        <StatusBadge status={order.status} />
                      </td>

                      <td>
                        <PaymentBadge status={order.payment_status} />
                      </td>

                      <td>
                        <button
                          type="button"
                          className="orders-detail-button"
                          onClick={() => handleDetail(order)}
                        >
                          Detail
                          <span>→</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && filteredOrders.length > 0 && (
            <div className="orders-table-footer">
              <span>
                Total <strong>{filteredOrders.length}</strong> pesanan ditampilkan
              </span>

              <span>Data pesanan terbaru</span>
            </div>
          )}
        </section>

        {/* =====================================
            DETAIL PESANAN
        ===================================== */}

        {selectedOrder && (
          <div
            className="orders-modal-overlay"
            onClick={() => {
              if (!updating && !printing) {
                setSelectedOrder(null);
              }
            }}
          >
            <div
              className="orders-modal"
              onClick={(e) => e.stopPropagation()}
            >
              {detailLoading ? (
                <div className="orders-modal-loading">
                  <div className="orders-loading-spinner" />
                  <h3>Memuat detail pesanan...</h3>
                  <p>Mohon tunggu sebentar.</p>
                </div>
              ) : (
                <>
                  <div className="orders-modal-header">
                    <div>
                      <div className="orders-modal-eyebrow">
                        INFORMASI TRANSAKSI
                      </div>

                      <h2>Detail Pesanan</h2>
                      <p>{getOrderCode(selectedOrder)}</p>
                    </div>

                    <button
                      type="button"
                      className="orders-modal-close"
                      onClick={() => setSelectedOrder(null)}
                      disabled={updating || printing}
                      aria-label="Tutup detail pesanan"
                    >
                      ×
                    </button>
                  </div>

                  <div className="orders-detail-section">
                    <h3 className="orders-section-title">
                      Informasi Pesanan
                    </h3>

                    <div className="orders-info-grid">
                      <InfoBox
                        label="Pelanggan"
                        value={getCustomerName(selectedOrder)}
                      />

                      <InfoBox
                        label="Meja"
                        value={getTableName(selectedOrder)}
                      />

                      <InfoBox
                        label="Status Pesanan"
                        value={<StatusBadge status={selectedOrder.status} />}
                      />

                      <InfoBox
                        label="Status Pembayaran"
                        value={
                          <PaymentBadge
                            status={selectedOrder.payment_status}
                          />
                        }
                      />
                    </div>
                  </div>

                  {selectedOrder.note && (
                    <div className="orders-note">
                      <div className="orders-note-title">
                        <span>✎</span>
                        Catatan Pelanggan
                      </div>

                      <p>{selectedOrder.note}</p>
                    </div>
                  )}

                  {/* DETAIL ITEM DENGAN FOTO MENU */}

                  <div className="orders-detail-section">
                    <div className="orders-items-heading">
                      <h3 className="orders-section-title">
                        Detail Item
                      </h3>

                      <span>
                        {getItemCount(selectedOrder)} item
                      </span>
                    </div>

                    <div className="orders-items-list">
                      {Array.isArray(selectedOrder.items) &&
                      selectedOrder.items.length > 0 ? (
                        selectedOrder.items.map((item, index) => {
                          const itemName = getItemName(item);
                          const itemImage = getItemImage(item);

                          return (
                            <div
                              className="orders-item-row"
                              key={item.id || index}
                            >
                              <div className="orders-item-information">
                                <OrderItemImage
                                  src={itemImage}
                                  name={itemName}
                                />

                                <div className="orders-item-text">
                                  <strong>{itemName}</strong>

                                  <span>
                                    Jumlah: {item?.quantity || 1}
                                  </span>
                                </div>
                              </div>

                              <strong className="orders-item-price">
                                {formatRupiah(getItemSubtotal(item))}
                              </strong>
                            </div>
                          );
                        })
                      ) : (
                        <div className="orders-no-items">
                          Detail item tidak tersedia.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="orders-grand-total">
                    <span>Total Pembayaran</span>

                    <strong>
                      {formatRupiah(getTotal(selectedOrder))}
                    </strong>
                  </div>

                  <div className="orders-modal-actions">
                    {String(selectedOrder.status).toLowerCase() === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() =>
                            handleUpdateStatus(selectedOrder, "confirmed")
                          }
                          className="orders-action-button orders-action-primary"
                        >
                          {updating ? "Memproses..." : "✓ Proses ke Dapur"}
                        </button>

                        <button
                          type="button"
                          disabled={updating}
                          onClick={() =>
                            handleUpdateStatus(selectedOrder, "cancelled")
                          }
                          className="orders-action-button orders-action-danger"
                        >
                          Batalkan
                        </button>
                      </>
                    )}

                    {String(selectedOrder.status).toLowerCase() === "confirmed" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          handleUpdateStatus(selectedOrder, "completed")
                        }
                        className="orders-action-button orders-action-success"
                      >
                        {updating ? "Menyelesaikan..." : "✓ Tandai Selesai"}
                      </button>
                    )}

                    {String(selectedOrder.status).toLowerCase() === "completed" &&
                      String(selectedOrder.payment_status).toLowerCase() === "paid" && (
                        <div className="orders-notice orders-notice-success">
                          <span>✓</span>
                          Pesanan selesai dan pembayaran sudah dikonfirmasi.
                        </div>
                      )}

                    {normalizeStatus(selectedOrder.status) === "Dibatalkan" && (
                      <div className="orders-notice orders-notice-danger">
                        <span>!</span>
                        Pesanan ini telah dibatalkan. Nota tidak tersedia.
                      </div>
                    )}

                    {!canPrintReceipt(selectedOrder) &&
                      normalizeStatus(selectedOrder.status) !== "Dibatalkan" && (
                        <div className="orders-notice orders-notice-warning">
                          <span>i</span>
                          Nota dapat dicetak setelah pembayaran dikonfirmasi.
                        </div>
                      )}

                    {canPrintReceipt(selectedOrder) && (
                      <button
                        type="button"
                        disabled={printing}
                        onClick={() => handlePrintReceipt(selectedOrder)}
                        className="orders-action-button orders-action-receipt"
                      >
                        {printing ? "Memuat Nota..." : "▤ Cetak Nota"}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// =====================================
// STAT CARD
// =====================================

function StatCard({
  title,
  value,
  icon,
  description,
  variant,
}) {
  return (
    <div className={`orders-stat-card orders-stat-${variant}`}>
      <div className="orders-stat-top">
        <span className="orders-stat-title">{title}</span>
        <span className="orders-stat-icon">{icon}</span>
      </div>

      <div className="orders-stat-value">{value}</div>

      <div className="orders-stat-description">
        {description}
      </div>
    </div>
  );
}

// =====================================
// INFO BOX
// =====================================

function InfoBox({ label, value }) {
  return (
    <div className="orders-info-box">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default OrdersPage;
