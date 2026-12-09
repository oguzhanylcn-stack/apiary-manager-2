import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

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
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState("dashboard");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession);
        setLoading(false);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          setMessage("Kayıt oluşturuldu. E-posta adresinize gelen doğrulama bağlantısını kontrol edin.");
        } else {
          setMessage("Hesabınız oluşturuldu.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Bir hata oluştu."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
  }

  if (loading) {
    return <div className="loading-screen">Apiary Manager hazırlanıyor...</div>;
  }

  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-logo">♧</div>
          <div className="auth-brand">APIARY MANAGER</div>
          <div className="auth-version">2.0 · ARICILIK YÖNETİMİ</div>

          <h1>{isSignup ? "Yeni hesap oluştur" : "Hoş geldiniz"}</h1>
          <p className="auth-description">
            Arılığınızı ve kolonilerinizi tek merkezden yönetin.
          </p>

          <form onSubmit={handleAuth}>
            <label>E-posta adresi</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ornek@email.com"
              required
            />

            <label>Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="En az 6 karakter"
              minLength={6}
              required
            />

            <button className="auth-submit" disabled={busy}>
              {busy
                ? "İşleniyor..."
                : isSignup
                  ? "Hesap oluştur"
                  : "Giriş yap"}
            </button>
          </form>

          {message && <div className="auth-message">{message}</div>}

          <div className="auth-switch">
            {isSignup ? "Zaten hesabınız var mı?" : "Henüz hesabınız yok mu?"}
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setMessage("");
              }}
            >
              {isSignup ? "Giriş yap" : "Kayıt ol"}
            </button>
          </div>
        </div>
      </div>
    );
  }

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
            <span className="user-avatar">
              {session.user.email?.charAt(0).toUpperCase() || "A"}
            </span>
            <span>{session.user.email}</span>
            <button className="logout-button" onClick={handleLogout}>
              Çıkış
            </button>
          </div>
        </header>

        {active === "dashboard" ? (
          <section className="content">
            <div className="welcome">
              <div>
                <span className="welcome-tag">2027 SEZONUNA HAZIRLIK</span>
                <h2>Arılığınıza hoş geldiniz.</h2>
                <p>
                  Kolonilerinizi, kontrollerinizi ve üretiminizi tek merkezden yönetin.
                </p>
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
                  <button
                    className="quick-link"
                    key={page}
                    onClick={() => setActive(page)}
                  >
                    <span>{icon}</span>
                    {label}
                    <b>→</b>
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
              <p>
                Bu modülün ayrıntılı özelliklerini geliştirme aşamasında ekleyeceğiz.
              </p>
              <button
                className="back-button"
                onClick={() => setActive("dashboard")}
              >
                Genel bakışa dön
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
