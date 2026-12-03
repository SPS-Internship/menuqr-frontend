
import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";
import "./PromoPage.css";

import {
  getPromos,
  createPromo,
  updatePromo,
  deletePromo,
} from "../../services/promoService";

// =========================================================
// HELPER
// =========================================================

function formatRupiah(value) {
  const number = Number(value) || 0;

  return `Rp${new Intl.NumberFormat("id-ID").format(number)}`;
}

function formatDate(date) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getPromoStatus(promo) {
  const now = new Date();

  const startsAt = promo.starts_at
    ? new Date(promo.starts_at)
    : null;

  const endsAt = promo.ends_at
    ? new Date(promo.ends_at)
    : null;

  if (promo.is_active === false || promo.is_active === 0) {
    return "Berakhir";
  }

  if (startsAt && now < startsAt) {
    return "Terjadwal";
  }

  if (endsAt && now > endsAt) {
    return "Berakhir";
  }

  return "Aktif";
}

function getRemainingText(promo, status) {
  if (status === "Berakhir") return "Kedaluwarsa";

  if (status === "Terjadwal") {
    if (!promo.starts_at) return "Belum dimulai";

    const difference =
      new Date(promo.starts_at).getTime() - Date.now();

    const days = Math.ceil(difference / (1000 * 60 * 60 * 24));

    return days <= 0
      ? "Segera dimulai"
      : `Dimulai dalam ${days} hari`;
  }

  if (!promo.ends_at) return "Tanpa batas waktu";

  const difference =
    new Date(promo.ends_at).getTime() - Date.now();

  const days = Math.ceil(difference / (1000 * 60 * 60 * 24));

  return days <= 0
    ? "Berakhir hari ini"
    : `Sisa ${days} hari`;
}

function getPromoTypeLabel(type) {
  return type === "percentage" ? "Persentase" : "Potongan Tetap";
}

function formatPromoValue(promo) {
  if (promo.type === "percentage") {
    return `${Number(promo.value) || 0}%`;
  }

  return formatRupiah(promo.value);
}

function getErrorMessage(error) {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.response?.data?.errors) {
    const errors = error.response.data.errors;
    const firstError = Object.values(errors)?.[0];

    if (Array.isArray(firstError)) return firstError[0];
    if (typeof firstError === "string") return firstError;
  }

  return "Terjadi kesalahan. Silakan coba lagi.";
}

function getCurrentAdminRestaurant() {
  try {
    const storedRestaurant = localStorage.getItem("adminRestaurant");
    const storedAdmin = localStorage.getItem("adminUser");

    const restaurant = storedRestaurant
      ? JSON.parse(storedRestaurant)
      : null;

    const admin = storedAdmin
      ? JSON.parse(storedAdmin)
      : null;

    return {
      restaurant: restaurant?.data || restaurant || null,
      restaurantId:
        restaurant?.data?.id ||
        restaurant?.id ||
        restaurant?.restaurant_id ||
        admin?.restaurant_id ||
        admin?.restaurant?.id ||
        null,
    };
  } catch (error) {
    console.error("Gagal membaca data restaurant admin:", error);

    return {
      restaurant: null,
      restaurantId: null,
    };
  }
}

// =========================================================
// STATUS BADGE
// =========================================================

function PromoStatusBadge({ status }) {
  return (
    <span className={`promo-status-badge promo-status-${status.toLowerCase()}`}>
      <span className="promo-status-dot" />
      {status}
    </span>
  );
}

// =========================================================
// PROMO PAGE
// =========================================================

function PromoPage() {
  const [promos, setPromos] = useState([]);
  const [adminRestaurant, setAdminRestaurant] = useState(null);

  const [activeTab, setActiveTab] = useState("Semua");
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [form, setForm] = useState({
    restaurant_id: "",
    name: "",
    code: "",
    is_active: true,
    starts_at: "",
    ends_at: "",
    min_order: "",
    type: "percentage",
    value: "",
  });

  // =========================================================
  // FETCH DATA
  // =========================================================

  const fetchData = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const { restaurant, restaurantId } =
        getCurrentAdminRestaurant();

      setAdminRestaurant(restaurant);

      const promoResponse = await getPromos();

      const promoData =
        promoResponse?.data || promoResponse || [];

      const currentRestaurantId = Number(restaurantId);

      const filteredPromoData =
        Array.isArray(promoData) && currentRestaurantId
          ? promoData.filter(
              (promo) =>
                Number(promo.restaurant_id) === currentRestaurantId
            )
          : [];

      setPromos(filteredPromoData);
    } catch (error) {
      console.error("Gagal mengambil data promo:", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =========================================================
  // SUCCESS MESSAGE
  // =========================================================

  const showSuccess = (message) => {
    setSuccessMessage(message);

    setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };

  // =========================================================
  // FORM HANDLER
  // =========================================================

  const handleFormChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =========================================================
  // ADD PROMO
  // =========================================================

  const openAddModal = () => {
    setEditingPromo(null);

    const { restaurantId } = getCurrentAdminRestaurant();

    setForm({
      restaurant_id: restaurantId || "",
      name: "",
      code: "",
      is_active: true,
      starts_at: "",
      ends_at: "",
      min_order: "",
      type: "percentage",
      value: "",
    });

    setErrorMessage("");
    setShowModal(true);
  };

  // =========================================================
  // EDIT PROMO
  // =========================================================

  const openEditModal = (promo) => {
    setEditingPromo(promo);

    setForm({
      restaurant_id:
        getCurrentAdminRestaurant().restaurantId ||
        promo.restaurant_id ||
        "",
      name: promo.name || "",
      code: promo.code || "",
      is_active:
        promo.is_active === true || promo.is_active === 1,
      starts_at: promo.starts_at
        ? promo.starts_at.substring(0, 16)
        : "",
      ends_at: promo.ends_at
        ? promo.ends_at.substring(0, 16)
        : "",
      min_order: promo.min_order ?? "",
      type: promo.type || "percentage",
      value: promo.value ?? "",
    });

    setErrorMessage("");
    setShowModal(true);
  };

  // =========================================================
  // CLOSE MODAL
  // =========================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingPromo(null);
    setErrorMessage("");
  };

  // =========================================================
  // SUBMIT PROMO
  // =========================================================

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    const { restaurantId } = getCurrentAdminRestaurant();

    if (!restaurantId) {
      setErrorMessage(
        "Restaurant admin tidak ditemukan. Silakan login kembali."
      );
      return;
    }

    if (!form.name.trim()) {
      setErrorMessage("Nama promo harus diisi.");
      return;
    }

    if (!form.code.trim()) {
      setErrorMessage("Kode promo harus diisi.");
      return;
    }

    if (
      form.value === "" ||
      form.value === null ||
      form.value === undefined
    ) {
      setErrorMessage("Nilai diskon harus diisi.");
      return;
    }

    if (
      form.type === "percentage" &&
      Number(form.value) > 100
    ) {
      setErrorMessage(
        "Persentase diskon tidak boleh lebih dari 100%."
      );
      return;
    }

    if (Number(form.value) < 0) {
      setErrorMessage("Nilai diskon tidak boleh kurang dari 0.");
      return;
    }

    if (Number(form.min_order) < 0) {
      setErrorMessage(
        "Minimum pembelian tidak boleh kurang dari 0."
      );
      return;
    }

    if (
      form.starts_at &&
      form.ends_at &&
      new Date(form.ends_at) < new Date(form.starts_at)
    ) {
      setErrorMessage(
        "Tanggal berakhir tidak boleh sebelum tanggal mulai."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        restaurant_id: restaurantId,
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        is_active: Boolean(form.is_active),
        starts_at: form.starts_at || null,
        ends_at: form.ends_at || null,
        min_order: Number(form.min_order) || 0,
        type: form.type,
        value: Number(form.value),
      };

      console.log("Payload promo:", payload);

      if (editingPromo) {
        await updatePromo(editingPromo.id, payload);
        showSuccess("Promo berhasil diperbarui.");
      } else {
        await createPromo(payload);
        showSuccess("Promo berhasil ditambahkan.");
      }

      setShowModal(false);
      setEditingPromo(null);

      await fetchData();
    } catch (error) {
      console.error("Gagal menyimpan promo:", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // DELETE PROMO
  // =========================================================

  const handleDelete = async (promo) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus promo "${promo.code}"?`
    );

    if (!confirmed) return;

    try {
      setErrorMessage("");

      await deletePromo(promo.id);

      showSuccess("Promo berhasil dihapus.");

      await fetchData();
    } catch (error) {
      console.error("Gagal menghapus promo:", error);
      setErrorMessage(getErrorMessage(error));
    }
  };

  // =========================================================
  // PROMO STATUS
  // =========================================================

  const promoWithStatus = useMemo(() => {
    return promos.map((promo) => ({
      ...promo,
      status: getPromoStatus(promo),
    }));
  }, [promos]);

  const activeCount = promoWithStatus.filter(
    (promo) => promo.status === "Aktif"
  ).length;

  const scheduledCount = promoWithStatus.filter(
    (promo) => promo.status === "Terjadwal"
  ).length;

  const expiredCount = promoWithStatus.filter(
    (promo) => promo.status === "Berakhir"
  ).length;

  // =========================================================
  // FILTER
  // =========================================================

  const filteredPromos = promoWithStatus.filter((promo) => {
    const matchesTab =
      activeTab === "Semua" ||
      (activeTab === "Aktif" && promo.status === "Aktif") ||
      (activeTab === "Terjadwal" &&
        promo.status === "Terjadwal") ||
      (activeTab === "Berakhir" &&
        promo.status === "Berakhir");

    const keyword = search.toLowerCase().trim();

    const matchesSearch =
      String(promo.name || "").toLowerCase().includes(keyword) ||
      String(promo.code || "").toLowerCase().includes(keyword);

    return matchesTab && matchesSearch;
  });

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="promo-page">
      <AdminSidebar />

      <main className="promo-main">
        {/* HEADER */}

        <header className="promo-header">
          <div className="promo-heading">
            <div className="promo-breadcrumb">
              <span>KAMPANYE & PENAWARAN</span>
              <span className="promo-breadcrumb-separator">•</span>
              <span>
                {adminRestaurant?.name ||
                  adminRestaurant?.nama ||
                  adminRestaurant?.slug ||
                  "Restaurant Management"}
              </span>
            </div>

            <h1>Promosi</h1>

            <p>
              Kelola promo restoran, diskon, voucher,
              dan penawaran khusus pelanggan.
            </p>
          </div>

          <div className="promo-header-stats">
            <div className="promo-stat-card">
              <div className="promo-stat-icon promo-stat-icon-active">
                %
              </div>
              <div>
                <span>Promo Berjalan</span>
                <strong>{activeCount} Aktif</strong>
              </div>
            </div>

            <div className="promo-stat-card">
              <div className="promo-stat-icon promo-stat-icon-total">
                <span>✦</span>
              </div>
              <div>
                <span>Total Promo</span>
                <strong>{promos.length}</strong>
              </div>
            </div>
          </div>
        </header>

        {/* NOTIFICATIONS */}

        {errorMessage && !showModal && (
          <div className="promo-alert promo-alert-error">
            <span>!</span>
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="promo-alert promo-alert-success">
            <span>✓</span>
            {successMessage}
          </div>
        )}

        {/* BANNER */}

        <section className="promo-banner">
          <div className="promo-banner-content">
            <span className="promo-banner-label">
              ✦ PROMO MANAGEMENT
            </span>

            <h2>Kelola Promo Restoran</h2>

            <p>
              Buat promo persentase atau potongan harga tetap.
              Atur periode berlaku, minimum pembelian, dan status
              promo langsung dari halaman ini.
            </p>
          </div>

          <div className="promo-banner-info">
            <span>Promo Terjadwal</span>
            <strong>{scheduledCount}</strong>

            <div className="promo-progress">
              <div
                style={{
                  width:
                    promos.length > 0
                      ? `${Math.min(
                          100,
                          (scheduledCount / promos.length) * 100
                        )}%`
                      : "0%",
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className="promo-add-button"
            onClick={openAddModal}
          >
            <span>＋</span>
            Tambah Promo Baru
          </button>
        </section>

        {/* FILTER */}

        <section className="promo-toolbar">
          <div className="promo-tabs">
            {[
              { label: "Semua", count: promos.length },
              { label: "Aktif", count: activeCount },
              { label: "Terjadwal", count: scheduledCount },
              { label: "Berakhir", count: expiredCount },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                className={
                  activeTab === tab.label
                    ? "promo-tab active"
                    : "promo-tab"
                }
                onClick={() => setActiveTab(tab.label)}
              >
                {tab.label}
                <span>({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="promo-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Cari nama atau kode promo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </section>

        {/* TABLE */}

        <section className="promo-table-card">
          <div className="promo-table-wrapper">
            <table className="promo-table">
              <thead>
                <tr>
                  <th>Nama Promo</th>
                  <th>Kode Promo</th>
                  <th>Jenis Diskon</th>
                  <th>Nilai</th>
                  <th>Min. Pembelian</th>
                  <th>Periode Berlaku</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="promo-table-message">
                      <span className="promo-loader" />
                      Memuat data promo...
                    </td>
                  </tr>
                ) : filteredPromos.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="promo-table-message">
                      <div className="promo-empty-icon">%</div>
                      <strong>Promo tidak ditemukan</strong>
                      <span>
                        Belum ada promo yang sesuai dengan pencarian atau filter.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredPromos.map((promo) => (
                    <tr key={promo.id}>
                      <td>
                        <div className="promo-name-cell">
                          <strong>
                            {promo.name || `Promo ${promo.code}`}
                          </strong>
                          <PromoStatusBadge status={promo.status} />
                        </div>
                      </td>

                      <td>
                        <span className="promo-code">
                          {promo.code || "-"}
                        </span>
                      </td>

                      <td>
                        <div className="promo-type-cell">
                          <span
                            className={
                              promo.type === "percentage"
                                ? "promo-type-icon percentage"
                                : "promo-type-icon fixed"
                            }
                          >
                            {promo.type === "percentage" ? "%" : "Rp"}
                          </span>
                          {getPromoTypeLabel(promo.type)}
                        </div>
                      </td>

                      <td>
                        <strong
                          className={
                            promo.type === "percentage"
                              ? "promo-value percentage"
                              : "promo-value"
                          }
                        >
                          {formatPromoValue(promo)}
                        </strong>
                      </td>

                      <td>
                        <span className="promo-minimum">
                          {formatRupiah(promo.min_order)}
                        </span>
                      </td>

                      <td>
                        <div className="promo-period">
                          <span>
                            {formatDate(promo.starts_at)} –{" "}
                            {formatDate(promo.ends_at)}
                          </span>

                          <small className={`promo-remaining ${promo.status.toLowerCase()}`}>
                            {getRemainingText(promo, promo.status)}
                          </small>
                        </div>
                      </td>

                      <td>
                        <div className="promo-actions">
                          <button
                            type="button"
                            className="promo-edit-button"
                            onClick={() => openEditModal(promo)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="promo-delete-button"
                            onClick={() => handleDelete(promo)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="promo-table-footer">
            <span>
              Menampilkan <strong>{filteredPromos.length}</strong> dari{" "}
              <strong>{promos.length}</strong> promo
            </span>

            <span className="promo-footer-time">
              <span />
              Waktu server: GMT+7 (WIB)
            </span>
          </div>
        </section>
      </main>

      {/* =====================================================
          MODAL TAMBAH / EDIT
      ====================================================== */}

      {showModal && (
        <div className="promo-modal-overlay" onClick={closeModal}>
          <div
            className="promo-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="promo-modal-header">
              <div>
                <span className="promo-modal-eyebrow">
                  {editingPromo ? "EDIT PROMO" : "PROMO BARU"}
                </span>

                <h2>
                  {editingPromo ? "Edit Promo" : "Tambah Promo"}
                </h2>

                <p>
                  Lengkapi informasi promo yang ingin ditampilkan.
                </p>
              </div>

              <button
                type="button"
                className="promo-modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            {errorMessage && (
              <div className="promo-alert promo-alert-error">
                <span>!</span>
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="promo-form-grid">
                {/* RESTAURANT */}

                <div className="promo-form-group full">
                  <label>Restaurant</label>

                  <input
                    type="text"
                    value={
                      adminRestaurant?.name ||
                      adminRestaurant?.nama ||
                      adminRestaurant?.slug ||
                      "Restaurant admin"
                    }
                    readOnly
                  />

                  <small>
                    Restaurant otomatis mengikuti akun admin yang sedang login.
                  </small>
                </div>

                {/* NAMA */}

                <div className="promo-form-group full">
                  <label>Nama Promo</label>

                  <input
                    type="text"
                    placeholder="Contoh: Diskon Spesial Akhir Tahun"
                    value={form.name}
                    onChange={(e) =>
                      handleFormChange("name", e.target.value)
                    }
                    required
                  />

                  <small>
                    Nama digunakan sebagai informasi promo di halaman admin.
                  </small>
                </div>

                {/* KODE */}

                <div className="promo-form-group full">
                  <label>Kode Promo</label>

                  <input
                    type="text"
                    placeholder="Contoh: HEMAT20"
                    value={form.code}
                    onChange={(e) =>
                      handleFormChange(
                        "code",
                        e.target.value.toUpperCase()
                      )
                    }
                    required
                  />
                </div>

                {/* TYPE */}

                <div className="promo-form-group">
                  <label>Jenis Diskon</label>

                  <select
                    value={form.type}
                    onChange={(e) =>
                      handleFormChange("type", e.target.value)
                    }
                  >
                    <option value="percentage">Persentase</option>
                    <option value="fixed">Potongan Tetap</option>
                  </select>
                </div>

                {/* VALUE */}

                <div className="promo-form-group">
                  <label>Nilai Diskon</label>

                  <input
                    type="number"
                    min="0"
                    max={
                      form.type === "percentage" ? "100" : undefined
                    }
                    step="1"
                    placeholder={
                      form.type === "percentage" ? "10" : "20000"
                    }
                    value={form.value}
                    onChange={(e) =>
                      handleFormChange("value", e.target.value)
                    }
                    required
                  />

                  <small>
                    {form.type === "percentage"
                      ? "Masukkan persentase, maksimal 100."
                      : "Masukkan nominal potongan dalam rupiah."}
                  </small>
                </div>

                {/* MINIMUM */}

                <div className="promo-form-group full">
                  <label>Minimum Pembelian</label>

                  <input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="75000"
                    value={form.min_order}
                    onChange={(e) =>
                      handleFormChange("min_order", e.target.value)
                    }
                  />

                  <small>
                    Contoh: 75000 untuk minimum pembelian Rp75.000.
                  </small>
                </div>

                {/* START */}

                <div className="promo-form-group">
                  <label>Tanggal Mulai</label>

                  <input
                    type="datetime-local"
                    value={form.starts_at}
                    onChange={(e) =>
                      handleFormChange("starts_at", e.target.value)
                    }
                  />
                </div>

                {/* END */}

                <div className="promo-form-group">
                  <label>Tanggal Berakhir</label>

                  <input
                    type="datetime-local"
                    value={form.ends_at}
                    onChange={(e) =>
                      handleFormChange("ends_at", e.target.value)
                    }
                  />
                </div>

                {/* STATUS */}

                <div className="promo-status-setting full">
                  <div>
                    <strong>Status Promo</strong>
                    <span>
                      Aktifkan promo agar dapat digunakan customer.
                    </span>
                  </div>

                  <label className="promo-switch">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        handleFormChange("is_active", e.target.checked)
                      }
                    />

                    <span className="promo-switch-slider" />
                    <span className="promo-switch-label">
                      {form.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </label>
                </div>
              </div>

              {/* BUTTONS */}

              <div className="promo-modal-actions">
                <button
                  type="button"
                  className="promo-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="promo-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingPromo
                    ? "Simpan Perubahan"
                    : "Simpan Promo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PromoPage;
