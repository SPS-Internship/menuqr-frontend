import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import MenuCard from "../../components/customer/MenuCard";
import { getMenus } from "../../services/menuService";
import { getCategories } from "../../services/categoryService";
import { getTableByCode } from "../../services/tableService";

const bannerSlides = [
  {
    image: "/images/slideshow/ramen-1.jpg",
    alt: "Hoshi Ramen Special",
  },
  {
    image: "/images/slideshow/ramen-2.jpg",
    alt: "Japanese Ramen",
  },
  {
    image: "/images/slideshow/ramen-3.jpg",
    alt: "Authentic Japanese Ramen",
  },
];

const getSalesCount = (menu) => {
  const value =
    menu.total_sold ??
    menu.sold_count ??
    menu.order_count ??
    menu.total_ordered;

  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
};

const hasSalesData = (menu) =>
  menu.total_sold != null ||
  menu.sold_count != null ||
  menu.order_count != null ||
  menu.total_ordered != null;

const isBestSeller = (menu) =>
  menu.is_best_seller === true ||
  menu.is_best_seller === 1 ||
  menu.is_best_seller === "1" ||
  getSalesCount(menu) > 0;

const isRecommended = (menu) =>
  menu.is_recommended === true ||
  menu.is_recommended === 1 ||
  menu.is_recommended === "1" ||
  menu.is_featured === true ||
  menu.is_featured === 1 ||
  menu.is_featured === "1";

function MenuPage() {
  const { slug } = useParams();
  const restaurantSlug = slug;

  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");

  const [table, setTable] = useState(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState("");

  const [activeSlide, setActiveSlide] = useState(0);

  // AMBIL DATA MENU DAN KATEGORI
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [menuData, categoryData] = await Promise.all([
          getMenus(restaurantSlug),
          getCategories(),
        ]);

        const normalizedMenus = Array.isArray(menuData)
          ? menuData
          : menuData?.menus || menuData?.data?.menus || menuData?.data || [];

        const normalizedCategories = Array.isArray(categoryData)
          ? categoryData
          : categoryData?.data?.categories || categoryData?.data || [];

        setMenus(Array.isArray(normalizedMenus) ? normalizedMenus : []);

        setCategories(
          Array.isArray(normalizedCategories) ? normalizedCategories : [],
        );
      } catch (error) {
        console.error("Gagal mengambil data menu:", error);
        setMenus([]);
        setCategories([]);
      }
    };

    if (restaurantSlug) {
      fetchData();
    }
  }, [restaurantSlug]);

  // SLIDESHOW OTOMATIS
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((previous) => (previous + 1) % bannerSlides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // AMBIL DATA MEJA DARI QR CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableCode = params.get("table");

    if (!tableCode || !restaurantSlug) {
      setTable(null);
      setTableLoading(false);
      setTableError("");
      return;
    }

    const fetchTable = async () => {
      try {
        setTableLoading(true);
        setTableError("");

        const response = await getTableByCode(restaurantSlug, tableCode);

        const tableData =
          response?.table ||
          response?.data?.table ||
          response?.data ||
          response;

        setTable(tableData);

        localStorage.setItem("restaurantTable", JSON.stringify(response));

        localStorage.setItem("restaurantSlug", restaurantSlug);
        localStorage.setItem("restaurantTableCode", tableCode);

        localStorage.setItem(
          "menuReturnUrl",
          `/menu/${restaurantSlug}?table=${tableCode}`,
        );
      } catch (error) {
        console.error("Gagal mengambil data meja:", error);
        setTableError("Meja tidak ditemukan");
        setTable(null);
      } finally {
        setTableLoading(false);
      }
    };

    fetchTable();
  }, [restaurantSlug]);

  // NOMOR MEJA
  const currentTableCode =
    new URLSearchParams(window.location.search).get("table") ||
    table?.code ||
    "";

  const menuLink = currentTableCode
    ? `/menu/${restaurantSlug}?table=${encodeURIComponent(currentTableCode)}`
    : `/menu/${restaurantSlug}`;

  // FILTER MENU
  const filteredMenus = menus.filter((menu) => {
    const menuName = menu.name?.toLowerCase() || "";
    const searchText = search.toLowerCase();

    const matchesSearch = menuName.includes(searchText);

    const matchesCategory =
      selectedCategory === "all" ||
      String(menu.category_id) === String(selectedCategory);

    return matchesSearch && matchesCategory;
  });

  // MENU PALING LARIS
  const actualBestSellerMenus = [...menus]
    .filter(isBestSeller)
    .sort((a, b) => getSalesCount(b) - getSalesCount(a))
    .slice(0, 4);

  const bestSellerMenus =
    actualBestSellerMenus.length > 0
      ? actualBestSellerMenus
      : menus.slice(0, 4);

  // MENU REKOMENDASI
  const actualRecommendedMenus = menus.filter(isRecommended).slice(0, 4);

  const recommendedMenus =
    actualRecommendedMenus.length > 0
      ? actualRecommendedMenus
      : menus.slice(4, 8).length > 0
        ? menus.slice(4, 8)
        : menus.slice(0, 4);

  // NAVIGASI SCROLL
  const scrollToSection = (event, sectionId) => {
    event.preventDefault();

    const section = document.getElementById(sectionId);
    if (!section) return;

    const navbarHeight = window.innerWidth <= 767 ? 85 : 105;

    const sectionPosition =
      section.getBoundingClientRect().top + window.scrollY - navbarHeight;

    window.scrollTo({
      top: Math.max(0, sectionPosition),
      behavior: "smooth",
    });
  };

  const handleHomeClick = (event) => {
    event.preventDefault();

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <main className="menu-page">
      {/* NAVBAR */}
      <nav className="hero-floating-nav">
        <a href={menuLink} className="hero-brand" onClick={handleHomeClick}>
          <span className="hero-brand-logo">H</span>

          <span className="hero-brand-text">
            <strong>HOSHI RAMEN</strong>
            <small>Japanese comfort food</small>
          </span>
        </a>

        {/* NAVIGASI DESKTOP */}
        <div className="hero-nav-links">
          <a
            href="#beranda"
            className="hero-nav-link"
            onClick={handleHomeClick}
          >
            Beranda
          </a>

          <a
            href="#paling-laris"
            className="hero-nav-link"
            onClick={(event) => scrollToSection(event, "paling-laris")}
          >
            Paling Laris
          </a>

          <a
            href="#rekomendasi"
            className="hero-nav-link"
            onClick={(event) => scrollToSection(event, "rekomendasi")}
          >
            Rekomendasi
          </a>

          <a
            href="#menu"
            className="hero-nav-link"
            onClick={(event) => scrollToSection(event, "menu")}
          >
            Semua Menu
          </a>
        </div>

        <div className="hero-nav-actions">
          {/* STATUS MEJA */}
          {(tableLoading || table || tableError) && (
            <div className="hero-table-status">
              {tableLoading ? (
                <>
                  <span className="table-loading-spinner" />
                  <span>Mencari meja...</span>
                </>
              ) : tableError ? (
                <span>{tableError}</span>
              ) : (
                <>
                  <span className="table-status-dot" />
                  <strong>
                    {table?.name || table?.code || currentTableCode}
                  </strong>
                </>
              )}
            </div>
          )}

          {/* CART ICON */}
          <Link
            to="/cart"
            className="hero-cart-link"
            aria-label="Buka keranjang"
            title="Keranjang"
          >
            <svg
              viewBox="0 0 24 24"
              width="25"
              height="25"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
          </Link>
        </div>
      </nav>

      {/* HERO SLIDESHOW */}
      <section className="menu-hero" id="beranda">
        <div className="menu-hero-image-wrapper">
          {bannerSlides.map((slide, index) => (
            <img
              key={slide.image}
              src={slide.image}
              alt={slide.alt}
              className={`menu-hero-image ${
                activeSlide === index ? "active" : ""
              }`}
            />
          ))}
        </div>

        <div className="menu-hero-overlay">
          <div className="menu-hero-text">
            <span className="hero-eyebrow">AUTHENTIC JAPANESE FOOD</span>

            <h1>
              Nikmati Kelezatan
              <br />
              Ramen Favoritmu
            </h1>

            <p>
              Cita rasa Jepang dalam setiap sajian. Temukan hidangan favoritmu
              bersama Hoshi Ramen.
            </p>
          </div>
        </div>

        <div className="menu-hero-indicators">
          {bannerSlides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              aria-label={`Tampilkan foto ${index + 1}`}
              aria-current={activeSlide === index}
              className={activeSlide === index ? "active" : ""}
              onClick={() => setActiveSlide(index)}
            />
          ))}
        </div>

        <div className="hero-scroll-hint">
          <span>SCROLL TO EXPLORE</span>
          <span className="hero-scroll-line" />
        </div>
      </section>

      {/* MENU PALING LARIS */}
      <section
        className="featured-section best-seller-section"
        id="paling-laris"
      >
        <div className="container">
          <div className="featured-heading">
            <span>FAVORIT PELANGGAN</span>
            <h2>Menu Paling Laris</h2>
            <p>Pilihan hidangan Hoshi Ramen.</p>
          </div>

          {bestSellerMenus.length > 0 ? (
            <div className="featured-grid">
              {bestSellerMenus.map((menu) => (
                <div className="featured-grid-item" key={menu.id}>
                  <MenuCard menu={menu} restaurantSlug={restaurantSlug} />
                </div>
              ))}
            </div>
          ) : (
            <div className="featured-empty">Menu belum tersedia.</div>
          )}
        </div>
      </section>

      {/* REKOMENDASI */}
      <section
        className="featured-section recommendation-section"
        id="rekomendasi"
      >
        <div className="container">
          <div className="featured-heading">
            <span>HANDPICKED FOR YOU</span>
            <h2>Rekomendasi Hoshi</h2>
            <p>Temukan pilihan hidangan untuk menemani harimu.</p>
          </div>

          {recommendedMenus.length > 0 ? (
            <div className="featured-grid">
              {recommendedMenus.map((menu) => (
                <div className="featured-grid-item" key={menu.id}>
                  <MenuCard menu={menu} restaurantSlug={restaurantSlug} />
                </div>
              ))}
            </div>
          ) : (
            <div className="featured-empty">Belum ada menu rekomendasi.</div>
          )}
        </div>
      </section>

      {/* SEMUA MENU */}
      <section className="menu-content">
        <div className="container">
          <div className="menu-main-heading">
            <span>OUR SPECIAL MENU</span>
            <h2>Jelajahi Semua Menu</h2>
            <p>Temukan hidangan favoritmu di Hoshi Ramen.</p>
          </div>

          {/* SEARCH */}
          <div className="menu-search-box">
            <span className="menu-search-icon">⌕</span>

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari menu favoritmu..."
              aria-label="Cari menu"
            />
          </div>

          {/* KATEGORI */}
          <div className="menu-category-scroll">
            <button
              type="button"
              className={`category-button ${
                selectedCategory === "all" ? "active" : ""
              }`}
              onClick={() => setSelectedCategory("all")}
            >
              Semua
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`category-button ${
                  String(selectedCategory) === String(category.id)
                    ? "active"
                    : ""
                }`}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* DAFTAR MENU */}
          <section id="menu" className="all-menu-section">
            <div className="menu-heading-row">
              <div>
                <span className="menu-heading-eyebrow">PILIHAN UNTUKMU</span>

                <h2>Menu Kami</h2>
              </div>

              <span className="menu-count">{filteredMenus.length} menu</span>
            </div>

            {filteredMenus.length > 0 ? (
              <div className="menu-grid">
                {filteredMenus.map((menu) => (
                  <div className="menu-grid-item" key={menu.id}>
                    <MenuCard menu={menu} restaurantSlug={restaurantSlug} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="menu-empty">
                <div className="menu-empty-icon">🍜</div>
                <h3>Menu tidak ditemukan</h3>
                <p>Coba gunakan kata kunci atau kategori lainnya.</p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("all");
                  }}
                >
                  Tampilkan Semua Menu
                </button>
              </div>
            )}
          </section>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="menu-footer">
        <div className="menu-footer-brand">
          <span className="menu-footer-logo">H</span>

          <div>
            <strong>HOSHI RAMEN</strong>
            <small>Japanese comfort food</small>
          </div>
        </div>

        <p>
          Sajian hangat, rasa autentik, dan pengalaman istimewa dalam setiap
          mangkuk.
        </p>

        <span className="menu-footer-copy">
          © {new Date().getFullYear()} Hoshi Ramen
        </span>
      </footer>

      {/* NAVIGASI BAWAH MOBILE */}
      <nav className="mobile-bottom-nav">
        <a
          href="#beranda"
          className="bottom-nav-item"
          onClick={handleHomeClick}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
          </svg>
          <small>Beranda</small>
        </a>

        <a
          href="#paling-laris"
          className="bottom-nav-item"
          onClick={(event) => scrollToSection(event, "paling-laris")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 22a8 8 0 0 0 8-8c0-4-3-7-5-9 0 3-2 4-2 4-1-4-4-7-4-7 0 4-5 7-5 12a8 8 0 0 0 8 8Z" />
            <path d="M12 22a4 4 0 0 0 4-4c0-2-2-4-3-5 0 2-2 3-2 3-1-2-2-3-2-3a6 6 0 0 0-1 5 4 4 0 0 0 4 4Z" />
          </svg>
          <small>Paling Laris</small>
        </a>

        <a
          href="#rekomendasi"
          className="bottom-nav-item"
          onClick={(event) => scrollToSection(event, "rekomendasi")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>
          <small>Rekomendasi</small>
        </a>

        <a
          href="#menu"
          className="bottom-nav-item"
          onClick={(event) => scrollToSection(event, "menu")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <small>Semua Menu</small>
        </a>
      </nav>
    </main>
  );
}

export default MenuPage;
