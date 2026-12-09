import { useState } from "react";

const menu = [
  { id: "dashboard", label: "Genel Bakış", icon: "⌂" },
  { id: "apiaries", label: "Arılıklar", icon: "♧" },
  { id: "hives", label: "Kovanlar", icon: "▦" },
  { id: "colonies", label: "Koloniler", icon: "♛" },
  { id: "queens", label: "Ana Arılar", icon: "♕" },
  { id: "inspections", label: "Kontroller", icon: "☷" },
  { id: "health", label: "Sağlık & Varroa", icon: "♡" },
  { id: "feeding", label: "Besleme", icon: "♨" },
  { id: "harvest", label: "Bal Hasadı", icon: "✿" },
  { id: "inventory", label: "Stok Yönetimi", icon: "▤" },
  { id: "finance", label: "Gelir & Gider", icon: "₺" },
  { id: "reports", label: "Raporlar", icon: "▥" },
];

export default function App() {
  const [active, setActive] = useState("dashboard");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">♧</div>
          <div>
            <strong>APIARY MANAGER</strong>
            <span>2.0 · ARICILIK YÖNETİMİ</span>
          </div>
        </div>

        <div className="menu-caption">ÇALIŞMA ALANI</div>
        <nav>
          {menu.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? "active" : ""}`}
              onClick={() => setActive(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span className="status-dot" />
          Sistem hazır
          <small>Apiary Manager 2.0</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">ARILIK YÖNETİM PANELİ</span>
            <h1>{menu.find((item) => item.id === active)?.label}</h1>
          </div>
          <div className="user-chip">
            <span className="user-avatar">A</span>
            <span>Arıcı hesabı</span>
          </div>
        </header>

        {active === "dashboard" ? (
          <section className="content">
            <div className="welcome">
              <div>
                <span className="welcome-tag">2027 SEZONUNA HAZIRLIK</span>
                <h2>Arılığınıza hoş geldiniz.</h2>
                <p>Kolonilerinizi, kontrollerinizi ve üretiminizi tek merkezden yönetin.</p>
              </div>
              <div className="welcome-bee">🐝</div>
            </div>

            <div className="section-heading">
              <div>
                <h2>Genel durum</h2>
                <p>Arılığınızın güncel özeti</p>
              </div>
              <span className="period">İlk kurulum</span>
            </div>

            <div className="stats-grid">
              {[
                ["Toplam Kovan", "0", "Kayıtlı kovan"],
                ["Aktif Koloni", "0", "Yaşayan koloniler"],
                ["Ana Arı", "0", "Kayıtlı ana arı"],
                ["Son Kontrol", "—", "Henüz kontrol yok"],
              ].map(([label, value, note]) => (
                <div className="stat-card" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </div>
              ))}
            </div>

            <div className="dashboard-grid">
              <div className="panel">
                <div className="panel-heading">
                  <h3>Son işlemler</h3>
                  <span>İşlem geçmişi</span>
                </div>
                <div className="empty-state">
                  <span>☷</span>
                  <strong>Henüz işlem bulunmuyor</strong>
                  <p>Kontrol ve arılık kayıtlarınız burada listelenecek.</p>
                </div>
              </div>

              <div className="panel quick-panel">
                <div className="panel-heading">
                  <h3>Hızlı erişim</h3>
                </div>
                {[
                  ["＋", "Yeni kovan ekle", "hives"],
                  ["☷", "Kontrol kaydı oluştur", "inspections"],
                  ["♧", "Arılık bilgileri", "apiaries"],
                  ["₺", "Gelir / gider ekle", "finance"],
                ].map(([icon, label, page]) => (
                  <button className="quick-link" key={page} onClick={() => setActive(page)}>
                    <span>{icon}</span>{label}<b>→</b>
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section className="content">
            <div className="panel module-placeholder">
              <span className="placeholder-icon">🐝</span>
              <h2>{menu.find((item) => item.id === active)?.label}</h2>
              <p>Bu modülün ayrıntılı özelliklerini bir sonraki geliştirme aşamasında ekleyeceğiz.</p>
              <button className="back-button" onClick={() => setActive("dashboard")}>
                Genel bakışa dön
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
