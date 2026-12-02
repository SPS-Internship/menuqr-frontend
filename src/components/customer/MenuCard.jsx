
import { Link } from "react-router-dom";

function MenuCard({ menu, restaurantSlug }) {
  const price = Number(menu.price || 0).toLocaleString("id-ID");

  return (
    <Link
      to={`/menu/${restaurantSlug}/${menu.id}`}
      className="menu-card-link"
    >
      <article className="menu-card">
        <div className="menu-card-image">
          {menu.image_url ? (
            <img
              src={menu.image_url}
              alt={menu.name}
              loading="lazy"
            />
          ) : (
            <div className="menu-card-no-image">
              <span>🍜</span>
              <small>Foto Menu</small>
            </div>
          )}
        </div>

        <div className="menu-card-body">
          <h3 className="menu-card-title">
            {menu.name}
          </h3>

          <p className="menu-card-description">
            {menu.description || "Menu lezat pilihan kami."}
          </p>

          <div className="menu-card-bottom">
            <span className="menu-card-price">
              Rp {price}
            </span>

            <span className="menu-card-button" aria-hidden="true">
              <span className="menu-card-plus">+</span>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default MenuCard;
