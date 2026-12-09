import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Apiary = {
  id: string;
  name: string;
  location: string | null;
  altitude_m: number | null;
  flora: string | null;
  notes: string | null;
};

type Hive = {
  id: string;
  apiary_id: string;
  hive_number: string;
  hive_type: string | null;
  brand: string | null;
  status: string;
  installed_at: string | null;
  notes: string | null;
};

type ApiaryForm = {
  name: string;
  location: string;
  altitude_m: string;
  flora: string;
  notes: string;
};

type HiveForm = {
  apiary_id: string;
  hive_number: string;
  hive_type: string;
  brand: string;
  status: string;
  installed_at: string;
  notes: string;
};

const emptyApiaryForm: ApiaryForm = {
  name: "",
  location: "",
  altitude_m: "",
  flora: "",
  notes: "",
};

const emptyHiveForm: HiveForm = {
  apiary_id: "",
  hive_number: "",
  hive_type: "Langstroth",
  brand: "",
  status: "Aktif",
  installed_at: "",
  notes: "",
};

const statuses = ["Aktif", "Boş", "Bakımda", "Kullanım dışı"];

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

  const [apiaries, setApiaries] = useState<Apiary[]>([]);
  const [hives, setHives] = useState<Hive[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState("");

  const [apiaryForm, setApiaryForm] = useState<ApiaryForm>(emptyApiaryForm);
  const [apiaryEditingId, setApiaryEditingId] = useState<string | null>(null);
  const [showApiaryForm, setShowApiaryForm] = useState(false);
  const [savingApiary, setSavingApiary] = useState(false);

  const [hiveForm, setHiveForm] = useState<HiveForm>(emptyHiveForm);
  const [hiveEditingId, setHiveEditingId] = useState<string | null>(null);
  const [showHiveForm, setShowHiveForm] = useState(false);
  const [savingHive, setSavingHive] = useState(false);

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
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;

        setMessage(
          data.session
            ? "Hesabınız oluşturuldu."
            : "Kayıt oluşturuldu. E-posta doğrulamanızı kontrol edin."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
  }

  async function loadApiaries() {
    const { data, error } = await supabase
      .from("apiaries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    setApiaries((data ?? []) as Apiary[]);
  }

  async function loadHives() {
    const { data, error } = await supabase
      .from("hives")
      .select("*")
      .order("hive_number", { ascending: true });

    if (error) throw error;
    setHives((data ?? []) as Hive[]);
  }

  async function refreshData() {
    setDataLoading(true);
    setError("");

    try {
      await loadApiaries();
      await loadHives();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Veriler yüklenemedi.");
    } finally {
      setDataLoading(false);
    }
  }

  useEffect(() => {
    if (session) refreshData();
  }, [session?.user.id]);

  function openNewApiary() {
    setApiaryForm(emptyApiaryForm);
    setApiaryEditingId(null);
    setShowApiaryForm(true);
    setError("");
  }

  function openEditApiary(apiary: Apiary) {
    setApiaryForm({
      name: apiary.name,
      location: apiary.location ?? "",
      altitude_m: apiary.altitude_m?.toString() ?? "",
      flora: apiary.flora ?? "",
      notes: apiary.notes ?? "",
    });
    setApiaryEditingId(apiary.id);
    setShowApiaryForm(true);
    setError("");
  }

  async function saveApiary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    setSavingApiary(true);
    setError("");

    const record = {
      name: apiaryForm.name.trim(),
      location: apiaryForm.location.trim() || null,
      altitude_m: apiaryForm.altitude_m.trim()
        ? Number(apiaryForm.altitude_m)
        : null,
      flora: apiaryForm.flora.trim() || null,
      notes: apiaryForm.notes.trim() || null,
    };

    if (
      record.altitude_m !== null &&
      (!Number.isFinite(record.altitude_m) || record.altitude_m < 0)
    ) {
      setError("Geçerli bir rakım girin.");
      setSavingApiary(false);
      return;
    }

    const result = apiaryEditingId
      ? await supabase.from("apiaries").update(record).eq("id", apiaryEditingId)
      : await supabase.from("apiaries").insert({
          ...record,
          user_id: session.user.id,
        });

    if (result.error) {
      setError("Arılık kaydedilemedi: " + result.error.message);
    } else {
      setShowApiaryForm(false);
      setApiaryForm(emptyApiaryForm);
      setApiaryEditingId(null);
      await refreshData();
    }

    setSavingApiary(false);
  }

  async function deleteApiary(apiary: Apiary) {
    if (
      !window.confirm(
        `"${apiary.name}" arılığını silmek istediğinize emin misiniz?`
      )
    ) return;

    const { error } = await supabase
      .from("apiaries")
      .delete()
      .eq("id", apiary.id);

    if (error) {
      setError("Arılık silinemedi: " + error.message);
    } else {
      await refreshData();
    }
  }

  function openNewHive() {
    setHiveForm({
      ...emptyHiveForm,
      apiary_id: apiaries[0]?.id ?? "",
    });
    setHiveEditingId(null);
    setShowHiveForm(true);
    setError("");
  }

  function openEditHive(hive: Hive) {
    setHiveForm({
      apiary_id: hive.apiary_id,
      hive_number: hive.hive_number,
      hive_type: hive.hive_type ?? "Langstroth",
      brand: hive.brand ?? "",
      status: hive.status,
      installed_at: hive.installed_at ?? "",
      notes: hive.notes ?? "",
    });
    setHiveEditingId(hive.id);
    setShowHiveForm(true);
    setError("");
  }

  async function saveHive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    setSavingHive(true);
    setError("");

    const number = hiveForm.hive_number.trim();

    if (!number) {
      setError("Kovan numarası girin.");
      setSavingHive(false);
      return;
    }

    const duplicate = hives.some(
      (hive) =>
        hive.id !== hiveEditingId &&
        hive.apiary_id === hiveForm.apiary_id &&
        hive.hive_number.toLowerCase() === number.toLowerCase()
    );

    if (duplicate) {
      setError("Bu arılıkta bu kovan numarası zaten kullanılıyor.");
      setSavingHive(false);
      return;
    }

    const record = {
      apiary_id: hiveForm.apiary_id,
      hive_number: number,
      hive_type: hiveForm.hive_type || null,
      brand: hiveForm.brand.trim() || null,
      status: hiveForm.status,
      installed_at: hiveForm.installed_at || null,
      notes: hiveForm.notes.trim() || null,
    };

    const result = hiveEditingId
      ? await supabase.from("hives").update(record).eq("id", hiveEditingId)
      : await supabase.from("hives").insert({
          ...record,
          user_id: session.user.id,
        });

    if (result.error) {
      setError("Kovan kaydedilemedi: " + result.error.message);
    } else {
      setShowHiveForm(false);
      setHiveForm(emptyHiveForm);
      setHiveEditingId(null);
      await refreshData();
    }

    setSavingHive(false);
  }

  async function deleteHive(hive: Hive) {
    if (
      !window.confirm(
        `${hive.hive_number} numaralı kovanı silmek istediğinize emin misiniz?`
      )
    ) return;

    const { error } = await supabase.from("hives").delete().eq("id", hive.id);

    if (error) {
      setError("Kovan silinemedi: " + error.message);
    } else {
      await refreshData();
    }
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
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@email.com"
              required
            />
            <label>Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 6 karakter"
              minLength={6}
              required
            />
            <button className="auth-submit" disabled={busy}>
              {busy ? "İşleniyor..." : isSignup ? "Hesap oluştur" : "Giriş yap"}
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

        {error && <div className="apiary-alert">{error}</div>}

        {active === "dashboard" && (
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
                ["Toplam Arılık", String(apiaries.length), "Kayıtlı arılık"],
                ["Toplam Kovan", String(hives.length), "Kayıtlı kovan"],
                ["Aktif Koloni", "0", "Yaşayan koloniler"],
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
                    onClick={() => {
                      setActive(page);
                      if (page === "hives") openNewHive();
                    }}
                  >
                    <span>{icon}</span>
                    {label}
                    <b>→</b>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {active === "apiaries" && (
          <section className="content">
            <div className="section-heading">
              <div>
                <h2>Arılık yönetimi</h2>
                <p>Arılıklarınızı kaydedin ve bilgilerini yönetin.</p>
              </div>
              <button className="apiary-primary-button" onClick={openNewApiary}>
                + Yeni arılık ekle
              </button>
            </div>

            {showApiaryForm && (
              <div className="panel apiary-form-panel">
                <div className="panel-heading">
                  <h3>{apiaryEditingId ? "Arılığı düzenle" : "Yeni arılık kaydı"}</h3>
                </div>
                <form onSubmit={saveApiary} className="apiary-form">
                  <label>
                    Arılık adı *
                    <input
                      value={apiaryForm.name}
                      onChange={(e) =>
                        setApiaryForm({ ...apiaryForm, name: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    Konum
                    <input
                      value={apiaryForm.location}
                      onChange={(e) =>
                        setApiaryForm({ ...apiaryForm, location: e.target.value })
                      }
                      placeholder="İl, ilçe, köy veya mevki"
                    />
                  </label>
                  <label>
                    Rakım (metre)
                    <input
                      type="number"
                      min="0"
                      value={apiaryForm.altitude_m}
                      onChange={(e) =>
                        setApiaryForm({ ...apiaryForm, altitude_m: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Flora
                    <textarea
                      value={apiaryForm.flora}
                      onChange={(e) =>
                        setApiaryForm({ ...apiaryForm, flora: e.target.value })
                      }
                      rows={3}
                    />
                  </label>
                  <label>
                    Notlar
                    <textarea
                      value={apiaryForm.notes}
                      onChange={(e) =>
                        setApiaryForm({ ...apiaryForm, notes: e.target.value })
                      }
                      rows={3}
                    />
                  </label>
                  <div className="apiary-form-actions">
                    <button className="apiary-primary-button" disabled={savingApiary}>
                      {savingApiary ? "Kaydediliyor..." : "Kaydet"}
                    </button>
                    <button
                      type="button"
                      className="apiary-secondary-button"
                      onClick={() => setShowApiaryForm(false)}
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              </div>
            )}

            {dataLoading ? (
              <div className="panel apiary-empty">Yükleniyor...</div>
            ) : apiaries.length === 0 ? (
              <div className="panel apiary-empty">
                <div className="placeholder-icon">♧</div>
                <h2>Henüz arılık eklenmemiş</h2>
                <p>İlk arılığınızı ekleyerek başlayabilirsiniz.</p>
                <button className="apiary-primary-button" onClick={openNewApiary}>
                  + İlk arılığını ekle
                </button>
              </div>
            ) : (
              <div className="apiary-grid">
                {apiaries.map((apiary) => (
                  <article className="panel apiary-card" key={apiary.id}>
                    <div className="apiary-card-top">
                      <span className="apiary-card-icon">♧</span>
                      <div>
                        <h3>{apiary.name}</h3>
                        <p>{apiary.location || "Konum belirtilmedi"}</p>
                      </div>
                    </div>
                    <div className="apiary-details">
                      <div>
                        <span>Rakım</span>
                        <strong>{apiary.altitude_m ?? "Belirtilmedi"}{apiary.altitude_m !== null ? " m" : ""}</strong>
                      </div>
                      <div>
                        <span>Flora</span>
                        <strong>{apiary.flora || "Belirtilmedi"}</strong>
                      </div>
                    </div>
                    {apiary.notes && <p className="apiary-notes">{apiary.notes}</p>}
                    <div className="apiary-card-actions">
                      <button
                        className="apiary-secondary-button"
                        onClick={() => openEditApiary(apiary)}
                      >
                        Düzenle
                      </button>
                      <button
                        className="apiary-delete-button"
                        onClick={() => deleteApiary(apiary)}
                      >
                        Sil
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {active === "hives" && (
          <section className="content">
            <div className="section-heading">
              <div>
                <h2>Kovan envanteri</h2>
                <p>Kovanlarınızı arılık bazında takip edin.</p>
              </div>
              <button
                className="apiary-primary-button"
                onClick={openNewHive}
                disabled={apiaries.length === 0}
              >
                + Yeni kovan ekle
              </button>
            </div>

            {showHiveForm && (
              <div className="panel apiary-form-panel">
                <div className="panel-heading">
                  <h3>{hiveEditingId ? "Kovanı düzenle" : "Yeni kovan kaydı"}</h3>
                </div>

                <form onSubmit={saveHive} className="apiary-form">
                  <label>
                    Arılık *
                    <select
                      value={hiveForm.apiary_id}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, apiary_id: e.target.value })
                      }
                      required
                    >
                      <option value="">Arılık seçin</option>
                      {apiaries.map((apiary) => (
                        <option key={apiary.id} value={apiary.id}>
                          {apiary.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Kovan numarası *
                    <input
                      value={hiveForm.hive_number}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, hive_number: e.target.value })
                      }
                      placeholder="Örn. 001"
                      required
                    />
                  </label>

                  <label>
                    Kovan tipi
                    <select
                      value={hiveForm.hive_type}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, hive_type: e.target.value })
                      }
                    >
                      <option>Langstroth</option>
                      <option>Dadant</option>
                      <option>Yerli standart</option>
                      <option>Diğer</option>
                    </select>
                  </label>

                  <label>
                    Marka
                    <input
                      value={hiveForm.brand}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, brand: e.target.value })
                      }
                      placeholder="Örn. Apimaye"
                    />
                  </label>

                  <label>
                    Durum
                    <select
                      value={hiveForm.status}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, status: e.target.value })
                      }
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Kurulum tarihi
                    <input
                      type="date"
                      value={hiveForm.installed_at}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, installed_at: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Notlar
                    <textarea
                      value={hiveForm.notes}
                      onChange={(e) =>
                        setHiveForm({ ...hiveForm, notes: e.target.value })
                      }
                      rows={3}
                    />
                  </label>

                  <div className="apiary-form-actions">
                    <button className="apiary-primary-button" disabled={savingHive}>
                      {savingHive ? "Kaydediliyor..." : "Kovanı kaydet"}
                    </button>
                    <button
                      type="button"
                      className="apiary-secondary-button"
                      onClick={() => setShowHiveForm(false)}
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              </div>
            )}

            {apiaries.length === 0 ? (
              <div className="panel apiary-empty">
                <h2>Önce bir arılık eklemelisiniz</h2>
                <p>Kovan kaydı oluşturmak için en az bir arılık gereklidir.</p>
                <button
                  className="apiary-primary-button"
                  onClick={() => setActive("apiaries")}
                >
                  Arılıklara git
                </button>
              </div>
            ) : dataLoading ? (
              <div className="panel apiary-empty">Kovanlar yükleniyor...</div>
            ) : hives.length === 0 ? (
              <div className="panel apiary-empty">
                <div className="placeholder-icon">▦</div>
                <h2>Henüz kovan eklenmemiş</h2>
                <p>İlk kovanınızı kaydederek envanterinizi oluşturmaya başlayın.</p>
                <button className="apiary-primary-button" onClick={openNewHive}>
                  + İlk kovanını ekle
                </button>
              </div>
            ) : (
              <div className="apiary-grid">
                {hives.map((hive) => {
                  const apiary = apiaries.find((item) => item.id === hive.apiary_id);
                  return (
                    <article className="panel apiary-card" key={hive.id}>
                      <div className="apiary-card-top">
                        <span className="apiary-card-icon">▦</span>
                        <div>
                          <h3>Kovan {hive.hive_number}</h3>
                          <p>{apiary?.name ?? "Arılık bulunamadı"}</p>
                        </div>
                      </div>

                      <div className="apiary-details">
                        <div>
                          <span>Tip</span>
                          <strong>{hive.hive_type || "Belirtilmedi"}</strong>
                        </div>
                        <div>
                          <span>Marka</span>
                          <strong>{hive.brand || "Belirtilmedi"}</strong>
                        </div>
                        <div>
                          <span>Durum</span>
                          <strong>{hive.status}</strong>
                        </div>
                        <div>
                          <span>Kurulum</span>
                          <strong>{hive.installed_at || "Belirtilmedi"}</strong>
                        </div>
                      </div>

                      {hive.notes && <p className="apiary-notes">{hive.notes}</p>}

                      <div className="apiary-card-actions">
                        <button
                          className="apiary-secondary-button"
                          onClick={() => openEditHive(hive)}
                        >
                          Düzenle
                        </button>
                        <button
                          className="apiary-delete-button"
                          onClick={() => deleteHive(hive)}
                        >
                          Sil
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {!["dashboard", "apiaries", "hives"].includes(active) && (
          <section className="content">
            <div className="panel module-placeholder">
              <span className="placeholder-icon">🐝</span>
              <h2>{menu.find((item) => item.id === active)?.label}</h2>
              <p>
                Bu modülün ayrıntılı özelliklerini geliştirme aşamasında ekleyeceğiz.
              </p>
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
