
import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../services/categoryService";

import { getAdminMenus } from "../../services/menuService";

import "./CategoryPage.css";

function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);

  // RESTORAN AKTIF
  const [activeRestaurant, setActiveRestaurant] = useState(null);

  // MODAL TAMBAH
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    restaurant_id: "",
    name: "",
    slug: "",
    description: "",
    sort_order: 0,
  });

  // MODAL EDIT
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [editFormData, setEditFormData] = useState({
    restaurant_id: "",
    name: "",
    slug: "",
    description: "",
    sort_order: 0,
  });

  // HAPUS KATEGORI
  const [deleting, setDeleting] = useState(false);

  // =========================================
  // AMBIL RESTORAN AKTIF
  // =========================================

  const getActiveRestaurant = () => {
    const savedUser = localStorage.getItem("adminUser");

    if (savedUser) {
      try {
        const adminUser = JSON.parse(savedUser);

        if (adminUser?.restaurant_id) {
          let restaurant = null;

          const savedRestaurant =
            localStorage.getItem("adminRestaurant");

          if (savedRestaurant) {
            try {
              const parsedRestaurant =
                JSON.parse(savedRestaurant);

              if (
                Number(parsedRestaurant?.id) ===
                Number(adminUser.restaurant_id)
              ) {
                restaurant = parsedRestaurant;
              }
            } catch (error) {
              console.error(
                "Gagal membaca adminRestaurant:",
                error
              );
            }
          }

          return {
            id: Number(adminUser.restaurant_id),
            name:
              restaurant?.name ||
              adminUser?.restaurant?.name ||
              "Restoran",
          };
        }
      } catch (error) {
        console.error(
          "Gagal membaca adminUser:",
          error
        );
      }
    }

    // FALLBACK ADMIN RESTAURANT
    const savedRestaurant =
      localStorage.getItem("adminRestaurant");

    if (savedRestaurant) {
      try {
        const restaurant = JSON.parse(savedRestaurant);

        if (restaurant?.id) {
          return {
            ...restaurant,
            id: Number(restaurant.id),
          };
        }
      } catch (error) {
        console.error(
          "Gagal membaca adminRestaurant:",
          error
        );
      }
    }

    return null;
  };

  // =========================================
  // LOAD DATA
  // =========================================

  useEffect(() => {
    const restaurant = getActiveRestaurant();

    setActiveRestaurant(restaurant);

    loadCategories(restaurant);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCategories = async (
    restaurant = getActiveRestaurant()
  ) => {
    try {
      setLoading(true);

      if (!restaurant?.id) {
        console.error(
          "Restaurant ID tidak ditemukan."
        );

        setCategories([]);
        setMenus([]);

        return;
      }

      const restaurantId = Number(restaurant.id);

      const [
        categoryResponse,
        menuResponse,
      ] = await Promise.all([
        getAdminCategories(),
        getAdminMenus(),
      ]);

      // NORMALISASI DATA KATEGORI
      let categoryData = [];

      if (Array.isArray(categoryResponse)) {
        categoryData = categoryResponse;
      } else if (Array.isArray(categoryResponse?.data)) {
        categoryData = categoryResponse.data;
      } else if (Array.isArray(categoryResponse?.categories)) {
        categoryData = categoryResponse.categories;
      } else if (
        Array.isArray(categoryResponse?.data?.data)
      ) {
        categoryData = categoryResponse.data.data;
      } else if (
        Array.isArray(categoryResponse?.data?.categories)
      ) {
        categoryData = categoryResponse.data.categories;
      }

      // NORMALISASI DATA MENU
      let menuData = [];

      if (Array.isArray(menuResponse)) {
        menuData = menuResponse;
      } else if (Array.isArray(menuResponse?.data)) {
        menuData = menuResponse.data;
      } else if (Array.isArray(menuResponse?.menus)) {
        menuData = menuResponse.menus;
      } else if (
        Array.isArray(menuResponse?.data?.data)
      ) {
        menuData = menuResponse.data.data;
      } else if (
        Array.isArray(menuResponse?.data?.menus)
      ) {
        menuData = menuResponse.data.menus;
      }

      // FILTER KATEGORI BERDASARKAN RESTORAN
      const filteredCategories = categoryData.filter(
        (category) => {
          const categoryRestaurantId =
            category?.restaurant_id ??
            category?.restaurant?.id;

          if (
            categoryRestaurantId !== undefined &&
            categoryRestaurantId !== null
          ) {
            return (
              Number(categoryRestaurantId) === restaurantId
            );
          }

          return true;
        }
      );

      // FILTER MENU BERDASARKAN RESTORAN
      const filteredMenus = menuData.filter((menu) => {
        const menuRestaurantId =
          menu?.restaurant_id ??
          menu?.restaurant?.id;

        if (
          menuRestaurantId !== undefined &&
          menuRestaurantId !== null
        ) {
          return Number(menuRestaurantId) === restaurantId;
        }

        return true;
      });

      setCategories(filteredCategories);
      setMenus(filteredMenus);
    } catch (error) {
      console.error("Gagal mengambil data:", error);

      setCategories([]);
      setMenus([]);

      alert(
        "Gagal mengambil data kategori dan menu."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================
  // GENERATE SLUG
  // =========================================

  const generateSlug = (value) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  // =========================================
  // FORM TAMBAH
  // =========================================

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    if (name === "name") {
      setFormData((currentData) => ({
        ...currentData,
        name: value,
        slug: generateSlug(value),
      }));

      return;
    }

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  // =========================================
  // FORM EDIT
  // =========================================

  const handleEditFormChange = (event) => {
    const { name, value } = event.target;

    if (name === "name") {
      setEditFormData((currentData) => ({
        ...currentData,
        name: value,
        slug: generateSlug(value),
      }));

      return;
    }

    setEditFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  // =========================================
  // BUKA MODAL TAMBAH
  // =========================================

  const handleOpenAddModal = () => {
    const restaurant = getActiveRestaurant();

    if (!restaurant?.id) {
      alert("Restoran aktif tidak ditemukan.");
      return;
    }

    setActiveRestaurant(restaurant);

    setFormData({
      restaurant_id: Number(restaurant.id),
      name: "",
      slug: "",
      description: "",
      sort_order: categories.length + 1,
    });

    setFormError("");
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    if (saving) return;

    setShowAddModal(false);
    setFormError("");
  };

  // =========================================
  // SIMPAN KATEGORI
  // =========================================

  const handleCreateCategory = async (event) => {
    event.preventDefault();

    setFormError("");

    const restaurant = getActiveRestaurant();

    if (!restaurant?.id) {
      setFormError(
        "Restoran aktif tidak ditemukan."
      );
      return;
    }

    if (!formData.name.trim()) {
      setFormError(
        "Nama kategori wajib diisi."
      );
      return;
    }

    if (!formData.slug.trim()) {
      setFormError(
        "Slug kategori wajib diisi."
      );
      return;
    }

    try {
      setSaving(true);

      const categoryData = {
        restaurant_id: Number(restaurant.id),
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        sort_order: Number(formData.sort_order),
      };

      await createCategory(categoryData);

      setShowAddModal(false);

      setFormData({
        restaurant_id: Number(restaurant.id),
        name: "",
        slug: "",
        description: "",
        sort_order: 0,
      });

      await loadCategories(restaurant);

      alert("Kategori berhasil ditambahkan.");
    } catch (error) {
      console.error(
        "Gagal menambahkan kategori:",
        error
      );

      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;

        const firstError = Object.values(errors)
          .flat()
          .find(Boolean);

        setFormError(
          firstError || "Data kategori tidak valid."
        );
      } else if (error.response?.data?.message) {
        setFormError(error.response.data.message);
      } else {
        setFormError(
          "Gagal menambahkan kategori. Silakan coba lagi."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // BUKA MODAL EDIT
  // =========================================

  const handleOpenEditModal = (category) => {
    const restaurant = getActiveRestaurant();

    if (!restaurant?.id) {
      alert("Restoran aktif tidak ditemukan.");
      return;
    }

    setActiveRestaurant(restaurant);
    setEditingCategory(category);

    setEditFormData({
      restaurant_id: Number(restaurant.id),
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      sort_order:
        category.sort_order ??
        category.order ??
        0,
    });

    setEditError("");
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    if (editSaving) return;

    setShowEditModal(false);
    setEditingCategory(null);
    setEditError("");
  };

  // =========================================
  // UPDATE KATEGORI
  // =========================================

  const handleUpdateCategory = async (event) => {
    event.preventDefault();

    setEditError("");

    if (!editingCategory) {
      setEditError("Kategori tidak ditemukan.");
      return;
    }

    const restaurant = getActiveRestaurant();

    if (!restaurant?.id) {
      setEditError(
        "Restoran aktif tidak ditemukan."
      );
      return;
    }

    if (!editFormData.name.trim()) {
      setEditError(
        "Nama kategori wajib diisi."
      );
      return;
    }

    if (!editFormData.slug.trim()) {
      setEditError(
        "Slug kategori wajib diisi."
      );
      return;
    }

    try {
      setEditSaving(true);

      const categoryData = {
        restaurant_id: Number(restaurant.id),
        name: editFormData.name.trim(),
        slug: editFormData.slug.trim(),
        description: editFormData.description.trim(),
        sort_order: Number(editFormData.sort_order),
      };

      await updateCategory(
        editingCategory.id,
        categoryData
      );

      setShowEditModal(false);
      setEditingCategory(null);

      await loadCategories(restaurant);

      alert("Kategori berhasil diperbarui.");
    } catch (error) {
      console.error(
        "Gagal memperbarui kategori:",
        error
      );

      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;

        const firstError = Object.values(errors)
          .flat()
          .find(Boolean);

        setEditError(
          firstError || "Data kategori tidak valid."
        );
      } else if (error.response?.data?.message) {
        setEditError(error.response.data.message);
      } else {
        setEditError(
          "Gagal memperbarui kategori. Silakan coba lagi."
        );
      }
    } finally {
      setEditSaving(false);
    }
  };

  // =========================================
  // HITUNG JUMLAH MENU DALAM KATEGORI
  // =========================================

  const getMenuCount = (category) => {
    return menus.filter((menu) => {
      const menuCategoryId =
        menu.category_id ??
        menu.category?.id ??
        menu.category?.category_id;

      const menuCategoryName =
        menu.category?.name ??
        menu.category_name;

      const sameCategoryId =
        menuCategoryId !== undefined &&
        menuCategoryId !== null &&
        Number(menuCategoryId) === Number(category.id);

      const sameCategoryName =
        menuCategoryName &&
        category.name &&
        menuCategoryName
          .toString()
          .trim()
          .toLowerCase() ===
        category.name
          .toString()
          .trim()
          .toLowerCase();

      return sameCategoryId || sameCategoryName;
    }).length;
  };

  // =========================================
  // HAPUS KATEGORI
  // =========================================

  const handleDeleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus kategori "${category.name}"?`
    );

    if (!confirmed) return;

    const restaurant = getActiveRestaurant();

    if (!restaurant?.id) {
      alert("Restoran aktif tidak ditemukan.");
      return;
    }

    const menuCount = getMenuCount(category);

    if (menuCount > 0) {
      alert(
        `Kategori "${category.name}" tidak dapat dihapus karena masih memiliki ${menuCount} menu.\n\n` +
        "Silakan hapus atau pindahkan menu tersebut ke kategori lain terlebih dahulu."
      );
      return;
    }

    try {
      setDeleting(true);

      await deleteCategory(category.id);

      await loadCategories(restaurant);

      alert("Kategori berhasil dihapus.");
    } catch (error) {
      console.error(
        "Gagal menghapus kategori:",
        error
      );

      const status = error.response?.status;

      const message =
        error.response?.data?.message || "";

      const errorText =
        error.response?.data?.error || "";

      const fullErrorMessage =
        `${message} ${errorText}`.toLowerCase();

      if (
        status === 409 ||
        fullErrorMessage.includes("foreign key") ||
        fullErrorMessage.includes(
          "integrity constraint violation"
        ) ||
        fullErrorMessage.includes(
          "menus_category_id_foreign"
        )
      ) {
        alert(
          `Kategori "${category.name}" tidak dapat dihapus karena masih digunakan oleh data lain.`
        );

        return;
      }

      if (message) {
        alert(message);
      } else {
        alert(
          "Gagal menghapus kategori. Silakan coba lagi."
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  // =========================================
  // STATISTIK
  // =========================================

  const totalCategories = categories.length;
  const totalMenus = menus.length;

  const categoryWithMostMenus = [...categories].sort(
    (a, b) => getMenuCount(b) - getMenuCount(a)
  )[0];

  const mostMenusCount = categoryWithMostMenus
    ? getMenuCount(categoryWithMostMenus)
    : 0;

  const getCategoryOrder = (category, index) => {
    return (
      category.sort_order ??
      category.order ??
      index + 1
    );
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="category-page">
      <AdminSidebar />

      <main className="category-main">
        {/* HEADER */}

        <div className="category-header">
          <div>
            <span className="category-eyebrow">
              MANAGEMENT
            </span>

            <h1>Kategori Menu</h1>

            <p>
              Kelola kategori menu{" "}
              {activeRestaurant?.name || "restoran"}.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="category-primary-button"
          >
            + Tambah Kategori
          </button>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="category-loading">
            Memuat data kategori...
          </div>
        ) : (
          <>
            {/* STATISTIK */}

            <div className="category-statistics">
              <StatCard
                label="Total Kategori"
                value={totalCategories}
                description="Kategori menu yang tersedia"
              />

              <StatCard
                label="Total Menu"
                value={totalMenus}
                description="Seluruh menu restoran"
              />

              <StatCard
                label="Kategori Terbanyak"
                value={categoryWithMostMenus?.name || "-"}
                description={`${mostMenusCount} menu`}
                small
              />
            </div>

            {/* CONTENT */}

            <div className="category-content">
              {/* DAFTAR KATEGORI */}

              <div className="category-panel">
                <div className="category-panel-header">
                  <h2>Daftar Kategori</h2>

                  <p>
                    Kelola kategori menu{" "}
                    {activeRestaurant?.name || "restoran"}.
                  </p>
                </div>

                {categories.length === 0 ? (
                  <div className="category-empty">
                    Belum ada kategori.
                  </div>
                ) : (
                  <div className="category-table-wrapper">
                    <table className="category-table">
                      <thead>
                        <tr>
                          <th>Kategori</th>
                          <th>Jumlah Menu</th>
                          <th style={{ textAlign: "center" }}>
                            Urutan
                          </th>
                          <th style={{ textAlign: "center" }}>
                            Aksi
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {categories.map((category, index) => {
                          const menuCount =
                            getMenuCount(category);

                          return (
                            <tr key={category.id}>
                              <td>
                                <div className="category-name">
                                  <div className="category-initial">
                                    {category.name
                                      ?.charAt(0)
                                      ?.toUpperCase() || "?"}
                                  </div>

                                  <div>
                                    <strong>
                                      {category.name || "-"}
                                    </strong>

                                    <span>
                                      {category.description ||
                                        "Tidak ada deskripsi."}
                                    </span>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <div className="category-menu-count">
                                  {menuCount}{" "}
                                  <span>menu</span>
                                </div>
                              </td>

                              <td style={{ textAlign: "center" }}>
                                {getCategoryOrder(
                                  category,
                                  index
                                )}
                              </td>

                              <td>
                                <div className="category-actions">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenEditModal(
                                        category
                                      )
                                    }
                                    className="category-action-button"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteCategory(
                                        category
                                      )
                                    }
                                    disabled={deleting}
                                    className="category-action-button delete"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* KOMPOSISI KATEGORI */}

              <div className="category-panel">
                <div className="category-composition">
                  <h2 style={{
                    margin: 0,
                    color: "#28191f",
                    fontSize: "17px",
                  }}>
                    Komposisi Kategori
                  </h2>

                  <p style={{
                    margin: "7px 0 22px",
                    color: "#a09798",
                    fontSize: "11px",
                    lineHeight: 1.6,
                  }}>
                    Distribusi menu berdasarkan kategori.
                  </p>

                  {categories.length === 0 ? (
                    <div className="category-empty">
                      Belum ada data komposisi.
                    </div>
                  ) : (
                    categories.map((category) => {
                      const menuCount =
                        getMenuCount(category);

                      const percentage =
                        totalMenus > 0
                          ? Math.round(
                              (menuCount / totalMenus) * 100
                            )
                          : 0;

                      return (
                        <CategoryProgress
                          key={category.id}
                          name={category.name || "-"}
                          total={`${menuCount} menu`}
                          percentage={percentage}
                        />
                      );
                    })
                  )}

                  <div className="category-highlight">
                    <span>
                      Kategori dengan menu terbanyak
                    </span>

                    <strong>
                      {categoryWithMostMenus?.name || "-"}
                    </strong>

                    <p>
                      {totalMenus > 0
                        ? `${Math.round(
                            (mostMenusCount / totalMenus) * 100
                          )}% dari seluruh menu`
                        : "Belum ada menu"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* =====================================
          MODAL TAMBAH
      ===================================== */}

      {showAddModal && (
        <ModalOverlay onClose={handleCloseAddModal}>
          <ModalHeader
            label="TAMBAH KATEGORI"
            title="Tambah Kategori"
            description="Tambahkan kategori baru untuk menu restoran."
          />

          <form onSubmit={handleCreateCategory}>
            <div className="category-modal-body">
              {formError && (
                <ErrorMessage message={formError} />
              )}

              <FormField
                label="Nama Kategori"
                name="name"
                value={formData.name}
                onChange={handleFormChange}
                placeholder="Contoh: Makanan"
                disabled={saving}
              />

              <FormField
                label="Slug"
                name="slug"
                value={formData.slug}
                onChange={handleFormChange}
                placeholder="makanan"
                disabled={saving}
              />

              <FormField
                label="Deskripsi"
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="Deskripsi singkat kategori..."
                textarea
                disabled={saving}
              />

              <FormField
                label="Urutan"
                name="sort_order"
                type="number"
                value={formData.sort_order}
                onChange={handleFormChange}
                disabled={saving}
              />
            </div>

            <ModalFooter
              onCancel={handleCloseAddModal}
              loading={saving}
              loadingText="Menyimpan..."
              submitText="Simpan Kategori"
            />
          </form>
        </ModalOverlay>
      )}

      {/* =====================================
          MODAL EDIT
      ===================================== */}

      {showEditModal && (
        <ModalOverlay onClose={handleCloseEditModal}>
          <ModalHeader
            label="EDIT KATEGORI"
            title="Edit Kategori"
            description="Perbarui informasi kategori menu."
          />

          <form onSubmit={handleUpdateCategory}>
            <div className="category-modal-body">
              {editError && (
                <ErrorMessage message={editError} />
              )}

              <FormField
                label="Nama Kategori"
                name="name"
                value={editFormData.name}
                onChange={handleEditFormChange}
                placeholder="Contoh: Makanan"
                disabled={editSaving}
              />

              <FormField
                label="Slug"
                name="slug"
                value={editFormData.slug}
                onChange={handleEditFormChange}
                placeholder="makanan"
                disabled={editSaving}
              />

              <FormField
                label="Deskripsi"
                name="description"
                value={editFormData.description}
                onChange={handleEditFormChange}
                placeholder="Deskripsi singkat kategori..."
                textarea
                disabled={editSaving}
              />

              <FormField
                label="Urutan"
                name="sort_order"
                type="number"
                value={editFormData.sort_order}
                onChange={handleEditFormChange}
                disabled={editSaving}
              />
            </div>

            <ModalFooter
              onCancel={handleCloseEditModal}
              loading={editSaving}
              loadingText="Menyimpan..."
              submitText="Simpan Perubahan"
            />
          </form>
        </ModalOverlay>
      )}
    </div>
  );
}

// =========================================
// STAT CARD
// =========================================

function StatCard({
  label,
  value,
  description,
  small = false,
}) {
  return (
    <div className="category-stat-card">
      <span className="category-stat-label">
        {label}
      </span>

      <strong
        className="category-stat-value"
        style={{
          fontSize: small ? "21px" : undefined,
        }}
      >
        {value}
      </strong>

      <span className="category-stat-description">
        {description}
      </span>
    </div>
  );
}

// =========================================
// CATEGORY PROGRESS
// =========================================

function CategoryProgress({
  name,
  total,
  percentage,
}) {
  return (
    <div className="category-progress-item">
      <div className="category-progress-heading">
        <span>{name}</span>
        <span>{total}</span>
      </div>

      <div className="category-progress-track">
        <div
          className="category-progress-fill"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

// =========================================
// MODAL OVERLAY
// =========================================

function ModalOverlay({
  children,
  onClose,
}) {
  return (
    <div
      className="category-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="category-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// =========================================
// MODAL HEADER
// =========================================

function ModalHeader({
  label,
  title,
  description,
}) {
  return (
    <div className="category-modal-header">
      <span>{label}</span>

      <h2>{title}</h2>

      <p>{description}</p>
    </div>
  );
}

// =========================================
// MODAL FOOTER
// =========================================

function ModalFooter({
  onCancel,
  loading,
  loadingText,
  submitText,
}) {
  return (
    <div className="category-modal-footer">
      <button
        type="button"
        onClick={onCancel}
        disabled={loading}
        className="category-cancel-button"
      >
        Batal
      </button>

      <button
        type="submit"
        disabled={loading}
        className="category-submit-button"
      >
        {loading ? loadingText : submitText}
      </button>
    </div>
  );
}

// =========================================
// FORM FIELD
// =========================================

function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  disabled,
  textarea = false,
}) {
  return (
    <div className="category-form-field">
      <label htmlFor={`category-${name}`}>
        {label}
      </label>

      {textarea ? (
        <textarea
          id={`category-${name}`}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          rows={3}
        />
      ) : (
        <input
          id={`category-${name}`}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
        />
      )}
    </div>
  );
}

// =========================================
// ERROR MESSAGE
// =========================================

function ErrorMessage({ message }) {
  return (
    <div className="category-form-error">
      {message}
    </div>
  );
}

export default CategoryPage;
