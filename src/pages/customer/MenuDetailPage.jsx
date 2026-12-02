import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../../context/useCart";
import {
  getMenuById,
  getMenuVariants,
  getMenuAddons,
} from "../../services/menuService";

import "./MenuDetailPage.css";

function MenuDetailPage() {
  const { slug, id } = useParams();
  const { addToCart } = useCart();

  const [table, setTable] = useState(null);

  const [menu, setMenu] = useState(null);
  const [variants, setVariants] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);

  const [addons, setAddons] = useState([]);
  const [selectedAddons, setSelectedAddons] = useState([]);

  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [variantError, setVariantError] = useState("");

  // =========================
  // DATA MEJA
  // =========================

  useEffect(() => {
    try {
      const savedTable = localStorage.getItem("restaurantTable");

      if (!savedTable) {
        setTable(null);
        return;
      }

      const parsedTable = JSON.parse(savedTable);

      const tableData =
        parsedTable?.table ||
        parsedTable?.data?.table ||
        parsedTable?.data ||
        parsedTable;

      setTable(tableData);
    } catch (err) {
      console.error("Gagal membaca data meja:", err);
      setTable(null);
    }
  }, []);

  // =========================
  // AMBIL DETAIL MENU
  // =========================

  useEffect(() => {
    const fetchMenuDetail = async () => {
      try {
        setLoading(true);
        setError("");
        setVariantError("");

        setMenu(null);
        setVariants([]);
        setSelectedVariant(null);
        setAddons([]);
        setSelectedAddons([]);
        setQuantity(1);

        const [menuData, variantData, addonData] = await Promise.all([
          getMenuById(id),
          getMenuVariants(id),
          getMenuAddons(id),
        ]);

        console.log("Detail menu:", menuData);
        console.log("Variant menu:", variantData);
        console.log("Add-on menu:", addonData);

        const menuResult = menuData?.data || menuData;
        setMenu(menuResult);

        const variantResult = Array.isArray(variantData)
          ? variantData
          : Array.isArray(variantData?.data)
            ? variantData.data
            : [];

        setVariants(variantResult);

        const addonResult = Array.isArray(addonData)
          ? addonData
          : Array.isArray(addonData?.data)
            ? addonData.data
            : [];

        setAddons(addonResult);
      } catch (err) {
        console.error("Gagal mengambil detail menu:", err);
        setError("Gagal mengambil detail menu. Silakan coba lagi.");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchMenuDetail();
    } else {
      setLoading(false);
      setError("Menu tidak ditemukan.");
    }
  }, [id]);

  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <main className="detail-loading-screen">
        <div className="detail-loading-content">
          <div className="detail-loading-spinner">
            <div className="detail-loading-logo">H</div>
          </div>

          <h1 className="detail-loading-brand">Hoshi Ramen</h1>
          <p className="detail-loading-text">Memuat menu...</p>
        </div>
      </main>
    );
  }

  // =========================
  // ERROR
  // =========================

  if (error) {
    return (
      <main className="detail-error-screen">
        <div className="detail-error-card">
          <span className="detail-error-icon">!</span>
          <h2>Oops, ada kendala</h2>
          <p>{error}</p>

          <Link to={`/menu/${slug}`} className="detail-error-button">
            Kembali ke Menu
          </Link>
        </div>
      </main>
    );
  }

  if (!menu) {
    return (
      <main className="detail-error-screen">
        <div className="detail-error-card">
          <span className="detail-error-icon">!</span>
          <h2>Menu Tidak Ditemukan</h2>
          <p>Maaf, menu yang kamu cari tidak tersedia.</p>

          <Link to={`/menu/${slug}`} className="detail-error-button">
            Kembali ke Menu
          </Link>
        </div>
      </main>
    );
  }

  // =========================
  // PERHITUNGAN HARGA
  // =========================

  const menuPrice = Number(menu.price) || 0;

  const variantPrice = selectedVariant
    ? Number(selectedVariant.price) || 0
    : 0;

  const addonPrice = selectedAddons.reduce(
    (total, addon) => total + (Number(addon.price) || 0),
    0
  );

  const unitPrice = menuPrice + variantPrice + addonPrice;
  const totalPrice = unitPrice * quantity;

  // =========================
  // PILIH VARIANT
  // =========================

  const handleVariantChange = (variant) => {
    setSelectedVariant(variant);
    setVariantError("");
  };

  // =========================
  // PILIH ADDON
  // =========================

  const handleAddonChange = (addon, checked) => {
    if (checked) {
      setSelectedAddons((currentAddons) => {
        const alreadySelected = currentAddons.some(
          (item) => item.id === addon.id
        );

        if (alreadySelected) return currentAddons;

        return [...currentAddons, addon];
      });
    } else {
      setSelectedAddons((currentAddons) =>
        currentAddons.filter((item) => item.id !== addon.id)
      );
    }
  };

  // =========================
  // TAMBAH KE KERANJANG
  // =========================

  const handleAddToCart = () => {
    if (variants.length > 0 && !selectedVariant) {
      setVariantError("Silakan pilih variant terlebih dahulu.");
      return;
    }

    const cartItem = {
      menuId: menu.id,
      restaurantId: menu.restaurant_id,
      name: menu.name,
      price: menuPrice,
      variant: selectedVariant,
      addons: selectedAddons,
      quantity: quantity,
      totalPrice: totalPrice,
    };

    console.log("Menu yang ditambahkan ke cart:", cartItem);

    addToCart(cartItem);

    alert("Menu berhasil ditambahkan ke keranjang!");
  };

  // =========================
  // LINK KEMBALI
  // =========================

  const menuBackLink = table?.code
    ? `/menu/${slug}?table=${encodeURIComponent(table.code)}`
    : `/menu/${slug}`;

  return (
    <main className="detail-page">
      {/* HEADER */}
      <header className="detail-header">
        <div className="detail-header-inner">
          <Link to={menuBackLink} className="detail-brand">
            <span className="detail-brand-logo">H</span>

            <span className="detail-brand-name">
              Hoshi <strong>Ramen</strong>
            </span>
          </Link>

          <Link to={menuBackLink} className="detail-back">
            <span>←</span>
            Kembali ke Menu
          </Link>
        </div>
      </header>

      {/* KONTEN DETAIL */}
      <div className="detail-container">
        <div className="detail-breadcrumb">
          <Link to={menuBackLink}>Menu</Link>
          <span>/</span>
          <span>{menu.name}</span>
        </div>

        <div className="detail-layout">
          {/* GAMBAR MENU */}
          <div className="detail-image-column">
            <div className="detail-image-wrapper">
              {menu.image_url ? (
                <img
                  src={menu.image_url}
                  alt={menu.name}
                  className="detail-image"
                />
              ) : (
                <div className="detail-image-placeholder">
                  <span>🍜</span>
                  <p>Foto Menu</p>
                </div>
              )}

              <div className="detail-image-tag">
                Hoshi Ramen
              </div>
            </div>
          </div>

          {/* INFORMASI MENU */}
          <div className="detail-info">
            <div className="detail-heading">
              <span className="detail-label">HOSHI RAMEN MENU</span>

              <h1 className="detail-title">{menu.name}</h1>

              <p className="detail-description">
                {menu.description || "Menu lezat pilihan kami."}
              </p>

              <div className="detail-price">
                <span>Harga mulai dari</span>
                <strong>
                  Rp {menuPrice.toLocaleString("id-ID")}
                </strong>
              </div>
            </div>

            <div className="detail-options">
              {/* VARIANT */}
              {variants.length > 0 && (
                <section className="detail-section">
                  <div className="detail-section-title">
                    <div>
                      <h2>Pilih Variant</h2>
                      <p>Pilih salah satu variant yang tersedia</p>
                    </div>

                    <span className="detail-required">Wajib pilih</span>
                  </div>

                  <div className="variant-list">
                    {variants.map((variant) => {
                      const isSelected =
                        selectedVariant?.id === variant.id;

                      const price = Number(variant.price) || 0;

                      return (
                        <button
                          type="button"
                          key={variant.id}
                          className={`variant-item ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() => handleVariantChange(variant)}
                        >
                          <span className="variant-radio">
                            {isSelected && (
                              <span className="variant-radio-dot" />
                            )}
                          </span>

                          <span className="variant-info">
                            <strong>{variant.name}</strong>
                            <small>
                              {price > 0
                                ? `+ Rp ${price.toLocaleString("id-ID")}`
                                : "Gratis"}
                            </small>
                          </span>

                          {isSelected && (
                            <span className="variant-selected-icon">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {variantError && (
                    <p className="detail-validation-error">
                      {variantError}
                    </p>
                  )}
                </section>
              )}

              {/* ADDON */}
              {addons.length > 0 && (
                <section className="detail-section">
                  <div className="detail-section-title">
                    <div>
                      <h2>Tambahan</h2>
                      <p>Tambahkan topping sesuai selera</p>
                    </div>

                    <span className="detail-optional">Opsional</span>
                  </div>

                  <div className="addon-list">
                    {addons.map((addon) => {
                      const isSelected = selectedAddons.some(
                        (item) => item.id === addon.id
                      );

                      return (
                        <label
                          key={addon.id}
                          className={`addon-item ${
                            isSelected ? "selected" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) =>
                              handleAddonChange(addon, e.target.checked)
                            }
                          />

                          <span className="addon-check">
                            {isSelected && "✓"}
                          </span>

                          <span className="addon-info">
                            <strong>{addon.name}</strong>
                            <small>
                              + Rp{" "}
                              {(Number(addon.price) || 0).toLocaleString(
                                "id-ID"
                              )}
                            </small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* JUMLAH */}
              <section className="detail-section detail-quantity-section">
                <div className="detail-section-title">
                  <div>
                    <h2>Jumlah Pesanan</h2>
                    <p>Atur jumlah menu yang ingin dipesan</p>
                  </div>
                </div>

                <div className="quantity-control">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    disabled={quantity <= 1}
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                  >
                    −
                  </button>

                  <span>{quantity}</span>

                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() =>
                      setQuantity((current) => current + 1)
                    }
                  >
                    +
                  </button>
                </div>
              </section>
            </div>

            {/* RINGKASAN TOTAL */}
            <div className="detail-total">
              <div className="detail-total-info">
                <span>Total Pesanan</span>
                <small>
                  {quantity} item{quantity > 1 ? "s" : ""}
                </small>
              </div>

              <strong>
                Rp {totalPrice.toLocaleString("id-ID")}
              </strong>
            </div>

            {/* TOMBOL KERANJANG */}
            <button
              type="button"
              className="detail-cart-button"
              onClick={handleAddToCart}
            >
              <span className="detail-cart-icon">＋</span>
              <span>Tambah ke Keranjang</span>
              <span className="detail-cart-price">
                Rp {totalPrice.toLocaleString("id-ID")}
              </span>
            </button>

            <p className="detail-note">
              Pastikan pilihan menu dan jumlah pesanan sudah sesuai.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default MenuDetailPage;