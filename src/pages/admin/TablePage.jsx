
import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

import {
  getTables,
  createTable,
  updateTable,
  deleteTable,
  getTableQr,
  downloadTableQr,
} from "../../services/tableService";

import "./TablePage.css";

function TablePage() {
  const [tables, setTables] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);

  const [showQrModal, setShowQrModal] = useState(false);
  const [qrImage, setQrImage] = useState("");
  const [selectedQrTable, setSelectedQrTable] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    code: "",
    capacity: 1,
  });

  // =====================================
  // LOAD TABLES
  // =====================================

  const loadTables = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getTables();

      const tableData =
        result?.data?.data ||
        result?.data?.tables ||
        result?.data ||
        result?.tables ||
        result ||
        [];

      setTables(Array.isArray(tableData) ? tableData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data meja."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  // =====================================
  // FORM
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "capacity" ? Number(value) : value,
    }));
  };

  const openAddModal = () => {
    setEditingTable(null);

    setForm({
      name: "",
      code: "",
      capacity: 1,
    });

    setShowModal(true);
  };

  const openEditModal = (table) => {
    setEditingTable(table);

    setForm({
      name: table?.name || "",
      code: table?.code || "",
      capacity: Number(table?.capacity || 1),
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTable(null);

    setForm({
      name: "",
      code: "",
      capacity: 1,
    });
  };

  // =====================================
  // SAVE TABLE
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Nama meja wajib diisi.");
      return;
    }

    if (!form.code.trim()) {
      alert("Kode meja wajib diisi.");
      return;
    }

    if (!form.capacity || Number(form.capacity) < 1) {
      alert("Kapasitas meja minimal 1 orang.");
      return;
    }

    if (Number(form.capacity) > 10) {
      alert("Kapasitas meja maksimal 10 orang.");
      return;
    }

    try {
      setSaving(true);

      const tableData = {
        name: form.name.trim(),
        code: form.code.trim(),
        capacity: Number(form.capacity),
        is_active: true,
      };

      if (editingTable) {
        await updateTable(editingTable.id, tableData);
        alert("Meja berhasil diperbarui.");
      } else {
        await createTable(tableData);
        alert("Meja berhasil ditambahkan.");
      }

      setShowModal(false);
      setEditingTable(null);

      setForm({
        name: "",
        code: "",
        capacity: 1,
      });

      await loadTables();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal menyimpan data meja."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE TABLE
  // =====================================

  const handleDelete = async (table) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus meja "${table?.name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteTable(table.id);

      alert("Meja berhasil dihapus.");

      await loadTables();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal menghapus meja."
      );
    }
  };

  // =====================================
  // SHOW QR
  // =====================================

  const handleShowQr = async (table) => {
    try {
      setQrLoading(true);
      setSelectedQrTable(table);
      setShowQrModal(true);
      setQrImage("");

      const imageUrl = await getTableQr(table.id);

      setQrImage(imageUrl);
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal mengambil QR meja."
      );

      setShowQrModal(false);
    } finally {
      setQrLoading(false);
    }
  };

  // =====================================
  // CLOSE QR
  // =====================================

  const closeQrModal = () => {
    setShowQrModal(false);
    setSelectedQrTable(null);

    if (qrImage) {
      URL.revokeObjectURL(qrImage);
    }

    setQrImage("");
  };

  // =====================================
  // DOWNLOAD QR
  // =====================================

  const handleDownloadQr = async (table) => {
    try {
      const blob = await downloadTableQr(table.id);

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `QR-${table.code || table.name}.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal mengunduh QR meja."
      );
    }
  };

  // =====================================
  // STATISTIK
  // =====================================

  const totalTables = tables.length;

  const totalCapacity = tables.reduce(
    (total, table) => total + Number(table.capacity || 0),
    0
  );

  const averageCapacity =
    totalTables > 0
      ? (totalCapacity / totalTables).toFixed(1)
      : 0;

  // =====================================
  // TAMPILAN
  // =====================================

  return (
    <div className="table-page">
      <AdminSidebar />

      <main className="table-main">
        {/* HEADER */}

        <header className="table-header">
          <div>
            <div className="table-eyebrow">
              ADMINISTRATION / PENGELOLAAN MEJA
            </div>

            <h1>Meja & QR</h1>

            <p>
              Kelola meja restoran dan QR Code untuk memudahkan pelanggan
              melakukan pemesanan.
            </p>
          </div>

          <button
            type="button"
            className="table-primary-button"
            onClick={openAddModal}
          >
            <span>＋</span>
            Tambah Meja
          </button>
        </header>

        {/* ERROR */}

        {error && (
          <div className="table-error">
            <span className="table-error-icon">!</span>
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

        {/* STATISTIK */}

        <section className="table-statistics">
          <div className="table-stat-card">
            <div className="table-stat-top">
              <span>Total Meja</span>
              <div className="table-stat-icon table-stat-icon-maroon">
                ▦
              </div>
            </div>

            <strong>{totalTables}</strong>
            <small>Meja terdaftar</small>
          </div>

          <div className="table-stat-card">
            <div className="table-stat-top">
              <span>Total Kapasitas</span>
              <div className="table-stat-icon table-stat-icon-gold">
                ♙
              </div>
            </div>

            <strong>{totalCapacity}</strong>
            <small>Total tempat duduk</small>
          </div>

          <div className="table-stat-card">
            <div className="table-stat-top">
              <span>Rata-rata Kapasitas</span>
              <div className="table-stat-icon table-stat-icon-soft">
                ◷
              </div>
            </div>

            <strong>{averageCapacity}</strong>
            <small>Orang per meja</small>
          </div>
        </section>

        {/* DAFTAR MEJA */}

        <section className="table-content-card">
          <div className="table-content-header">
            <div>
              <h2>Daftar Meja</h2>
              <p>
                Informasi meja dan QR Code restoran.
              </p>
            </div>

            <span className="table-count-label">
              {totalTables} Meja
            </span>
          </div>

          {loading ? (
            <div className="table-empty-state">
              <div className="table-loading-spinner" />
              <h3>Memuat data meja</h3>
              <p>Sedang mengambil informasi meja...</p>
            </div>
          ) : tables.length === 0 ? (
            <div className="table-empty-state">
              <div className="table-empty-icon">▦</div>
              <h3>Belum ada meja</h3>
              <p>
                Tambahkan meja pertama untuk mulai menggunakan QR Code.
              </p>

              <button
                type="button"
                className="table-empty-button"
                onClick={openAddModal}
              >
                ＋ Tambah Meja
              </button>
            </div>
          ) : (
            <div className="table-table-wrapper">
              <table className="table-data-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nama Meja</th>
                    <th>Kode Meja</th>
                    <th>Kapasitas</th>
                    <th>QR Code</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {tables.map((table, index) => (
                    <tr key={table.id}>
                      <td>
                        <span className="table-row-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </td>

                      <td>
                        <div className="table-name-cell">
                          <div className="table-name-icon">
                            ▦
                          </div>

                          <strong>{table.name || "-"}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="table-code-label">
                          {table.code || "-"}
                        </span>
                      </td>

                      <td>
                        <span className="table-capacity-label">
                          <span>♙</span>
                          {table.capacity || 0} orang
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="table-qr-button"
                          onClick={() => handleShowQr(table)}
                        >
                          <span>▦</span>
                          Lihat QR
                        </button>
                      </td>

                      <td>
                        <div className="table-action-group">
                          <button
                            type="button"
                            className="table-action-button table-edit-button"
                            onClick={() => openEditModal(table)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="table-action-button table-download-button"
                            onClick={() => handleDownloadQr(table)}
                          >
                            ↓ QR
                          </button>

                          <button
                            type="button"
                            className="table-action-button table-delete-button"
                            onClick={() => handleDelete(table)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && tables.length > 0 && (
            <div className="table-content-footer">
              <span>
                Menampilkan <strong>{tables.length}</strong> meja
              </span>

              <span>Pengelolaan meja restoran</span>
            </div>
          )}
        </section>
      </main>

      {/* =====================================
          MODAL TAMBAH / EDIT MEJA
      ===================================== */}

      {showModal && (
        <div
          className="table-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="table-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="table-modal-header">
              <div>
                <div className="table-modal-eyebrow">
                  PENGELOLAAN MEJA
                </div>

                <h2>
                  {editingTable ? "Edit Meja" : "Tambah Meja"}
                </h2>

                <p>
                  {editingTable
                    ? "Perbarui informasi meja restoran."
                    : "Masukkan informasi meja baru."}
                </p>
              </div>

              <button
                type="button"
                className="table-modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="table-form-body">
                <div className="table-form-group">
                  <label htmlFor="table-name">
                    Nama Meja
                  </label>

                  <input
                    id="table-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Contoh: Table 01"
                    required
                  />
                </div>

                <div className="table-form-group">
                  <label htmlFor="table-code">
                    Kode Meja
                  </label>

                  <input
                    id="table-code"
                    type="text"
                    name="code"
                    value={form.code}
                    onChange={handleChange}
                    placeholder="Contoh: HOSHI-001"
                    required
                  />

                  <small>
                    Kode ini digunakan pada QR Code meja.
                  </small>
                </div>

                <div className="table-form-group">
                  <label htmlFor="table-capacity">
                    Kapasitas
                  </label>

                  <input
                    id="table-capacity"
                    type="number"
                    name="capacity"
                    min="1"
                    max="10"
                    value={form.capacity}
                    onChange={handleChange}
                    required
                  />

                  <small>
                    Kapasitas minimal 1 dan maksimal 10 orang.
                  </small>
                </div>

                <div className="table-form-information">
                  <span>i</span>
                  <p>
                    Setiap meja akan memiliki QR Code tersendiri yang dapat
                    dipindai pelanggan untuk membuka menu restoran.
                  </p>
                </div>
              </div>

              <div className="table-modal-footer">
                <button
                  type="button"
                  className="table-secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="table-submit-button"
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingTable
                    ? "Simpan Perubahan"
                    : "Tambah Meja"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================
          MODAL QR CODE
      ===================================== */}

      {showQrModal && (
        <div
          className="table-modal-overlay table-qr-overlay"
          onClick={closeQrModal}
        >
          <div
            className="table-qr-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="table-modal-header">
              <div>
                <div className="table-modal-eyebrow">
                  QR CODE RESTORAN
                </div>

                <h2>QR Meja</h2>

                <p>
                  {selectedQrTable?.name || "-"}
                </p>
              </div>

              <button
                type="button"
                className="table-modal-close"
                onClick={closeQrModal}
                aria-label="Tutup QR"
              >
                ×
              </button>
            </div>

            <div className="table-qr-preview">
              {qrLoading ? (
                <div className="table-qr-loading">
                  <div className="table-loading-spinner" />
                  <p>Memuat QR Code...</p>
                </div>
              ) : qrImage ? (
                <img
                  src={qrImage}
                  alt={`QR ${selectedQrTable?.name || "Meja"}`}
                />
              ) : (
                <div className="table-qr-unavailable">
                  <span>▦</span>
                  <p>QR Code tidak tersedia.</p>
                </div>
              )}
            </div>

            {selectedQrTable && (
              <div className="table-qr-information">
                <span>Kode Meja</span>
                <strong>{selectedQrTable.code || "-"}</strong>
              </div>
            )}

            <div className="table-qr-footer">
              <button
                type="button"
                className="table-secondary-button"
                onClick={closeQrModal}
              >
                Tutup
              </button>

              <button
                type="button"
                className="table-submit-button"
                onClick={() => handleDownloadQr(selectedQrTable)}
                disabled={qrLoading || !qrImage}
              >
                ↓ Download QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TablePage;
