
import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";
import { useAdminProfile } from "../../context/AdminProfileContext";

import {
  getRestaurants,
  updateRestaurant,
} from "../../services/restaurantService";

import {
  getAdminSettingsProfile,
  updateAdminProfile,
  updateAdminPassword,
} from "../../services/adminService";

import "./SettingsPage.css";

function SettingsPage() {
  const { profile, updateProfile } = useAdminProfile();

  // =========================================================
  // PROFILE ADMIN
  // =========================================================

  const [adminName, setAdminName] = useState(
    profile?.name || "Administrator"
  );

  const [profilePhoto, setProfilePhoto] = useState(
    profile?.photo || null
  );

  const [currentEmail, setCurrentEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [profileConfirmPassword, setProfileConfirmPassword] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  // =========================================================
  // PASSWORD ADMIN
  // =========================================================

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  // =========================================================
  // DATA RESTAURANT
  // =========================================================

  const [restaurant, setRestaurant] = useState(null);
  const [restaurantLoading, setRestaurantLoading] = useState(true);
  const [restaurantSaving, setRestaurantSaving] = useState(false);
  const [restaurantError, setRestaurantError] = useState("");

  // =========================================================
  // LOKASI RESTAURANT
  // =========================================================

  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [locationRadius, setLocationRadius] = useState("100");

  // =========================================================
  // AMBIL DATA PROFILE ADMIN
  // =========================================================

  useEffect(() => {
    const loadAdminProfile = async () => {
      try {
        const response = await getAdminSettingsProfile();
        const adminData = response?.data;

        if (adminData) {
          setAdminName(adminData.name || "Administrator");
          setCurrentEmail(adminData.email || "");

          const adminEmail = adminData.email?.trim().toLowerCase();

          if (adminEmail) {
            const photoStorageKey = `adminProfilePhoto_${adminEmail}`;
            const savedProfilePhoto = localStorage.getItem(photoStorageKey);

            if (savedProfilePhoto) {
              setProfilePhoto(savedProfilePhoto);
            }
          }
        }
      } catch (error) {
        console.error("Gagal mengambil profile admin:", error);
        console.error("Detail error backend:", error?.response?.data);
      }
    };

    loadAdminProfile();
  }, []);

  // =========================================================
  // AMBIL DATA RESTAURANT
  // =========================================================

  useEffect(() => {
    const loadRestaurant = async () => {
      try {
        setRestaurantLoading(true);
        setRestaurantError("");

        const savedUser = localStorage.getItem("adminUser");
        const savedRestaurant = localStorage.getItem("adminRestaurant");

        let adminUser = null;
        let savedRestaurantData = null;

        if (savedUser) {
          try {
            adminUser = JSON.parse(savedUser);
          } catch (error) {
            console.error("Gagal membaca adminUser:", error);
          }
        }

        if (savedRestaurant) {
          try {
            savedRestaurantData = JSON.parse(savedRestaurant);
          } catch (error) {
            console.error("Gagal membaca adminRestaurant:", error);
          }
        }

        const activeRestaurantId =
          adminUser?.restaurant_id || savedRestaurantData?.id;

        if (!activeRestaurantId) {
          setRestaurantError(
            "Restaurant untuk akun admin ini tidak ditemukan."
          );
          return;
        }

        const response = await getRestaurants();

        const restaurantList = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
          ? response.data
          : response?.data
          ? [response.data]
          : [];

        const foundRestaurant = restaurantList.find(
          (item) =>
            Number(item.id) === Number(activeRestaurantId)
        );

        if (!foundRestaurant) {
          setRestaurantError(
            `Data restaurant dengan ID ${activeRestaurantId} tidak ditemukan.`
          );
          return;
        }

        setRestaurant(foundRestaurant);

        localStorage.setItem(
          "adminRestaurant",
          JSON.stringify(foundRestaurant)
        );

        setLatitude(foundRestaurant.latitude ?? "");
        setLongitude(foundRestaurant.longitude ?? "");
        setLocationRadius(foundRestaurant.location_radius ?? 100);
      } catch (error) {
        console.error("Gagal mengambil data restaurant:", error);

        setRestaurantError(
          error?.response?.data?.message ||
            "Gagal mengambil data restaurant."
        );
      } finally {
        setRestaurantLoading(false);
      }
    };

    loadRestaurant();
  }, []);

  // =========================================================
  // FOTO PROFILE
  // =========================================================

  const handlePhotoChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran foto maksimal 2 MB.");
      event.target.value = "";
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      alert("Foto harus berformat JPG, JPEG, atau PNG.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      const photoData = reader.result;

      setProfilePhoto(photoData);

      const savedUser = localStorage.getItem("adminUser");

      if (savedUser) {
        try {
          const adminUser = JSON.parse(savedUser);
          const adminEmail = adminUser?.email?.trim().toLowerCase();

          if (adminEmail) {
            const photoStorageKey = `adminProfilePhoto_${adminEmail}`;

            localStorage.setItem(photoStorageKey, photoData);
          }
        } catch (error) {
          console.error("Gagal menyimpan foto profil:", error);
        }
      }
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  // =========================================================
  // SIMPAN PROFILE ADMIN
  // =========================================================

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    try {
      setProfileSaving(true);

      if (!adminName.trim()) {
        alert("Nama admin wajib diisi.");
        return;
      }

      const emailToSave = newEmail.trim() || currentEmail;

      if (!emailToSave) {
        alert("Email wajib diisi.");
        return;
      }

      const response = await updateAdminProfile({
        name: adminName.trim(),
        email: emailToSave,
      });

      console.log("Response update profile:", response);

      if (profilePhoto) {
        const adminEmail = emailToSave.trim().toLowerCase();

        if (adminEmail) {
          const photoStorageKey = `adminProfilePhoto_${adminEmail}`;
          localStorage.setItem(photoStorageKey, profilePhoto);
        }
      }

      updateProfile({
        ...profile,
        name: adminName.trim(),
        email: emailToSave,
        photo: profilePhoto,
      });

      setCurrentEmail(emailToSave);
      setNewEmail("");
      setProfileConfirmPassword("");

      alert("Nama dan email berhasil diperbarui.");
    } catch (error) {
      console.error("Gagal menyimpan profile admin:", error);
      console.error("Detail error backend:", error?.response?.data);

      const backendMessage = error?.response?.data?.message;
      const backendErrors = error?.response?.data?.errors;

      if (backendErrors) {
        const messages = Object.values(backendErrors).flat().join(" ");
        alert(messages || "Data profile tidak valid.");
      } else {
        alert(backendMessage || "Gagal menyimpan profile admin.");
      }
    } finally {
      setProfileSaving(false);
    }
  };

  // =========================================================
  // SIMPAN PASSWORD ADMIN
  // =========================================================

  const handleSavePassword = async (event) => {
    event.preventDefault();

    if (!currentPassword) {
      alert("Password saat ini wajib diisi.");
      return;
    }

    if (!newPassword) {
      alert("Password baru wajib diisi.");
      return;
    }

    if (newPassword.length < 8) {
      alert("Password baru minimal 8 karakter.");
      return;
    }

    if (!confirmNewPassword) {
      alert("Konfirmasi password baru wajib diisi.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      alert("Konfirmasi password baru tidak sama.");
      return;
    }

    try {
      setPasswordSaving(true);

      const response = await updateAdminPassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmNewPassword,
      });

      console.log("Response update password:", response);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");

      alert("Password berhasil diubah.");
    } catch (error) {
      console.error("Gagal mengubah password:", error);
      console.error("Detail error backend:", error?.response?.data);

      const backendMessage = error?.response?.data?.message;
      const backendErrors = error?.response?.data?.errors;

      if (backendErrors) {
        const messages = Object.values(backendErrors).flat().join(" ");
        alert(messages || "Password tidak dapat diubah.");
      } else {
        alert(backendMessage || "Gagal mengubah password.");
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  // =========================================================
  // BATAL PERUBAHAN PROFILE
  // =========================================================

  const handleCancelProfile = () => {
    setAdminName(profile?.name || "Administrator");
    setCurrentEmail(profile?.email || currentEmail);
    setNewEmail("");
    setProfilePhoto(profile?.photo || null);
    setProfileConfirmPassword("");
  };

  // =========================================================
  // SIMPAN LOKASI RESTAURANT
  // =========================================================

  const handleSaveLocation = async (event) => {
    event.preventDefault();

    if (latitude === "" || longitude === "") {
      setRestaurantError("Latitude dan longitude wajib diisi.");
      return;
    }

    const latitudeNumber = Number(latitude);
    const longitudeNumber = Number(longitude);
    const radiusNumber = Number(locationRadius);

    if (
      Number.isNaN(latitudeNumber) ||
      latitudeNumber < -90 ||
      latitudeNumber > 90
    ) {
      setRestaurantError(
        "Latitude harus berupa angka antara -90 sampai 90."
      );
      return;
    }

    if (
      Number.isNaN(longitudeNumber) ||
      longitudeNumber < -180 ||
      longitudeNumber > 180
    ) {
      setRestaurantError(
        "Longitude harus berupa angka antara -180 sampai 180."
      );
      return;
    }

    if (Number.isNaN(radiusNumber) || radiusNumber <= 0) {
      setRestaurantError("Radius harus lebih besar dari 0 meter.");
      return;
    }

    if (!restaurant?.id) {
      setRestaurantError("Data restaurant belum tersedia.");
      return;
    }

    try {
      setRestaurantSaving(true);
      setRestaurantError("");

      const restaurantData = {
        latitude: latitudeNumber,
        longitude: longitudeNumber,
        location_radius: radiusNumber,
      };

      const response = await updateRestaurant(
        restaurant.id,
        restaurantData
      );

      console.log("Response update restaurant:", response);

      const updatedRestaurant = {
        ...restaurant,
        ...restaurantData,
      };

      setRestaurant(updatedRestaurant);

      localStorage.setItem(
        "adminRestaurant",
        JSON.stringify(updatedRestaurant)
      );

      alert("Lokasi restaurant berhasil disimpan.");
    } catch (error) {
      console.error("Gagal menyimpan lokasi restaurant:", error);
      console.error("Detail error backend:", error?.response?.data);

      const backendMessage = error?.response?.data?.message;
      const backendErrors = error?.response?.data?.errors;

      if (backendErrors) {
        const messages = Object.values(backendErrors).flat().join(" ");

        setRestaurantError(
          messages || "Data lokasi tidak valid."
        );
      } else {
        setRestaurantError(
          backendMessage || "Gagal menyimpan lokasi restaurant."
        );
      }
    } finally {
      setRestaurantSaving(false);
    }
  };

  // =========================================================
  // TAMPILAN
  // =========================================================

  return (
    <div className="settings-layout">
      <AdminSidebar />

      <main className="settings-content">
        <div className="settings-container">

          {/* HEADER */}
          <header className="settings-header">
            <div>
              <div className="settings-breadcrumb">
                PREFERENSI <span>•</span> PENGATURAN
              </div>

              <h1>Pengaturan</h1>

              <p>
                Kelola informasi akun administrator dan pengaturan restoran.
              </p>
            </div>

            <div className="settings-header-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 8.5A3.5 3.5 0 1 0 12 15.5A3.5 3.5 0 0 0 12 8.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M19.4 13.5A7.8 7.8 0 0 0 19.4 10.5L21 9.3L19.3 6.4L17.4 7.1A7.8 7.8 0 0 0 14.8 5.6L14.5 3.5H9.5L9.2 5.6A7.8 7.8 0 0 0 6.6 7.1L4.7 6.4L3 9.3L4.6 10.5A7.8 7.8 0 0 0 4.6 13.5L3 14.7L4.7 17.6L6.6 16.9A7.8 7.8 0 0 0 9.2 18.4L9.5 20.5H14.5L14.8 18.4A7.8 7.8 0 0 0 17.4 16.9L19.3 17.6L21 14.7L19.4 13.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </header>

          {/* PROFILE ADMIN */}
          <form onSubmit={handleSaveProfile}>
            <section className="settings-card">
              <div className="settings-card-heading">
                <div className="settings-heading-icon">01</div>

                <div>
                  <h2>Profil Administrator</h2>
                  <p>Atur foto dan informasi akun yang digunakan untuk masuk.</p>
                </div>
              </div>

              <div className="settings-photo-panel">
                <div className="settings-avatar">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Foto profil administrator" />
                  ) : (
                    <span>
                      {(adminName || "Admin").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="settings-photo-details">
                  <strong>Foto Profil</strong>
                  <p>
                    Gunakan foto JPG, JPEG, atau PNG dengan ukuran maksimal 2 MB.
                  </p>

                  <label className="settings-upload-button">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 16V4M7 9L12 4L17 9M5 14V19H19V14"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Ganti Foto
                    <input
                      type="file"
                      accept="image/png, image/jpeg"
                      onChange={handlePhotoChange}
                      hidden
                    />
                  </label>
                </div>
              </div>

              <div className="settings-divider" />

              <div className="settings-section-heading">
                <h3>Informasi Akun</h3>
                <p>Informasi identitas administrator.</p>
              </div>

              <div className="settings-grid">
                <div className="settings-field">
                  <label htmlFor="admin-name">Nama Admin</label>
                  <input
                    id="admin-name"
                    type="text"
                    value={adminName}
                    onChange={(event) => setAdminName(event.target.value)}
                    placeholder="Masukkan nama admin"
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="current-email">Email Saat Ini</label>
                  <input
                    id="current-email"
                    type="email"
                    value={currentEmail}
                    disabled
                  />
                  <small>Email yang sedang terdaftar pada akun.</small>
                </div>

                <div className="settings-field">
                  <label htmlFor="new-email">Email Baru</label>
                  <input
                    id="new-email"
                    type="email"
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                    placeholder="Masukkan email baru"
                  />
                  <small>Kosongkan jika tidak ingin mengganti email.</small>
                </div>

                <div className="settings-field">
                  <label htmlFor="profile-confirm-password">
                    Konfirmasi Password
                  </label>
                  <input
                    id="profile-confirm-password"
                    type="password"
                    value={profileConfirmPassword}
                    onChange={(event) =>
                      setProfileConfirmPassword(event.target.value)
                    }
                    placeholder="Masukkan password untuk konfirmasi"
                  />
                </div>
              </div>

              <div className="settings-actions">
                <button
                  type="button"
                  className="settings-button settings-button-secondary"
                  onClick={handleCancelProfile}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="settings-button settings-button-primary"
                  disabled={profileSaving}
                >
                  {profileSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </section>
          </form>

          {/* UBAH PASSWORD */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-heading-icon">02</div>

              <div>
                <h2>Keamanan Akun</h2>
                <p>Perbarui password untuk menjaga keamanan akun administrator.</p>
              </div>
            </div>

            <form onSubmit={handleSavePassword}>
              <div className="settings-section-heading">
                <h3>Ubah Password</h3>
                <p>Gunakan password baru minimal 8 karakter.</p>
              </div>

              <div className="settings-grid">
                <div className="settings-field">
                  <label htmlFor="current-password">Password Saat Ini</label>
                  <input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(event) =>
                      setCurrentPassword(event.target.value)
                    }
                    placeholder="Masukkan password saat ini"
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="new-password">Password Baru</label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Masukkan password baru"
                  />
                  <small>Minimal 8 karakter.</small>
                </div>

                <div className="settings-field">
                  <label htmlFor="confirm-new-password">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(event) =>
                      setConfirmNewPassword(event.target.value)
                    }
                    placeholder="Ulangi password baru"
                  />
                </div>
              </div>

              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-button settings-button-primary"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Mengubah Password..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </section>

          {/* LOKASI RESTORAN */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-heading-icon">03</div>

              <div>
                <h2>Lokasi Restoran</h2>
                <p>
                  Atur koordinat dan radius lokasi untuk validasi jarak pelanggan.
                </p>
              </div>
            </div>

            {restaurantLoading ? (
              <div className="settings-loading">
                <span className="settings-spinner" />
                <p>Memuat data restoran...</p>
              </div>
            ) : restaurantError ? (
              <div className="settings-alert">
                <strong>Data lokasi belum tersedia</strong>
                <p>{restaurantError}</p>
              </div>
            ) : restaurant ? (
              <form onSubmit={handleSaveLocation}>
                <div className="restaurant-info-panel">
                  <div className="restaurant-info-icon">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M3 10L12 3L21 10V20H3V10Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 20V13H15V20"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  <div className="restaurant-info-details">
                    <span>RESTORAN AKTIF</span>
                    <strong>{restaurant.name}</strong>
                    <small>ID Restoran: {restaurant.id}</small>
                  </div>
                </div>

                <div className="settings-section-heading">
                  <h3>Koordinat Lokasi</h3>
                  <p>Masukkan koordinat lokasi restoran dengan benar.</p>
                </div>

                <div className="settings-grid">
                  <div className="settings-field">
                    <label htmlFor="restaurant-latitude">Latitude</label>
                    <input
                      id="restaurant-latitude"
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(event) => setLatitude(event.target.value)}
                      placeholder="Contoh: -7.98"
                    />
                    <small>Rentang nilai: -90 sampai 90.</small>
                  </div>

                  <div className="settings-field">
                    <label htmlFor="restaurant-longitude">Longitude</label>
                    <input
                      id="restaurant-longitude"
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(event) => setLongitude(event.target.value)}
                      placeholder="Contoh: 112.63"
                    />
                    <small>Rentang nilai: -180 sampai 180.</small>
                  </div>

                  <div className="settings-field">
                    <label htmlFor="restaurant-radius">Radius Lokasi</label>

                    <div className="settings-input-unit">
                      <input
                        id="restaurant-radius"
                        type="number"
                        min="1"
                        value={locationRadius}
                        onChange={(event) =>
                          setLocationRadius(event.target.value)
                        }
                        placeholder="100"
                      />
                      <span>meter</span>
                    </div>

                    <small>Jarak maksimal pelanggan dari restoran.</small>
                  </div>
                </div>

                <div className="settings-location-note">
                  <div className="settings-note-icon">i</div>
                  <div>
                    <strong>Informasi validasi lokasi</strong>
                    <p>
                      Sistem menggunakan lokasi pelanggan untuk membandingkan
                      jarak dengan koordinat restoran. Radius menentukan jarak
                      maksimal yang digunakan dalam validasi pemesanan.
                    </p>
                  </div>
                </div>

                <div className="settings-actions">
                  <button
                    type="submit"
                    className="settings-button settings-button-primary"
                    disabled={restaurantSaving}
                  >
                    {restaurantSaving
                      ? "Menyimpan..."
                      : "Simpan Lokasi Restoran"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="settings-empty">
                Data restoran tidak tersedia.
              </div>
            )}
          </section>

          {/* FOOTER */}
          <footer className="settings-footer">
            <span>RESTAURANT MANAGEMENT SYSTEM</span>
            <span>Pengaturan akun dan restoran</span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default SettingsPage;
