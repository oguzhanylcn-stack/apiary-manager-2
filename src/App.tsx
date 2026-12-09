import { useEffect, useState } from "react";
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
};

type Colony = {
  id: string;
  apiary_id: string;
  hive_id: string | null;
  parent_colony_id: string | null;
  colony_code: string;
  status: string;
  strength: number | null;
  bee_frames: number | null;
  brood_frames: number | null;
  started_at: string | null;
  origin: string | null;
  notes: string | null;
};

const menu = [
  { id: "dashboard", label: "Genel Bakış" },
  { id: "apiaries", label: "Arılıklar" },
  { id: "hives", label: "Kovanlar" },
  { id: "colonies", label: "Koloniler" },
  { id: "queens", label: "Ana Arılar" },
  { id: "inspections", label: "Kontroller" },
  { id: "health", label: "Sağlık ve Varroa" },
  { id: "feeding", label: "Besleme" },
  { id: "harvest", label: "Bal Hasadı" },
  { id: "inventory", label: "Envanter" },
  { id: "finance", label: "Finans" },
  { id: "reports", label: "Raporlar" },
];

const emptyApiary = {
  name: "",
  location: "",
  altitude_m: "",
  flora: "",
  notes: "",
};

const emptyHive = {
  apiary_id: "",
  hive_number: "",
  hive_type: "Langstroth",
  brand: "",
  status: "Aktif",
  installed_at: "",
  notes: "",
};

const emptyColony = {
  apiary_id: "",
  hive_id: "",
  parent_colony_id: "",
  colony_code: "",
  status: "active",
  strength: "5",
  bee_frames: "0",
  brood_frames: "0",
  started_at: "",
  origin: "",
  notes: "",
};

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
  const [colonies, setColonies] = useState<Colony[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [apiaryForm, setApiaryForm] = useState(emptyApiary);
  const [hiveForm, setHiveForm] = useState(emptyHive);
  const [colonyForm, setColonyForm] = useState(emptyColony);

  const [editingApiary, setEditingApiary] = useState<string | null>(null);
  const [editingHive, setEditingHive] = useState<string | null>(null);
  const [editingColony, setEditingColony] = useState<string | null>(null);

  const [showApiaryForm, setShowApiaryForm] = useState(false);
  const [showHiveForm, setShowHiveForm] = useState(false);
  const [showColonyForm, setShowColonyForm] = useState(false);

  const [notice, setNotice] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user.id) {
      refreshData();
    } else {
      setApiaries([]);
      setHives([]);
      setColonies([]);
    }
  }, [session?.user.id]);

  async function refreshData() {
    setDataLoading(true);

    const [apiaryResult, hiveResult, colonyResult] = await Promise.all([
      supabase.from("apiaries").select("*").order("created_at"),
      supabase.from("hives").select("*").order("hive_number"),
      supabase.from("colonies").select("*").order("created_at"),
    ]);

    if (apiaryResult.error) setNotice(apiaryResult.error.message);
    else setApiaries((apiaryResult.data || []) as Apiary[]);

    if (hiveResult.error) setNotice(hiveResult.error.message);
    else setHives((hiveResult.data || []) as Hive[]);

    if (colonyResult.error) setNotice(colonyResult.error.message);
    else setColonies((colonyResult.data || []) as Colony[]);

    setDataLoading(false);
  }

  async function handleAuth() {
    setBusy(true);
    setMessage("");

    const result = isSignup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (result.error) setMessage(result.error.message);
    else if (isSignup) setMessage("Kayıt başarılı. E-posta doğrulaması gerekiyorsa gelen kutunuzu kontrol edin.");

    setBusy(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function notify(text: string) {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 4000);
  }

  function openNewApiary() {
    setEditingApiary(null);
    setApiaryForm(emptyApiary);
    setShowApiaryForm(true);
  }

  function openEditApiary(item: Apiary) {
    setEditingApiary(item.id);
    setApiaryForm({
      name: item.name || "",
      location: item.location || "",
      altitude_m: item.altitude_m?.toString() || "",
      flora: item.flora || "",
      notes: item.notes || "",
    });
    setShowApiaryForm(true);
  }

  async function saveApiary() {
    if (!apiaryForm.name.trim()) {
      notify("Arılık adı zorunludur.");
      return;
    }

    const payload = {
      name: apiaryForm.name.trim(),
      location: apiaryForm.location,
      altitude_m: apiaryForm.altitude_m ? Number(apiaryForm.altitude_m) : null,
      flora: apiaryForm.flora,
      notes: apiaryForm.notes,
      user_id: session?.user.id,
    };

    const result = editingApiary
      ? await supabase.from("apiaries").update(payload).eq("id", editingApiary)
      : await supabase.from("apiaries").insert(payload);

    if (result.error) {
      notify(result.error.message);
      return;
    }

    setShowApiaryForm(false);
    setApiaryForm(emptyApiary);
    setEditingApiary(null);
    await refreshData();
    notify("Arılık kaydedildi.");
  }

  async function deleteApiary(id: string) {
    if (!window.confirm("Bu arılığı silmek istediğinize emin misiniz?")) return;

    const result = await supabase.from("apiaries").delete().eq("id", id);

    if (result.error) {
      notify("Arılık silinemedi: " + result.error.message);
      return;
    }

    await refreshData();
    notify("Arılık silindi.");
  }

  function openNewHive() {
    setEditingHive(null);
    setHiveForm({ ...emptyHive, apiary_id: apiaries[0]?.id || "" });
    setShowHiveForm(true);
  }

  function openEditHive(item: Hive) {
    setEditingHive(item.id);
    setHiveForm({
      apiary_id: item.apiary_id,
      hive_number: item.hive_number,
      hive_type: item.hive_type || "Langstroth",
      brand: item.brand || "",
      status: item.status || "active",
      installed_at: (item as Hive & { installed_at?: string }).installed_at || "",
      notes: (item as Hive & { notes?: string }).notes || "",
    });
    setShowHiveForm(true);
  }

  async function saveHive() {
    if (!hiveForm.apiary_id || !hiveForm.hive_number.trim()) {
      notify("Arılık ve kovan numarası zorunludur.");
      return;
    }

    const duplicate = hives.some(
      (h) =>
        h.apiary_id === hiveForm.apiary_id &&
        h.hive_number.toLowerCase() === hiveForm.hive_number.trim().toLowerCase() &&
        h.id !== editingHive
    );

    if (duplicate) {
      notify("Bu arılıkta aynı kovan numarası zaten kullanılıyor.");
      return;
    }

    const payload = {
      apiary_id: hiveForm.apiary_id,
      hive_number: hiveForm.hive_number.trim(),
      hive_type: hiveForm.hive_type,
      brand: hiveForm.brand,
      status: hiveForm.status,
      installed_at: hiveForm.installed_at || null,
      notes: hiveForm.notes,
      user_id: session?.user.id,
    };

    const result = editingHive
      ? await supabase.from("hives").update(payload).eq("id", editingHive)
      : await supabase.from("hives").insert(payload);

    if (result.error) {
      notify(result.error.message);
      return;
    }

    setShowHiveForm(false);
    setHiveForm(emptyHive);
    setEditingHive(null);
    await refreshData();
    notify("Kovan kaydedildi.");
  }

  async function deleteHive(id: string) {
    if (!window.confirm("Bu kovanı silmek istediğinize emin misiniz?")) return;

    const result = await supabase.from("hives").delete().eq("id", id);

    if (result.error) {
      notify("Kovan silinemedi: " + result.error.message);
      return;
    }

    await refreshData();
    notify("Kovan silindi.");
  }

  function openNewColony() {
    setEditingColony(null);
    setColonyForm({
      ...emptyColony,
      apiary_id: apiaries[0]?.id || "",
    });
    setShowColonyForm(true);
  }

  function openEditColony(item: Colony) {
    setEditingColony(item.id);
    setColonyForm({
      apiary_id: item.apiary_id || "",
      hive_id: item.hive_id || "",
      parent_colony_id: item.parent_colony_id || "",
      colony_code: item.colony_code || "",
      status: item.status || "Aktif",
      strength: item.strength?.toString() || "5",
      bee_frames: item.bee_frames?.toString() || "0",
      brood_frames: item.brood_frames?.toString() || "0",
      started_at: item.started_at || "",
      origin: item.origin || "",
      notes: item.notes || "",
    });
    setShowColonyForm(true);
  }

  async function saveColony() {
    if (!colonyForm.apiary_id || !colonyForm.colony_code.trim()) {
      notify("Arılık ve koloni kodu zorunludur.");
      return;
    }

    const payload = {
      apiary_id: colonyForm.apiary_id,
      hive_id: colonyForm.hive_id || null,
      parent_colony_id: colonyForm.parent_colony_id || null,
      colony_code: colonyForm.colony_code.trim(),
      status: colonyForm.status,
      strength: colonyForm.strength ? Number(colonyForm.strength) : null,
      bee_frames: colonyForm.bee_frames ? Number(colonyForm.bee_frames) : 0,
      brood_frames: colonyForm.brood_frames ? Number(colonyForm.brood_frames) : 0,
      started_at: colonyForm.started_at || null,
      origin: colonyForm.origin,
      notes: colonyForm.notes,
      user_id: session?.user.id,
    };

    const result = editingColony
      ? await supabase.from("colonies").update(payload).eq("id", editingColony)
      : await supabase.from("colonies").insert(payload);

    if (result.error) {
      notify(result.error.message);
      return;
    }

    setShowColonyForm(false);
    setColonyForm(emptyColony);
    setEditingColony(null);
    await refreshData();
    notify("Koloni kaydedildi.");
  }

  async function deleteColony(id: string) {
    if (!window.confirm("Bu koloniyi silmek istediğinize emin misiniz?")) return;

    const result = await supabase.from("colonies").delete().eq("id", id);

    if (result.error) {
      notify("Koloni silinemedi: " + result.error.message);
      return;
    }

    await refreshData();
    notify("Koloni silindi.");
  }

  const selectedHives = hives.filter((h) => h.apiary_id === colonyForm.apiary_id);

  if (loading) {
    return <div className="loading-screen">Apiary Manager yükleniyor...</div>;
  }

  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h1>Apiary Manager 2.0</h1>
          <p>Arıcılık yönetim sistemi</p>

          <label>E-posta</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-posta adresiniz"
          />

          <label>Şifre</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifreniz"
          />

          {message && <p>{message}</p>}

          <button className="auth-submit" onClick={handleAuth} disabled={busy}>
            {busy ? "Bekleyin..." : isSignup ? "Kayıt Ol" : "Giriş Yap"}
          </button>

          <p>
            {isSignup ? "Zaten hesabınız var mı?" : "Hesabınız yok mu?"}{" "}
            <button onClick={() => setIsSignup(!isSignup)}>
              {isSignup ? "Giriş Yap" : "Kayıt Ol"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🐝</div>
          <div>
            <strong>Apiary Manager</strong>
            <small>2.0</small>
          </div>
        </div>

        <div className="menu-caption">YÖNETİM</div>

        {menu.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${active === item.id ? "active" : ""}`}
            onClick={() => setActive(item.id)}
          >
            {item.label}
          </button>
        ))}

        <button className="logout-button" onClick={handleLogout}>
          Çıkış Yap
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <div className="eyebrow">ARICILIK YÖNETİM SİSTEMİ</div>
            <h2>{menu.find((m) => m.id === active)?.label || "Genel Bakış"}</h2>
          </div>
          <div className="user-chip">{session.user.email}</div>
        </header>

        <section className="content">
          {notice && <div className="notice">{notice}</div>}

          {dataLoading && <p>Veriler yükleniyor...</p>}

          {active === "dashboard" && (
            <>
              <div className="welcome">
                <h2>Arılığınıza hoş geldiniz</h2>
                <p>Arılıklarınızı, kovanlarınızı ve kolonilerinizi tek yerden yönetin.</p>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span>Arılık Sayısı</span>
                  <strong>{apiaries.length}</strong>
                </div>
                <div className="stat-card">
                  <span>Kovan Sayısı</span>
                  <strong>{hives.length}</strong>
                </div>
                <div className="stat-card">
                  <span>Koloni Sayısı</span>
                  <strong>{colonies.length}</strong>
                </div>
                <div className="stat-card">
                  <span>Aktif Koloni</span>
                  <strong>{colonies.filter((c) => c.status === "active").length}</strong>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <h3>Hızlı İşlemler</h3>
                  <button className="quick-link" onClick={() => setActive("apiaries")}>Arılıkları Yönet</button>
                  <button className="quick-link" onClick={() => setActive("hives")}>Kovanları Yönet</button>
                  <button className="quick-link" onClick={() => setActive("colonies")}>Kolonileri Yönet</button>
                </div>
                <div className="panel">
                  <h3>Arılık Özeti</h3>
                  {apiaries.length === 0 ? <p>Henüz arılık eklenmemiş.</p> : apiaries.map((a) => (
                    <p key={a.id}><strong>{a.name}</strong> — {a.location}</p>
                  ))}
                </div>
              </div>
            </>
          )}

          {active === "apiaries" && (
            <>
              <div className="module-heading">
                <div><h2>Arılıklar</h2><p>Arılık alanlarınızı yönetin.</p></div>
                <button className="apiary-primary-button" onClick={openNewApiary}>+ Yeni Arılık Ekle</button>
              </div>

              {showApiaryForm && (
                <div className="apiary-form">
                  <h3>{editingApiary ? "Arılığı Düzenle" : "Yeni Arılık"}</h3>
                  <label>Arılık Adı</label>
                  <input value={apiaryForm.name} onChange={(e) => setApiaryForm({ ...apiaryForm, name: e.target.value })} />
                  <label>Konum</label>
                  <input value={apiaryForm.location} onChange={(e) => setApiaryForm({ ...apiaryForm, location: e.target.value })} />
                  <label>Rakım (metre)</label>
                  <input type="number" value={apiaryForm.altitude_m} onChange={(e) => setApiaryForm({ ...apiaryForm, altitude_m: e.target.value })} />
                  <label>Flora</label>
                  <textarea value={apiaryForm.flora} onChange={(e) => setApiaryForm({ ...apiaryForm, flora: e.target.value })} />
                  <label>Notlar</label>
                  <textarea value={apiaryForm.notes} onChange={(e) => setApiaryForm({ ...apiaryForm, notes: e.target.value })} />
                  <button className="apiary-primary-button" onClick={saveApiary}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowApiaryForm(false)}>Vazgeç</button>
                </div>
              )}

              <div className="apiary-grid">
                {apiaries.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.name}</h3>
                    <p>{item.location}</p>
                    <p>Rakım: {item.altitude_m ?? "-"} m</p>
                    <p>Flora: {item.flora || "-"}</p>
                    <button onClick={() => openEditApiary(item)}>Düzenle</button>
                    <button onClick={() => deleteApiary(item.id)}>Sil</button>
                  </div>
                ))}
                {apiaries.length === 0 && <p>Henüz arılık eklenmemiş.</p>}
              </div>
            </>
          )}

          {active === "hives" && (
            <>
              <div className="module-heading">
                <div><h2>Kovanlar</h2><p>Fiziksel kovanlarınızı yönetin.</p></div>
                <button className="apiary-primary-button" onClick={openNewHive}>+ Yeni Kovan Ekle</button>
              </div>

              {showHiveForm && (
                <div className="apiary-form">
                  <h3>{editingHive ? "Kovanı Düzenle" : "Yeni Kovan"}</h3>
                  <label>Arılık</label>
                  <select value={hiveForm.apiary_id} onChange={(e) => setHiveForm({ ...hiveForm, apiary_id: e.target.value })}>
                    <option value="">Arılık seçin</option>
                    {apiaries.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <label>Kovan Numarası</label>
                  <input value={hiveForm.hive_number} onChange={(e) => setHiveForm({ ...hiveForm, hive_number: e.target.value })} />
                  <label>Kovan Tipi</label>
                  <select value={hiveForm.hive_type} onChange={(e) => setHiveForm({ ...hiveForm, hive_type: e.target.value })}>
                    <option>Langstroth</option><option>Dadant</option><option>Diğer</option>
                  </select>
                  <label>Marka</label>
                  <input value={hiveForm.brand} onChange={(e) => setHiveForm({ ...hiveForm, brand: e.target.value })} />
                  <label>Durum</label>
                  <select value={hiveForm.status} onChange={(e) => setHiveForm({ ...hiveForm, status: e.target.value })}>
                    <option>Aktif</option><option>Boş</option><option>Bakımda</option><option>Kullanım dışı</option>
                  </select>
                  <label>Kurulum Tarihi</label>
                  <input type="date" value={hiveForm.installed_at} onChange={(e) => setHiveForm({ ...hiveForm, installed_at: e.target.value })} />
                  <label>Notlar</label>
                  <textarea value={hiveForm.notes} onChange={(e) => setHiveForm({ ...hiveForm, notes: e.target.value })} />
                  <button className="apiary-primary-button" onClick={saveHive}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowHiveForm(false)}>Vazgeç</button>
                </div>
              )}

              <div className="apiary-grid">
                {hives.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>Kovan {item.hive_number}</h3>
                    <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
                    <p>Tip: {item.hive_type || "-"}</p>
                    <p>Marka: {item.brand || "-"}</p>
                    <p>Durum: {item.status}</p>
                    <button onClick={() => openEditHive(item)}>Düzenle</button>
                    <button onClick={() => deleteHive(item.id)}>Sil</button>
                  </div>
                ))}
                {hives.length === 0 && <p>Henüz kovan eklenmemiş.</p>}
              </div>
            </>
          )}

          {active === "colonies" && (
            <>
              <div className="module-heading">
                <div><h2>Koloniler</h2><p>Arı kolonilerinizi ve gelişimlerini takip edin.</p></div>
                <button className="apiary-primary-button" onClick={openNewColony}>+ Yeni Koloni Ekle</button>
              </div>

              {showColonyForm && (
                <div className="apiary-form">
                  <h3>{editingColony ? "Koloniyi Düzenle" : "Yeni Koloni"}</h3>

                  <label>Arılık</label>
                  <select
                    value={colonyForm.apiary_id}
                    onChange={(e) => setColonyForm({ ...colonyForm, apiary_id: e.target.value, hive_id: "" })}
                  >
                    <option value="">Arılık seçin</option>
                    {apiaries.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>

                  <label>Kovan</label>
                  <select value={colonyForm.hive_id} onChange={(e) => setColonyForm({ ...colonyForm, hive_id: e.target.value })}>
                    <option value="">Kovan seçin (isteğe bağlı)</option>
                    {selectedHives.map((h) => <option key={h.id} value={h.id}>Kovan {h.hive_number}</option>)}
                  </select>

                  <label>Koloni Kodu</label>
                  <input value={colonyForm.colony_code} onChange={(e) => setColonyForm({ ...colonyForm, colony_code: e.target.value })} placeholder="Örn. K-001" />

                  <label>Ana Koloni (Bölünme Kaynağı)</label>
                  <select value={colonyForm.parent_colony_id} onChange={(e) => setColonyForm({ ...colonyForm, parent_colony_id: e.target.value })}>
                    <option value="">Ana koloni yok</option>
                    {colonies.filter((c) => c.id !== editingColony).map((c) => (
                      <option key={c.id} value={c.id}>{c.colony_code}</option>
                    ))}
                  </select>

                  <label>Koloni Durumu</label>
                 <select
  value={colonyForm.status}
  onChange={(e) =>
    setColonyForm({ ...colonyForm, status: e.target.value })
  }
>
  <option value="active">Aktif</option>
  <option value="weak">Zayıf</option>
  <option value="queenless">Anasız</option>
  <option value="dead">Söndü</option>
  <option value="sold">Satıldı</option>
  <option value="merged">Birleştirildi</option>
  <option value="archived">Arşivlendi</option>
</select>

                  <label>Koloni Gücü (1–10)</label>
                  <input type="number" min="1" max="10" value={colonyForm.strength} onChange={(e) => setColonyForm({ ...colonyForm, strength: e.target.value })} />

                  <label>Arılı Çerçeve Sayısı</label>
                  <input type="number" min="0" value={colonyForm.bee_frames} onChange={(e) => setColonyForm({ ...colonyForm, bee_frames: e.target.value })} />

                  <label>Yavrulu Çerçeve Sayısı</label>
                  <input type="number" min="0" value={colonyForm.brood_frames} onChange={(e) => setColonyForm({ ...colonyForm, brood_frames: e.target.value })} />

                  <label>Başlangıç Tarihi</label>
                  <input type="date" value={colonyForm.started_at} onChange={(e) => setColonyForm({ ...colonyForm, started_at: e.target.value })} />

                  <label>Koloni Kökeni</label>
                  <input value={colonyForm.origin} onChange={(e) => setColonyForm({ ...colonyForm, origin: e.target.value })} placeholder="Örn. Satın alındı, bölme, oğul" />

                  <label>Notlar</label>
                  <textarea value={colonyForm.notes} onChange={(e) => setColonyForm({ ...colonyForm, notes: e.target.value })} />

                  <button className="apiary-primary-button" onClick={saveColony}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowColonyForm(false)}>Vazgeç</button>
                </div>
              )}

              <div className="apiary-grid">
                {colonies.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.colony_code}</h3>
                    <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
                    <p>Kovan: {hives.find((h) => h.id === item.hive_id)?.hive_number || "Atanmamış"}</p>
                    <p>Durum: {item.status}</p>
                    <p>Güç: {item.strength ?? "-"} / 10</p>
                    <p>Arılı çerçeve: {item.bee_frames ?? 0}</p>
                    <p>Yavrulu çerçeve: {item.brood_frames ?? 0}</p>
                    <p>Köken: {item.origin || "-"}</p>
                    <button onClick={() => openEditColony(item)}>Düzenle</button>
                    <button onClick={() => deleteColony(item.id)}>Sil</button>
                  </div>
                ))}
                {colonies.length === 0 && <p>Henüz koloni eklenmemiş.</p>}
              </div>
            </>
          )}

          {!["dashboard", "apiaries", "hives", "colonies"].includes(active) && (
            <div className="module-placeholder">
              <h2>{menu.find((m) => m.id === active)?.label}</h2>
              <p>Bu modül sonraki geliştirme aşamasında hazırlanacak.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
