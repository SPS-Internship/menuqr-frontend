
import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

import {
  getMenuAddons,
  createAddon,
  updateAddon,
  deleteAddon,
} from "../../services/addonService";

import { getAdminMenus } from "../../services/menuService";

import "./AddonPage.css";

function AddonPage() {
  const [menus, setMenus] = useState([]);
  const [addons, setAddons] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [menuFilter, setMenuFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [editingAddon, setEditingAddon] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [addForm, setAddForm] = useState({
    menu_id: "",
    name: "",
    price: "",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    price: "",
  });

  // ========================================
  // LOAD DATA
  // ========================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const menuResponse = await getAdminMenus();

      const menuList =
        menuResponse?.data ||
        menuResponse ||
        [];

      setMenus(menuList);

      const allAddons = [];

      for (const menu of menuList) {
        try {
          const addonResponse = await getMenuAddons(menu.id);

          const addonList =
            addonResponse?.data ||
            addonResponse ||
            [];

          addonList.forEach((addon) => {
            allAddons.push({
              ...addon,
              menu_id: menu.id,
              menu_name: menu.name,
            });
          });
        } catch (addonError) {
          console.error(
            `Gagal mengambil addon menu ${menu.id}:`,
            addonError
          );
        }
      }

      setAddons(allAddons);
    } catch (err) {
      console.error("Gagal mengambil data addon:", err);

      setError(
        err.response?.data?.message ||
          "Gagal mengambil data add-on."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ========================================
  // FILTER
  // ========================================

  const filteredAddons = useMemo(() => {
    return addons.filter((addon) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        !keyword ||
        addon.name?.toLowerCase().includes(keyword) ||
        addon.description?.toLowerCase().includes(keyword) ||
        addon.menu_name?.toLowerCase().includes(keyword);

      const matchesMenu =
        !menuFilter ||
        String(addon.menu_id) === String(menuFilter);

      return matchesSearch && matchesMenu;
    });
  }, [addons, search, menuFilter]);

  // ========================================
  // STATISTICS
  // ========================================

  const totalAddons = addons.length;

  const totalMenusWithAddon = new Set(
    addons.map((addon) => addon.menu_id)
  ).size;

  const totalPrice = addons.reduce(
    (total, addon) => total + Number(addon.price || 0),
    0
  );

  const averagePrice =
    totalAddons > 0
      ? Math.round(totalPrice / totalAddons)
      : 0;

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  };

  // ========================================
  // OPEN ADD MODAL
  // ========================================

  const handleOpenAdd = () => {
    setError("");

    setAddForm({
      menu_id: "",
      name: "",
      price: "",
    });

    setShowAddModal(true);
  };

  // ========================================
  // ADD ADDON
  // ========================================

  const handleAddAddon = async (event) => {
    event.preventDefault();

    if (!addForm.menu_id) {
      setError("Silakan pilih menu terlebih dahulu.");
      return;
    }

    if (!addForm.name.trim()) {
      setError("Nama add-on wajib diisi.");
      return;
    }

    if (
      addForm.price === "" ||
      Number(addForm.price) < 0
    ) {
      setError("Harga add-on tidak valid.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await createAddon(addForm.menu_id, {
        name: addForm.name.trim(),
        price: Number(addForm.price),
      });

      setShowAddModal(false);

      setAddForm({
        menu_id: "",
        name: "",
        price: "",
      });

      await loadData();
    } catch (err) {
      console.error("Gagal menambahkan addon:", err);

      setError(
        err.response?.data?.message ||
          "Gagal menambahkan add-on."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // OPEN EDIT
  // ========================================

  const handleOpenEdit = (addon) => {
    setEditingAddon(addon);

    setEditForm({
      name: addon.name || "",
      price: addon.price ?? "",
    });

    setError("");
    setShowEditModal(true);
  };

  // ========================================
  // UPDATE ADDON
  // ========================================

  const handleUpdateAddon = async (event) => {
    event.preventDefault();

    if (!editingAddon) return;

    if (!editForm.name.trim()) {
      setError("Nama add-on wajib diisi.");
      return;
    }

    if (
      editForm.price === "" ||
      Number(editForm.price) < 0
    ) {
      setError("Harga add-on tidak valid.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateAddon(editingAddon.id, {
        name: editForm.name.trim(),
        price: Number(editForm.price),
      });

      setShowEditModal(false);
      setEditingAddon(null);

      setEditForm({
        name: "",
        price: "",
      });

      await loadData();
    } catch (err) {
      console.error("Gagal mengubah addon:", err);

      setError(
        err.response?.data?.message ||
          "Gagal mengubah add-on."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE ADDON
  // ========================================

  const handleDeleteAddon = async (addon) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus add-on "${addon.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(addon.id);
      setError("");

      await deleteAddon(addon.id);

      await loadData();
    } catch (err) {
      console.error("Gagal menghapus addon:", err);

      setError(
        err.response?.data?.message ||
          "Gagal menghapus add-on."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ========================================
  // CLOSE MODALS
  // ========================================

  const handleCloseAdd = () => {
    if (saving) return;
    setShowAddModal(false);
  };

  const handleCloseEdit = () => {
    if (saving) return;
    setShowEditModal(false);
    setEditingAddon(null);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="addon-page">
      <AdminSidebar />

      <main className="addon-main">

        {/* HEADER */}

        <div className="addon-header">
          <div>
            <span className="addon-eyebrow">
              MANAJEMEN MENU
            </span>

            <h1>Add-on / Topping</h1>

            <p>
              Kelola tambahan menu yang dapat dipilih pelanggan.
            </p>
          </div>

          <button
            type="button"
            className="addon-add-button"
            onClick={handleOpenAdd}
          >
            <span>+</span>
            Tambah Add-on
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="addon-error-banner">
            <span className="addon-error-icon">!</span>
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Tutup pesan"
            >
              ×
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="addon-statistics">

          <div className="addon-stat-card">
            <div className="addon-stat-icon addon-icon-maroon">
              +
            </div>

            <div className="addon-stat-info">
              <span>Total Add-on</span>
              <strong>{totalAddons}</strong>
              <small>Semua tambahan menu</small>
            </div>
          </div>

          <div className="addon-stat-card">
            <div className="addon-stat-icon addon-icon-green">
              ▦
            </div>

            <div className="addon-stat-info">
              <span>Menu Memiliki Add-on</span>
              <strong>{totalMenusWithAddon}</strong>
              <small>Menu yang memiliki tambahan</small>
            </div>
          </div>

          <div className="addon-stat-card">
            <div className="addon-stat-icon addon-icon-gold">
              Rp
            </div>

            <div className="addon-stat-info">
              <span>Rata-rata Harga</span>
              <strong className="addon-average-price">
                {formatRupiah(averagePrice)}
              </strong>
              <small>Harga tambahan menu</small>
            </div>
          </div>

        </div>

        {/* FILTER */}

        <div className="addon-filter-card">

          <div className="addon-search">
            <span className="addon-search-icon">⌕</span>

            <input
              type="text"
              placeholder="Cari add-on atau topping..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            className="addon-menu-filter"
            value={menuFilter}
            onChange={(event) =>
              setMenuFilter(event.target.value)
            }
          >
            <option value="">Semua Menu</option>

            {menus.map((menu) => (
              <option key={menu.id} value={menu.id}>
                {menu.name}
              </option>
            ))}
          </select>

        </div>

        {/* TABLE */}

        <section className="addon-table-card">

          <div className="addon-table-header">
            <div>
              <h2>Daftar Add-on</h2>
              <p>
                Menampilkan {filteredAddons.length} tambahan menu
              </p>
            </div>

            <span className="addon-total-badge">
              {filteredAddons.length} Add-on
            </span>
          </div>

          {loading ? (
            <div className="addon-loading">
              <div className="addon-spinner" />
              <p>Memuat data add-on...</p>
            </div>
          ) : filteredAddons.length === 0 ? (
            <div className="addon-empty">
              <div className="addon-empty-icon">+</div>
              <h3>Belum ada add-on</h3>
              <p>
                Tambahkan topping atau tambahan untuk menu restoran.
              </p>
            </div>
          ) : (
            <div className="addon-table-wrapper">
              <table className="addon-table">
                <thead>
                  <tr>
                    <th>ADD-ON</th>
                    <th>MENU</th>
                    <th>HARGA</th>
                    <th className="addon-action-heading">AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAddons.map((addon) => (
                    <tr key={addon.id}>

                      <td>
                        <div className="addon-name-cell">
                          <div className="addon-name-icon">
                            +
                          </div>

                          <div className="addon-name-info">
                            <strong>{addon.name}</strong>

                            {addon.description && (
                              <small>{addon.description}</small>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="addon-menu-name">
                          {addon.menu_name || "-"}
                        </span>
                      </td>

                      <td>
                        <strong className="addon-price">
                          {formatRupiah(addon.price)}
                        </strong>
                      </td>

                      <td>
                        <div className="addon-action-buttons">
                          <button
                            type="button"
                            className="addon-edit-button"
                            onClick={() => handleOpenEdit(addon)}
                            disabled={deletingId === addon.id}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="addon-delete-button"
                            onClick={() => handleDeleteAddon(addon)}
                            disabled={deletingId === addon.id}
                          >
                            {deletingId === addon.id
                              ? "Menghapus..."
                              : "Hapus"}
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>

      </main>

      {/* ========================================
          ADD MODAL
      ======================================== */}

      {showAddModal && (
        <div className="addon-modal-overlay">
          <div className="addon-modal">

            <div className="addon-modal-header">
              <div>
                <span className="addon-modal-eyebrow">
                  TAMBAH DATA
                </span>
                <h2>Tambah Add-on</h2>
                <p>
                  Tambahkan topping atau tambahan untuk menu.
                </p>
              </div>

              <button
                type="button"
                className="addon-modal-close"
                onClick={handleCloseAdd}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddAddon}>
              <div className="addon-form-group">
                <label>Menu</label>

                <select
                  value={addForm.menu_id}
                  onChange={(event) =>
                    setAddForm({
                      ...addForm,
                      menu_id: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Pilih Menu</option>

                  {menus.map((menu) => (
                    <option key={menu.id} value={menu.id}>
                      {menu.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="addon-form-group">
                <label>Nama Add-on</label>

                <input
                  type="text"
                  placeholder="Contoh: Extra Egg"
                  value={addForm.name}
                  onChange={(event) =>
                    setAddForm({
                      ...addForm,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="addon-form-group">
                <label>Harga Tambahan</label>

                <input
                  type="number"
                  min="0"
                  placeholder="Contoh: 5000"
                  value={addForm.price}
                  onChange={(event) =>
                    setAddForm({
                      ...addForm,
                      price: event.target.value,
                    })
                  }
                  required
                />

                <small>
                  Masukkan 0 jika tidak ada tambahan harga.
                </small>
              </div>

              <div className="addon-modal-actions">
                <button
                  type="button"
                  className="addon-cancel-button"
                  onClick={handleCloseAdd}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="addon-save-button"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan Add-on"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* ========================================
          EDIT MODAL
      ======================================== */}

      {showEditModal && (
        <div className="addon-modal-overlay">
          <div className="addon-modal">

            <div className="addon-modal-header">
              <div>
                <span className="addon-modal-eyebrow">
                  PERBARUI DATA
                </span>
                <h2>Edit Add-on</h2>
                <p>
                  Ubah informasi tambahan menu.
                </p>
              </div>

              <button
                type="button"
                className="addon-modal-close"
                onClick={handleCloseEdit}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateAddon}>
              <div className="addon-form-group">
                <label>Menu</label>

                <input
                  type="text"
                  value={editingAddon?.menu_name || "-"}
                  disabled
                />
              </div>

              <div className="addon-form-group">
                <label>Nama Add-on</label>

                <input
                  type="text"
                  placeholder="Nama Add-on"
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="addon-form-group">
                <label>Harga Tambahan</label>

                <input
                  type="number"
                  min="0"
                  placeholder="Contoh: 5000"
                  value={editForm.price}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      price: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="addon-modal-actions">
                <button
                  type="button"
                  className="addon-cancel-button"
                  onClick={handleCloseEdit}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="addon-save-button"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default AddonPage;
