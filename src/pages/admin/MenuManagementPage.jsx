import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

import {
  getAdminMenus,
  createMenu,
  updateMenu,
  deleteMenu,
} from "../../services/menuService";

import { getAdminCategories } from "../../services/categoryService";
import { useAdminProfile } from "../../context/AdminProfileContext";
import "./MenuManagementPage.css";

// =========================================================
// ICON
// =========================================================

function MenuIcon({ type, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const paths = {
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    warning: (
      <>
        <path d="M12 3 2.8 20h18.4L12 3Z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
    category: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    edit: (
      <>
        <path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" />
        <path d="M10 11v5m4-5v5" />
      </>
    ),
    close: <path d="m18 6-12 12M6 6l12 12" />,
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </>
    ),
  };

  return <svg {...common}>{paths[type]}</svg>;
}

// =========================================================
// MODAL FORM TAMBAH / EDIT MENU
// =========================================================

function MenuFormModal({
  mode,
  formData,
  categories,
  restaurantName,
  saving,
  formError,
  currentImage,
  onChange,
  onClose,
  onSubmit,
}) {
  const isEdit = mode === "edit";
  const prefix = isEdit ? "edit_" : "";
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (!formData.image) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(formData.image);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [formData.image]);

  return (
    <div
      className="mm-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div className="mm-modal">
        <div className="mm-modal-header">
          <div>
            <span className="mm-eyebrow">
              {isEdit ? "UPDATE MENU" : "NEW MENU"}
            </span>

            <h2>{isEdit ? "Edit Menu" : "Tambah Menu"}</h2>

            <p>
              {isEdit
                ? "Perbarui informasi menu yang kamu pilih."
                : "Lengkapi informasi untuk menambahkan menu baru."}
            </p>
          </div>

          <button
            type="button"
            className="mm-close-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal"
          >
            <MenuIcon type="close" />
          </button>
        </div>

        {formError && (
          <div className="mm-form-error">
            <MenuIcon type="warning" size={18} />
            <span>{formError}</span>
          </div>
        )}

        <form className="mm-form" onSubmit={onSubmit}>
          <div className="mm-form-section">
            <div className="mm-form-section-heading">
              <span className="mm-section-number">01</span>
              <div>
                <h3>Informasi Menu</h3>
                <p>Masukkan identitas dan kategori menu.</p>
              </div>
            </div>

            <div className="mm-form-grid">
              <div className="mm-field mm-field-full">
                <label htmlFor={`${prefix}restaurant_id`}>
                  Restaurant <span>*</span>
                </label>
                <input
                  id={`${prefix}restaurant_id`}
                  type="text"
                  value={restaurantName || "Restaurant belum ditemukan"}
                  disabled
                />
                <small>Menu akan disimpan pada restaurant yang sedang aktif.</small>
              </div>

              <div className="mm-field">
                <label htmlFor={`${prefix}category_id`}>
                  Kategori <span>*</span>
                </label>
                <select
                  id={`${prefix}category_id`}
                  name="category_id"
                  value={formData.category_id}
                  onChange={onChange}
                  disabled={saving}
                  required
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mm-field">
                <label htmlFor={`${prefix}name`}>
                  Nama Menu <span>*</span>
                </label>
                <input
                  id={`${prefix}name`}
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={onChange}
                  placeholder="Contoh: Ramen Original"
                  disabled={saving}
                  required
                />
              </div>

              <div className="mm-field mm-field-full">
                <label htmlFor={`${prefix}slug`}>Slug</label>
                <input
                  id={`${prefix}slug`}
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={onChange}
                  placeholder="ramen-original"
                  disabled={saving}
                />
                <small>Slug otomatis mengikuti nama menu, tetapi tetap bisa diedit.</small>
              </div>

              <div className="mm-field mm-field-full">
                <label htmlFor={`${prefix}description`}>Deskripsi</label>
                <textarea
                  id={`${prefix}description`}
                  name="description"
                  value={formData.description}
                  onChange={onChange}
                  placeholder="Ceritakan bahan atau keunikan menu..."
                  rows={4}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="mm-form-section">
            <div className="mm-form-section-heading">
              <span className="mm-section-number">02</span>
              <div>
                <h3>Harga dan Tampilan</h3>
                <p>Atur harga, urutan, dan foto menu.</p>
              </div>
            </div>

            <div className="mm-form-grid">
              <div className="mm-field">
                <label htmlFor={`${prefix}price`}>
                  Harga <span>*</span>
                </label>
                <div className="mm-price-input">
                  <span>Rp</span>
                  <input
                    id={`${prefix}price`}
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={onChange}
                    placeholder="25000"
                    min="0"
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className="mm-field">
                <label htmlFor={`${prefix}sort_order`}>Urutan Tampilan</label>
                <input
                  id={`${prefix}sort_order`}
                  type="number"
                  name="sort_order"
                  value={formData.sort_order}
                  onChange={onChange}
                  min="0"
                  disabled={saving}
                />
              </div>

              <div className="mm-field mm-field-full">
                <label>Foto Menu</label>

                <label className="mm-upload-area">
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    onChange={onChange}
                    disabled={saving}
                  />

                  <span className="mm-upload-icon">
                    <MenuIcon type="image" size={25} />
                  </span>

                  <span className="mm-upload-title">
                    {formData.image
                      ? "Ganti foto yang dipilih"
                      : "Pilih foto menu"}
                  </span>

                  <span className="mm-upload-description">
                    Klik untuk memilih gambar dari perangkat
                  </span>
                </label>

                {(imagePreview || currentImage) && (
                  <div className="mm-image-preview">
                    <img
                      src={imagePreview || currentImage}
                      alt="Preview menu"
                    />
                    <div>
                      <strong>
                        {imagePreview ? "Foto baru" : "Foto saat ini"}
                      </strong>
                      <span>
                        {formData.image?.name || "Foto menu tersimpan"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mm-availability-box">
            <div className="mm-availability-copy">
              <strong>Status ketersediaan</strong>
              <span>Aktifkan jika menu dapat dipesan pelanggan.</span>
            </div>

            <label className="mm-switch">
              <input
                type="checkbox"
                name="is_available"
                checked={Boolean(formData.is_available)}
                onChange={onChange}
                disabled={saving}
              />
              <span className="mm-switch-slider"></span>
            </label>
          </div>

          <div className="mm-modal-footer">
            <button
              type="button"
              className="mm-button mm-button-light"
              onClick={onClose}
              disabled={saving}
            >
              Batal
            </button>

            <button
              type="submit"
              className="mm-button mm-button-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="mm-button-spinner"></span>
                  Menyimpan...
                </>
              ) : (
                isEdit ? "Simpan Perubahan" : "＋ Tambah Menu"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================
// MAIN PAGE
// =========================================================

function MenuManagementPage() {
  const { profile } = useAdminProfile();

  const activeRestaurant = profile?.restaurant || null;

  const activeRestaurantId =
    activeRestaurant?.id ||
    (() => {
      const savedAdminUser = localStorage.getItem("adminUser");

      if (savedAdminUser) {
        try {
          return JSON.parse(savedAdminUser)?.restaurant_id || null;
        } catch (error) {
          console.error("Gagal membaca adminUser:", error);
        }
      }

      return null;
    })();

  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [deletingMenu, setDeletingMenu] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState("");

  const initialFormData = {
    restaurant_id: activeRestaurantId || "",
    category_id: "",
    name: "",
    slug: "",
    description: "",
    price: "",
    image: null,
    is_available: true,
    sort_order: 0,
  };

  const [formData, setFormData] = useState(initialFormData);
  const [editFormData, setEditFormData] = useState(initialFormData);

  // =========================================================
  // LOAD DATA
  // =========================================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [menuResponse, categoryResponse] = await Promise.all([
        getAdminMenus(),
        getAdminCategories(),
      ]);

      const menuData = Array.isArray(menuResponse)
        ? menuResponse
        : menuResponse?.data || [];

      const categoryData = Array.isArray(categoryResponse)
        ? categoryResponse
        : categoryResponse?.data || [];

      setMenus(menuData);
      setCategories(categoryData);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data menu. Pastikan backend Laravel sedang berjalan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // =========================================================
  // RESTAURANT FILTER
  // =========================================================

  const restaurantMenus = useMemo(() => {
    if (!activeRestaurantId) return menus;

    return menus.filter((menu) => {
      const restaurantId =
        menu.restaurant_id || menu.restaurant?.id;

      return String(restaurantId) === String(activeRestaurantId);
    });
  }, [menus, activeRestaurantId]);

  const restaurantCategories = useMemo(() => {
    if (!activeRestaurantId) return categories;

    return categories.filter((category) => {
      const restaurantId =
        category.restaurant_id || category.restaurant?.id;

      return String(restaurantId) === String(activeRestaurantId);
    });
  }, [categories, activeRestaurantId]);

  // =========================================================
  // HELPERS
  // =========================================================

  const getCategoryName = (menu) => {
    if (menu.category?.name) return menu.category.name;

    const category = restaurantCategories.find(
      (item) => String(item.id) === String(menu.category_id)
    );

    return category?.name || "-";
  };

  const getRestaurantName = (menu) => {
    if (menu.restaurant?.name) return menu.restaurant.name;

    if (
      activeRestaurant &&
      String(menu.restaurant_id) === String(activeRestaurant.id)
    ) {
      return activeRestaurant.name;
    }

    return "-";
  };

  const isMenuAvailable = (menu) => {
    return (
      menu.is_available === true ||
      menu.is_available === 1 ||
      menu.is_available === "1"
    );
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("id-ID").format(Number(price) || 0);
  };

  const createSlug = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  // =========================================================
  // FILTER MENU
  // =========================================================

  const filteredMenus = useMemo(() => {
    return restaurantMenus.filter((menu) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        !keyword ||
        menu.name?.toLowerCase().includes(keyword) ||
        menu.description?.toLowerCase().includes(keyword) ||
        menu.slug?.toLowerCase().includes(keyword);

      const available = isMenuAvailable(menu);

      const matchesCategory =
        !categoryFilter ||
        String(menu.category_id || menu.category?.id) ===
          String(categoryFilter);

      const matchesStatus =
        !statusFilter ||
        (statusFilter === "available" && available) ||
        (statusFilter === "unavailable" && !available);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [
    restaurantMenus,
    search,
    categoryFilter,
    statusFilter,
  ]);

  // =========================================================
  // STATISTICS
  // =========================================================

  const totalMenus = restaurantMenus.length;

  const availableMenus = restaurantMenus.filter(
    isMenuAvailable
  ).length;

  const unavailableMenus = totalMenus - availableMenus;
  const totalCategories = restaurantCategories.length;

  const categoryComposition = useMemo(() => {
    const result = {};

    restaurantMenus.forEach((menu) => {
      const categoryName = getCategoryName(menu);
      result[categoryName] = (result[categoryName] || 0) + 1;
    });

    return Object.entries(result)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [restaurantMenus, restaurantCategories]);

  // =========================================================
  // FORM HANDLERS
  // =========================================================

  const handleFormChange = (event) => {
    const { name, value, type, checked, files } = event.target;

    if (name === "name") {
      setFormData((current) => ({
        ...current,
        name: value,
        slug: createSlug(value),
      }));
      return;
    }

    if (name === "image") {
      setFormData((current) => ({
        ...current,
        image: files?.[0] || null,
      }));
      return;
    }

    if (type === "checkbox") {
      setFormData((current) => ({
        ...current,
        [name]: checked,
      }));
      return;
    }

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleEditFormChange = (event) => {
    const { name, value, type, checked, files } = event.target;

    if (name === "name") {
      setEditFormData((current) => ({
        ...current,
        name: value,
        slug: createSlug(value),
      }));
      return;
    }

    if (name === "image") {
      setEditFormData((current) => ({
        ...current,
        image: files?.[0] || null,
      }));
      return;
    }

    if (type === "checkbox") {
      setEditFormData((current) => ({
        ...current,
        [name]: checked,
      }));
      return;
    }

    setEditFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // =========================================================
  // OPEN / CLOSE MODALS
  // =========================================================

  const handleOpenCreateModal = () => {
    setFormError("");
    setFormData({
      ...initialFormData,
      restaurant_id: activeRestaurantId || "",
    });
    setShowCreateModal(true);
  };

  const handleCloseCreateModal = () => {
    if (saving) return;
    setShowCreateModal(false);
    setFormError("");
  };

  const handleOpenEditModal = (menu) => {
    setFormError("");
    setEditingMenu(menu);

    setEditFormData({
      restaurant_id:
        activeRestaurantId ||
        menu.restaurant_id ||
        menu.restaurant?.id ||
        "",
      category_id: menu.category_id || menu.category?.id || "",
      name: menu.name || "",
      slug: menu.slug || "",
      description: menu.description || "",
      price: menu.price ?? "",
      image: null,
      is_available: isMenuAvailable(menu),
      sort_order: menu.sort_order ?? 0,
    });

    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    if (saving) return;
    setShowEditModal(false);
    setEditingMenu(null);
    setFormError("");
  };

  // =========================================================
  // VALIDATION
  // =========================================================

  const validateMenuForm = (data) => {
    if (!activeRestaurantId) {
      return "Restaurant aktif tidak ditemukan. Silakan login kembali.";
    }

    if (!data.category_id) {
      return "Silakan pilih kategori menu.";
    }

    if (!data.name.trim()) {
      return "Nama menu wajib diisi.";
    }

    if (data.price === "" || Number(data.price) < 0) {
      return "Harga menu wajib diisi dengan benar.";
    }

    return "";
  };

  const appendMenuFormData = (data, form) => {
    form.append("restaurant_id", activeRestaurantId);
    form.append("category_id", data.category_id);
    form.append("name", data.name.trim());
    form.append("slug", data.slug || createSlug(data.name));
    form.append("description", data.description || "");
    form.append("price", Number(data.price));
    form.append("is_available", data.is_available ? "1" : "0");
    form.append("sort_order", Number(data.sort_order) || 0);

    if (data.image) {
      form.append("image", data.image);
    }

    return form;
  };

  // =========================================================
  // CREATE MENU
  // =========================================================

  const handleCreateMenu = async (event) => {
    event.preventDefault();
    setFormError("");

    const validationError = validateMenuForm(formData);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSaving(true);

      const data = appendMenuFormData(formData, new FormData());

      await createMenu(data);

      setShowCreateModal(false);
      setFormData({
        ...initialFormData,
        restaurant_id: activeRestaurantId || "",
      });

      await loadData();
      window.alert("Menu berhasil ditambahkan!");
    } catch (err) {
      console.error(err);

      const backendErrors = err.response?.data?.errors;

      if (backendErrors) {
        const firstError = Object.values(backendErrors)
          .flat()
          .find(Boolean);

        setFormError(firstError || "Gagal menambahkan menu.");
      } else {
        setFormError(
          err.response?.data?.message || "Gagal menambahkan menu."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // UPDATE MENU
  // =========================================================

  const handleUpdateMenu = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!editingMenu) return;

    const validationError = validateMenuForm(editFormData);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSaving(true);

      const data = appendMenuFormData(
        editFormData,
        new FormData()
      );

      await updateMenu(editingMenu.id, data);

      setShowEditModal(false);
      setEditingMenu(null);

      await loadData();
      window.alert("Menu berhasil diperbarui!");
    } catch (err) {
      console.error(err);

      const backendErrors = err.response?.data?.errors;

      if (backendErrors) {
        const firstError = Object.values(backendErrors)
          .flat()
          .find(Boolean);

        setFormError(firstError || "Gagal memperbarui menu.");
      } else {
        setFormError(
          err.response?.data?.message || "Gagal memperbarui menu."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // DELETE MENU
  // =========================================================

  const handleDelete = async () => {
    if (!deletingMenu) return;

    try {
      setDeleting(true);

      await deleteMenu(deletingMenu.id);

      setMenus((currentMenus) =>
        currentMenus.filter((item) => item.id !== deletingMenu.id)
      );

      setDeletingMenu(null);
    } catch (err) {
      console.error(err);

      window.alert(
        err.response?.data?.message || "Gagal menghapus menu."
      );
    } finally {
      setDeleting(false);
    }
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="admin-layout">
        <AdminSidebar />

        <main className="admin-main menu-management-page">
          <div className="mm-loading">
            <div className="mm-loading-spinner"></div>
            <h3>Menyiapkan menu</h3>
            <p>Sedang mengambil data menu restaurant...</p>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================
  // MAIN PAGE
  // =========================================================

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main menu-management-page">
        {/* HEADER */}
        <section className="mm-page-header">
          <div>
            <span className="mm-eyebrow">MENU MANAGEMENT</span>
            <h1>Manajemen Menu</h1>
            <p>
              Kelola daftar menu, harga, foto, dan ketersediaan restaurant.
            </p>
          </div>

          <button
            type="button"
            className="mm-button mm-button-primary mm-add-button"
            onClick={handleOpenCreateModal}
          >
            <span className="mm-add-symbol">＋</span>
            Tambah Menu
          </button>
        </section>

        {/* RESTAURANT AKTIF */}
        {activeRestaurant && (
          <div className="mm-restaurant-banner">
            <span className="mm-restaurant-indicator"></span>
            <span>Restaurant aktif</span>
            <strong>{activeRestaurant.name}</strong>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="mm-page-error">
            <MenuIcon type="warning" size={19} />
            <div>
              <strong>Data menu belum dapat dimuat</strong>
              <span>{error}</span>
              <button type="button" onClick={loadData}>
                Coba lagi
              </button>
            </div>
          </div>
        )}

        {/* STATISTICS */}
        <section className="mm-stat-grid">
          <div className="mm-stat-card">
            <div className="mm-stat-top">
              <span className="mm-stat-icon mm-icon-maroon">
                <MenuIcon type="menu" />
              </span>
              <span className="mm-stat-label">KESELURUHAN</span>
            </div>
            <span className="mm-stat-title">Total Menu</span>
            <strong>{totalMenus}</strong>
            <span className="mm-stat-note">Menu terdaftar</span>
          </div>

          <div className="mm-stat-card">
            <div className="mm-stat-top">
              <span className="mm-stat-icon mm-icon-green">
                <MenuIcon type="check" />
              </span>
              <span className="mm-stat-label">AKTIF</span>
            </div>
            <span className="mm-stat-title">Tersedia</span>
            <strong>{availableMenus}</strong>
            <span className="mm-stat-note">Dapat dipesan pelanggan</span>
          </div>

          <div className="mm-stat-card">
            <div className="mm-stat-top">
              <span className="mm-stat-icon mm-icon-gold">
                <MenuIcon type="warning" />
              </span>
              <span className="mm-stat-label">NONAKTIF</span>
            </div>
            <span className="mm-stat-title">Habis</span>
            <strong>{unavailableMenus}</strong>
            <span className="mm-stat-note">Tidak tersedia saat ini</span>
          </div>

          <div className="mm-stat-card">
            <div className="mm-stat-top">
              <span className="mm-stat-icon mm-icon-purple">
                <MenuIcon type="category" />
              </span>
              <span className="mm-stat-label">PENGELOMPOKAN</span>
            </div>
            <span className="mm-stat-title">Kategori</span>
            <strong>{totalCategories}</strong>
            <span className="mm-stat-note">Kategori menu restaurant</span>
          </div>
        </section>

        {/* FILTER */}
        <section className="mm-filter-card">
          <div className="mm-filter-heading">
            <div>
              <h2>Daftar Menu</h2>
              <p>Temukan dan kelola menu restaurant dengan mudah.</p>
            </div>
            <span className="mm-result-count">
              {filteredMenus.length} dari {totalMenus} menu
            </span>
          </div>

          <div className="mm-filter-controls">
            <div className="mm-search">
              <MenuIcon type="search" size={19} />
              <input
                type="text"
                placeholder="Cari nama, deskripsi, atau slug menu..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                >
                  <MenuIcon type="close" size={16} />
                </button>
              )}
            </div>

            <select
              className="mm-filter-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">Semua Kategori</option>
              {restaurantCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              className="mm-filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="unavailable">Habis</option>
            </select>
          </div>
        </section>

        {/* TABLE */}
        <section className="mm-table-card">
          <div className="mm-table-heading">
            <div>
              <span className="mm-eyebrow">MENU COLLECTION</span>
              <h2>Semua Menu</h2>
            </div>
            <span className="mm-table-total">
              {filteredMenus.length} menu ditemukan
            </span>
          </div>

          <div className="mm-table-wrapper">
            <table className="mm-table">
              <thead>
                <tr>
                  <th>MENU</th>
                  <th>KATEGORI</th>
                  <th>HARGA</th>
                  <th>STATUS</th>
                  <th>RESTAURANT</th>
                  <th className="mm-action-heading">AKSI</th>
                </tr>
              </thead>

              <tbody>
                {filteredMenus.length > 0 ? (
                  filteredMenus.map((menu) => {
                    const available = isMenuAvailable(menu);

                    return (
                      <tr key={menu.id}>
                        <td>
                          <div className="mm-menu-info">
                            {menu.image_url ? (
                              <img
                                src={menu.image_url}
                                alt={menu.name}
                                className="mm-menu-image"
                              />
                            ) : (
                              <div className="mm-menu-image-placeholder">
                                <MenuIcon type="image" size={23} />
                              </div>
                            )}

                            <div className="mm-menu-details">
                              <strong>{menu.name}</strong>
                              <span>{menu.slug || "Tanpa slug"}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="mm-category-badge">
                            {getCategoryName(menu)}
                          </span>
                        </td>

                        <td>
                          <strong className="mm-price">
                            Rp {formatPrice(menu.price)}
                          </strong>
                        </td>

                        <td>
                          <span
                            className={`mm-status ${
                              available
                                ? "mm-status-available"
                                : "mm-status-unavailable"
                            }`}
                          >
                            <span></span>
                            {available ? "Tersedia" : "Habis"}
                          </span>
                        </td>

                        <td>
                          <span className="mm-restaurant-name">
                            {getRestaurantName(menu)}
                          </span>
                        </td>

                        <td>
                          <div className="mm-row-actions">
                            <button
                              type="button"
                              className="mm-action-edit"
                              onClick={() => handleOpenEditModal(menu)}
                            >
                              <MenuIcon type="edit" size={16} />
                              Edit
                            </button>

                            <button
                              type="button"
                              className="mm-action-delete"
                              onClick={() => setDeletingMenu(menu)}
                            >
                              <MenuIcon type="trash" size={16} />
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6">
                      <div className="mm-empty-state">
                        <div className="mm-empty-icon">
                          <MenuIcon type="search" size={28} />
                        </div>
                        <h3>Menu tidak ditemukan</h3>
                        <p>
                          Coba ubah kata pencarian atau filter yang digunakan.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setCategoryFilter("");
                            setStatusFilter("");
                          }}
                        >
                          Reset Filter
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* BOTTOM INFORMATION */}
        <section className="mm-bottom-grid">
          <div className="mm-bottom-card">
            <div className="mm-bottom-heading">
              <div>
                <span className="mm-eyebrow">CATEGORY INSIGHT</span>
                <h3>Komposisi Menu</h3>
              </div>
              <span className="mm-bottom-icon">
                <MenuIcon type="category" />
              </span>
            </div>

            {categoryComposition.length > 0 ? (
              <div className="mm-composition-list">
                {categoryComposition.map(([categoryName, total]) => {
                  const percentage =
                    totalMenus > 0 ? (total / totalMenus) * 100 : 0;

                  return (
                    <div className="mm-composition-item" key={categoryName}>
                      <div className="mm-composition-top">
                        <span>{categoryName}</span>
                        <strong>{total} menu</strong>
                      </div>
                      <div className="mm-progress-track">
                        <div
                          className="mm-progress-fill"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mm-small-empty">
                Belum ada data kategori.
              </div>
            )}
          </div>

          <div className="mm-bottom-card">
            <div className="mm-bottom-heading">
              <div>
                <span className="mm-eyebrow">QUICK OVERVIEW</span>
                <h3>Ringkasan Menu</h3>
              </div>
              <span className="mm-bottom-icon">
                <MenuIcon type="menu" />
              </span>
            </div>

            <div className="mm-overview-list">
              <div>
                <span>Total menu</span>
                <strong>{totalMenus}</strong>
              </div>
              <div>
                <span>Menu tersedia</span>
                <strong className="mm-overview-green">{availableMenus}</strong>
              </div>
              <div>
                <span>Menu habis</span>
                <strong className="mm-overview-gold">{unavailableMenus}</strong>
              </div>
              <div>
                <span>Total kategori</span>
                <strong>{totalCategories}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* CREATE MODAL */}
        {showCreateModal && (
          <MenuFormModal
            mode="create"
            formData={formData}
            categories={restaurantCategories}
            restaurantName={activeRestaurant?.name}
            saving={saving}
            formError={formError}
            onChange={handleFormChange}
            onClose={handleCloseCreateModal}
            onSubmit={handleCreateMenu}
          />
        )}

        {/* EDIT MODAL */}
        {showEditModal && (
          <MenuFormModal
            mode="edit"
            formData={editFormData}
            categories={restaurantCategories}
            restaurantName={activeRestaurant?.name}
            currentImage={editingMenu?.image_url}
            saving={saving}
            formError={formError}
            onChange={handleEditFormChange}
            onClose={handleCloseEditModal}
            onSubmit={handleUpdateMenu}
          />
        )}

        {/* DELETE CONFIRMATION */}
        {deletingMenu && (
          <div
            className="mm-modal-overlay mm-delete-overlay"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !deleting
              ) {
                setDeletingMenu(null);
              }
            }}
          >
            <div className="mm-delete-modal">
              <div className="mm-delete-icon">
                <MenuIcon type="trash" size={27} />
              </div>

              <span className="mm-eyebrow">DELETE MENU</span>
              <h2>Hapus menu ini?</h2>

              <p>
                Kamu akan menghapus menu{" "}
                <strong>{deletingMenu.name}</strong>. Pastikan menu ini memang
                ingin dihapus.
              </p>

              <div className="mm-delete-actions">
                <button
                  type="button"
                  className="mm-button mm-button-light"
                  onClick={() => setDeletingMenu(null)}
                  disabled={deleting}
                >
                  Batal
                </button>

                <button
                  type="button"
                  className="mm-button mm-button-danger"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Menghapus..." : "Ya, Hapus Menu"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default MenuManagementPage;