import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import WeatherPanel from "./WeatherPanel";

function isValidDateValue(value: string): boolean {
  return value.trim() !== "" && !Number.isNaN(new Date(value).getTime());
}

function isOptionalDateValue(value: string): boolean {
  return value.trim() === "" || isValidDateValue(value);
}

function localDateValue(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function localDateTimeValue(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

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

type Queen = {
  id: string;
  colony_id: string;
  breed: string | null;
  marking: string | null;
  birth_year: number | null;
  source: string | null;
  introduced_on: string | null;
  status: string | null;
  notes: string | null;
};

type Inspection = {
  id: string;
  colony_id: string;
  inspected_at: string;
  queen_seen: boolean;
  eggs_seen: boolean;
  larvae_seen: boolean;
  capped_brood_seen: boolean;
  bee_frames: number | null;
  brood_frames: number | null;
  honey_frames: number | null;
  pollen_frames: number | null;
  temperament: string | null;
  weather: string | null;
  notes: string | null;
  voice_transcript: string | null;
};

type HealthRecord = {
  id: string;
  colony_id: string;
  applied_at: string;
  category: string;
  product_name: string | null;
  active_ingredient: string | null;
  dosage: string | null;
  method: string | null;
  reason: string | null;
  withdrawal_until: string | null;
  result: string | null;
  notes: string | null;
};

type FeedingRecord = {
  id: string;
  colony_id: string;
  fed_at: string;
  feed_type: string;
  product_name: string | null;
  amount: number | null;
  unit: string | null;
  syrup_ratio: string | null;
  method: string | null;
  reason: string | null;
  notes: string | null;
};

type HarvestRecord = {
  id: string;
  apiary_id: string;
  colony_id: string | null;
  harvested_at: string;
  honey_type: string;
  amount_kg: number;
  moisture_percent: number | null;
  notes: string | null;
};

type ColonyEvent = {
  id: string;
  colony_id: string;
  related_colony_id: string | null;
  event_type: string;
  event_date: string;
  details: any;
  notes: string | null;
};

type InventoryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minimum_quantity: number;
  unit_cost: number | null;
  supplier: string | null;
  purchased_at: string | null;
  notes: string | null;
};

type FinanceRecord = {
  id: string;
  record_type: string;
  category: string;
  amount: number;
  recorded_at: string;
  apiary_id: string | null;
  colony_id: string | null;
  description: string | null;
  counterparty: string | null;
  payment_method: string | null;
};

type Customer = {
  id: string;
  full_name: string;
  phone: string | null;
  province: string | null;
  district: string | null;
  semt: string | null;
  neighborhood: string | null;
  address: string | null;
  notes: string | null;
};

type Order = {
  id: string;
  customer_id: string;
  order_type: string;
  order_date: string;
  delivery_date: string | null;
  status: string;
  payment_status: string;
  delivery_status: string;
  total_amount: number;
  notes: string | null;
};

type OrderItem = {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  subtotal: number;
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
  { id: "orders", label: "Siparişler" },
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

const emptyQueen = {
  colony_id: "",
  breed: "Kafkas",
  marking: "",
  birth_year: "",
  source: "",
  introduced_on: "",
  status: "active",
  notes: "",
};

const emptyInspection = {
  colony_id: "",
  inspected_at: localDateValue(),
  queen_seen: true,
  eggs_seen: false,
  larvae_seen: false,
  capped_brood_seen: false,
  bee_frames: "0",
  brood_frames: "0",
  honey_frames: "0",
  pollen_frames: "0",
  temperament: "2",
  weather: "",
  notes: "",
  voice_transcript: "",
};

const emptyHealthRecord = {
  colony_id: "",
  applied_at: localDateValue(),
  category: "varroa",
  product_name: "",
  active_ingredient: "",
  dosage: "",
  method: "",
  reason: "",
  withdrawal_until: "",
  result: "",
  notes: "",
};

const emptyFeedingRecord = {
  colony_id: "",
  fed_at: localDateValue(),
  feed_type: "syrup",
  product_name: "",
  amount: "",
  unit: "litre",
  syrup_ratio: "",
  method: "",
  reason: "",
  notes: "",
};

const emptyHarvestRecord = {
  apiary_id: "",
  colony_id: "",
  harvested_at: localDateValue(),
  honey_type: "süzme",
  amount_kg: "",
  moisture_percent: "",
  notes: "",
};

const emptyInventoryItem = {
  name: "",
  category: "Kovan ekipmanı",
  quantity: "0",
  unit: "adet",
  minimum_quantity: "0",
  unit_cost: "",
  supplier: "",
  purchased_at: localDateValue(),
  notes: "",
};

const emptyFinanceRecord = {
  record_type: "expense",
  category: "Diğer",
  amount: "",
  recorded_at: localDateValue(),
  apiary_id: "",
  colony_id: "",
  description: "",
  counterparty: "",
  payment_method: "",
};

const emptyCustomerForm = {
  full_name: "",
  phone: "",
  province: "",
  district: "",
  semt: "",
  neighborhood: "",
  address: "",
  notes: "",
};

const emptyColonyEvent = {
  colony_id: "",
  related_colony_id: "",
  event_type: "oğul verme",
  event_date: localDateTimeValue(),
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

  const [active, setActive] = useState(() => {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, "");
    return menu.some((item) => item.id === path) ? path : "dashboard";
  });
  const [apiaries, setApiaries] = useState<Apiary[]>([]);
  const [hives, setHives] = useState<Hive[]>([]);
  const [colonies, setColonies] = useState<Colony[]>([]);
  const [queens, setQueens] = useState<Queen[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [feedingRecords, setFeedingRecords] = useState<FeedingRecord[]>([]);
  const [harvestRecords, setHarvestRecords] = useState<HarvestRecord[]>([]);
  const [colonyEvents, setColonyEvents] = useState<ColonyEvent[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [financeRecords, setFinanceRecords] = useState<FinanceRecord[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");

  const [apiaryForm, setApiaryForm] = useState(emptyApiary);
  const [hiveForm, setHiveForm] = useState(emptyHive);
  const [colonyForm, setColonyForm] = useState(emptyColony);
  const [queenForm, setQueenForm] = useState(emptyQueen);
  const [inspectionForm, setInspectionForm] = useState(emptyInspection);
  const [healthForm, setHealthForm] = useState(emptyHealthRecord);
  const [feedingForm, setFeedingForm] = useState(emptyFeedingRecord);
  const [harvestForm, setHarvestForm] = useState(emptyHarvestRecord);
  const [colonyEventForm, setColonyEventForm] = useState(emptyColonyEvent);
  const [editingColonyEvent, setEditingColonyEvent] = useState<string | null>(null);
  const [showColonyEventForm, setShowColonyEventForm] = useState(false);
  const [editingHarvest, setEditingHarvest] = useState<string | null>(null);
  const [showHarvestForm, setShowHarvestForm] = useState(false);
  const [inventoryForm, setInventoryForm] = useState(emptyInventoryItem);
  const [editingInventory, setEditingInventory] = useState<string | null>(null);
  const [showInventoryForm, setShowInventoryForm] = useState(false);
  const [financeForm, setFinanceForm] = useState(emptyFinanceRecord);
  const [editingFinance, setEditingFinance] = useState<string | null>(null);
  const [showFinanceForm, setShowFinanceForm] = useState(false);
  const [customerForm, setCustomerForm] = useState(emptyCustomerForm);
  const [editingCustomer, setEditingCustomer] = useState<string | null>(null);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const emptyOrderForm = {
  customer_id: "",
  order_type: "sale",
  order_date: localDateValue(),
  delivery_date: "",
  status: "Beklemede",
  payment_status: "Ödenmedi",
  delivery_status: "Bekliyor",
  notes: "",
};

  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [editingOrder, setEditingOrder] = useState<string | null>(null);
  const [showOrderForm, setShowOrderForm] = useState(false);

  const [orderItemDrafts, setOrderItemDrafts] = useState<
  {
    product_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    notes: string;
  }[]
>([]);

const [orderItemForm, setOrderItemForm] = useState({
  product_name: "",
  quantity: "1",
  unit: "kg",
  unit_price: "",
  notes: "",
});
  const [editingFeeding, setEditingFeeding] = useState<string | null>(null);
  const [showFeedingForm, setShowFeedingForm] = useState(false);

  const [editingApiary, setEditingApiary] = useState<string | null>(null);
  const [editingHive, setEditingHive] = useState<string | null>(null);
  const [editingColony, setEditingColony] = useState<string | null>(null);
  const [editingQueen, setEditingQueen] = useState<string | null>(null);
  const [editingInspection, setEditingInspection] = useState<string | null>(null);
  const [editingHealth, setEditingHealth] = useState<string | null>(null);

  const [showApiaryForm, setShowApiaryForm] = useState(false);
  const [showHiveForm, setShowHiveForm] = useState(false);
  const [showColonyForm, setShowColonyForm] = useState(false);
  const [showQueenForm, setShowQueenForm] = useState(false);
  const [showInspectionForm, setShowInspectionForm] = useState(false);
  const [showHealthForm, setShowHealthForm] = useState(false);

  const [notice, setNotice] = useState("");
  const noticeTimerRef = useRef<number | null>(null);
  const refreshRequestRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) setSession(newSession);
    });

    supabase.auth.getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return;
        if (error) setMessage("Oturum bilgisi alınamadı: " + error.message);
        setSession(sessionData.session);
        setLoading(false);
      })
      .catch((error) => {
        if (!mounted) return;
        const detail = error instanceof Error ? error.message : String(error);
        setMessage("Oturum kontrol edilemedi: " + detail);
        setLoading(false);
      });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, "");
      if (menu.some((item) => item.id === path)) {
        setActive(path);
      } else if (session?.user.id) {
        window.history.replaceState({}, "", "/dashboard");
        setActive("dashboard");
      } else {
        window.history.replaceState({}, "", "/login");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [session?.user.id]);

  useEffect(() => {
    if (loading) return;

    const path = window.location.pathname;
    if (!session?.user.id) {
      if (path !== "/login") window.history.replaceState({}, "", "/login");
      return;
    }

    const section = path.replace(/^\/+|\/+$/g, "");
    if (path === "/" || path === "/login" || !menu.some((item) => item.id === section)) {
      window.history.replaceState({}, "", "/dashboard");
      setActive("dashboard");
    } else {
      setActive(section);
    }
  }, [loading, session?.user.id]);

  function navigateToSection(section: string) {
    if (!menu.some((item) => item.id === section)) return;
    const path = `/${section}`;
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    setActive(section);
  }

  useEffect(() => {
    if (session?.user.id) {
      refreshData();
    } else {
      refreshRequestRef.current += 1;
      setDataLoading(false);
      setApiaries([]);
      setHives([]);
      setColonies([]);
      setQueens([]);
      setInspections([]);
      setHealthRecords([]);
      setFeedingRecords([]);
      setHarvestRecords([]);
      setInventoryItems([]);
      setFinanceRecords([]);
      setCustomers([]);
      setOrders([]);
      setOrderItems([]);
      setColonyEvents([]);
    }
  }, [session?.user.id]);

  async function refreshData() {
    const requestId = ++refreshRequestRef.current;
    setDataLoading(true);
    try {
      const loadErrors: string[] = [];

    const [
      apiaryResult,
      hiveResult,
      colonyResult,
      queenResult,
      inspectionResult,
      healthResult,
      feedingResult,
      harvestResult,
      colonyEventResult,
      inventoryResult,
      financeResult,
      customerResult,
      orderResult,
      orderItemResult,
    ] = await Promise.all([
      supabase.from("apiaries").select("*").order("created_at"),
      supabase.from("hives").select("*").order("hive_number"),
      supabase.from("colonies").select("*").order("created_at"),
      supabase.from("queens").select("*").order("created_at"),
      supabase.from("inspections").select("*").order("inspected_at", { ascending: false }),
      supabase.from("health_records").select("*").order("applied_at", { ascending: false }),
      supabase.from("feeding_records").select("*").order("fed_at", { ascending: false }),
      supabase.from("harvest_records").select("*").order("harvested_at", { ascending: false }),
      supabase.from("colony_events").select("*").order("event_date", { ascending: false }),
      supabase.from("inventory_items").select("*").order("name"),
      supabase.from("finance_records").select("*").order("recorded_at", { ascending: false }),
      supabase.from("customers").select("*").order("full_name"),
      supabase.from("orders").select("*").order("order_date", { ascending: false }),
      supabase.from("order_items").select("*").order("created_at", { ascending: false }),
    ]);

    if (requestId !== refreshRequestRef.current) return;

    if (apiaryResult.error) loadErrors.push("Arılıklar: " + apiaryResult.error.message);
    else setApiaries((apiaryResult.data || []) as Apiary[]);

    if (hiveResult.error) loadErrors.push("Kovanlar: " + hiveResult.error.message);
    else setHives((hiveResult.data || []) as Hive[]);

    if (colonyResult.error) loadErrors.push("Koloniler: " + colonyResult.error.message);
    else setColonies((colonyResult.data || []) as Colony[]);

    if (queenResult.error) loadErrors.push("Ana arılar: " + queenResult.error.message);
    else setQueens((queenResult.data || []) as Queen[]);

    if (inspectionResult.error) loadErrors.push("Kontroller: " + inspectionResult.error.message);
    else setInspections((inspectionResult.data || []) as Inspection[]);

    if (healthResult.error) loadErrors.push("Sağlık kayıtları: " + healthResult.error.message);
    else setHealthRecords((healthResult.data || []) as HealthRecord[]);
    
    if (feedingResult.error) loadErrors.push("Besleme kayıtları: " + feedingResult.error.message);
    else setFeedingRecords((feedingResult.data || []) as FeedingRecord[]);
    
    if (harvestResult.error) loadErrors.push("Hasat kayıtları: " + harvestResult.error.message);
    else setHarvestRecords((harvestResult.data || []) as HarvestRecord[]);
    
    if (colonyEventResult.error) loadErrors.push("Koloni olayları: " + colonyEventResult.error.message);
    else setColonyEvents((colonyEventResult.data || []) as ColonyEvent[]);
    
    if (inventoryResult.error) loadErrors.push("Envanter: " + inventoryResult.error.message);
    else setInventoryItems((inventoryResult.data || []) as InventoryItem[]);
    
    if (financeResult.error) loadErrors.push("Finans: " + financeResult.error.message);
    else setFinanceRecords((financeResult.data || []) as FinanceRecord[]);
    
    if (customerResult.error) loadErrors.push("Müşteriler: " + customerResult.error.message);
    else setCustomers((customerResult.data || []) as Customer[]);

    if (orderResult.error) loadErrors.push("Siparişler: " + orderResult.error.message);
    else setOrders((orderResult.data || []) as Order[]);

    if (orderItemResult.error) loadErrors.push("Sipariş ürünleri: " + orderItemResult.error.message);
    else setOrderItems((orderItemResult.data || []) as OrderItem[]);
    
    if (loadErrors.length > 0) {
      setNotice("Bazı veriler yüklenemedi: " + loadErrors.join(" | "));
    }
    } catch (error) {
      if (requestId === refreshRequestRef.current) {
        const message = error instanceof Error ? error.message : String(error);
        notify("Veriler yüklenirken beklenmeyen bir hata oluştu: " + message);
      }
    } finally {
      if (requestId === refreshRequestRef.current) setDataLoading(false);
    }
  }

  async function handleAuth() {
    if (!email.trim() || !password) {
      setMessage("E-posta ve şifre alanlarını doldurun.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const result = isSignup
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) setMessage(result.error.message);
      else if (isSignup)
        setMessage("Kayıt başarılı. E-posta doğrulaması gerekiyorsa gelen kutunuzu kontrol edin.");
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setMessage("Kimlik doğrulama işlemi tamamlanamadı: " + detail);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) notify("Oturum kapatılamadı: " + error.message);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      notify("Oturum kapatılamadı: " + detail);
    }
  }

  function notify(text: string) {
    setNotice(text);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice("");
      noticeTimerRef.current = null;
    }, 4000);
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

    const altitude = apiaryForm.altitude_m.trim() === "" ? null : Number(apiaryForm.altitude_m);
    if (altitude !== null && (!Number.isFinite(altitude) || altitude < 0)) {
      notify("Rakım sıfır veya daha büyük geçerli bir sayı olmalıdır.");
      return;
    }

    const payload = {
      name: apiaryForm.name.trim(),
      location: apiaryForm.location,
      altitude_m: altitude,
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
      status: item.status || "Aktif",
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

    if (!isOptionalDateValue(hiveForm.installed_at)) {
      notify("Kovan yerleştirme tarihi geçerli olmalıdır.");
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
    setColonyForm({ ...emptyColony, apiary_id: apiaries[0]?.id || "" });
    setShowColonyForm(true);
  }

  function openEditColony(item: Colony) {
    setEditingColony(item.id);
    setColonyForm({
      apiary_id: item.apiary_id || "",
      hive_id: item.hive_id || "",
      parent_colony_id: item.parent_colony_id || "",
      colony_code: item.colony_code || "",
      status: item.status || "active",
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

    const strength = colonyForm.strength.trim() === "" ? null : Number(colonyForm.strength);
    const beeFrames = colonyForm.bee_frames.trim() === "" ? 0 : Number(colonyForm.bee_frames);
    const broodFrames = colonyForm.brood_frames.trim() === "" ? 0 : Number(colonyForm.brood_frames);
    if (
      (strength !== null && (!Number.isFinite(strength) || strength < 0)) ||
      !Number.isInteger(beeFrames) || beeFrames < 0 ||
      !Number.isInteger(broodFrames) || broodFrames < 0
    ) {
      notify("Koloni gücü geçerli ve negatif olmayan bir sayı; çerçeve sayıları ise negatif olmayan tam sayılar olmalıdır.");
      return;
    }

    if (!isOptionalDateValue(colonyForm.started_at)) {
      notify("Koloni başlangıç tarihi geçerli olmalıdır.");
      return;
    }

    const payload = {
      apiary_id: colonyForm.apiary_id,
      hive_id: colonyForm.hive_id || null,
      parent_colony_id: colonyForm.parent_colony_id || null,
      colony_code: colonyForm.colony_code.trim(),
      status: colonyForm.status,
      strength,
      bee_frames: beeFrames,
      brood_frames: broodFrames,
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

  function openNewQueen() {
    setEditingQueen(null);
    setQueenForm({ ...emptyQueen, colony_id: colonies[0]?.id || "" });
    setShowQueenForm(true);
  }

  function openEditQueen(item: Queen) {
    setEditingQueen(item.id);
    setQueenForm({
      colony_id: item.colony_id || "",
      breed: item.breed || "",
      marking: item.marking || "",
      birth_year: item.birth_year?.toString() || "",
      source: item.source || "",
      introduced_on: item.introduced_on || "",
      status: item.status || "active",
      notes: item.notes || "",
    });
    setShowQueenForm(true);
  }

  async function saveQueen() {
    if (!queenForm.colony_id) {
      notify("Ana arı için bir koloni seçmelisiniz.");
      return;
    }

    const birthYear = queenForm.birth_year.trim() === "" ? null : Number(queenForm.birth_year);
    if (birthYear !== null && (!Number.isInteger(birthYear) || birthYear < 1 || birthYear > new Date().getFullYear())) {
      notify("Ana arı doğum yılı geçerli bir tam sayı olmalı ve gelecek bir yıl olamaz.");
      return;
    }

    if (!isOptionalDateValue(queenForm.introduced_on)) {
      notify("Ana arının koloniye verildiği tarih geçerli olmalıdır.");
      return;
    }

    const payload = {
      colony_id: queenForm.colony_id,
      breed: queenForm.breed || null,
      marking: queenForm.marking || null,
      birth_year: birthYear,
      source: queenForm.source || null,
      introduced_on: queenForm.introduced_on || null,
      status: queenForm.status || "active",
      notes: queenForm.notes || null,
      user_id: session?.user.id,
    };

    const result = editingQueen
      ? await supabase.from("queens").update(payload).eq("id", editingQueen)
      : await supabase.from("queens").insert(payload);

    if (result.error) {
      notify("Ana arı kaydedilemedi: " + result.error.message);
      return;
    }

    setShowQueenForm(false);
    setQueenForm(emptyQueen);
    setEditingQueen(null);
    await refreshData();
    notify("Ana arı kaydedildi.");
  }

  async function deleteQueen(id: string) {
    if (!window.confirm("Bu ana arı kaydını silmek istediğinize emin misiniz?")) return;
    const result = await supabase.from("queens").delete().eq("id", id);
    if (result.error) {
      notify("Ana arı silinemedi: " + result.error.message);
      return;
    }
    await refreshData();
    notify("Ana arı kaydı silindi.");
  }

  // KOLONİ KONTROLLERİ

  function openNewInspection() {
    setEditingInspection(null);
    setInspectionForm({
      ...emptyInspection,
      colony_id: colonies[0]?.id || "",
      inspected_at: localDateValue(),
    });
    setShowInspectionForm(true);
  }

  function openEditInspection(item: Inspection) {
    setEditingInspection(item.id);
    setInspectionForm({
      colony_id: item.colony_id || "",
      inspected_at: item.inspected_at?.slice(0, 10) || "",
      queen_seen: item.queen_seen ?? false,
      eggs_seen: item.eggs_seen ?? false,
      larvae_seen: item.larvae_seen ?? false,
      capped_brood_seen: item.capped_brood_seen ?? false,
      bee_frames: item.bee_frames?.toString() || "0",
      brood_frames: item.brood_frames?.toString() || "0",
      honey_frames: item.honey_frames?.toString() || "0",
      pollen_frames: item.pollen_frames?.toString() || "0",
      temperament: item.temperament || "2",
      weather: item.weather || "",
      notes: item.notes || "",
      voice_transcript: item.voice_transcript || "",
    });
    setShowInspectionForm(true);
  }

  async function saveInspection() {
    if (!inspectionForm.colony_id || !isValidDateValue(inspectionForm.inspected_at)) {
      notify("Koloni ve kontrol tarihi zorunludur.");
      return;
    }

    const frameCounts = [
      inspectionForm.bee_frames.trim() === "" ? 0 : Number(inspectionForm.bee_frames),
      inspectionForm.brood_frames.trim() === "" ? 0 : Number(inspectionForm.brood_frames),
      inspectionForm.honey_frames.trim() === "" ? 0 : Number(inspectionForm.honey_frames),
      inspectionForm.pollen_frames.trim() === "" ? 0 : Number(inspectionForm.pollen_frames),
    ];
    if (frameCounts.some((count) => !Number.isInteger(count) || count < 0)) {
      notify("Kontrol çerçeve sayıları negatif olmayan tam sayılar olmalıdır.");
      return;
    }

    const payload = {
      colony_id: inspectionForm.colony_id,
      inspected_at: inspectionForm.inspected_at,
      queen_seen: inspectionForm.queen_seen,
      eggs_seen: inspectionForm.eggs_seen,
      larvae_seen: inspectionForm.larvae_seen,
      capped_brood_seen: inspectionForm.capped_brood_seen,
      bee_frames: frameCounts[0],
      brood_frames: frameCounts[1],
      honey_frames: frameCounts[2],
      pollen_frames: frameCounts[3],
      temperament: inspectionForm.temperament,
      weather: inspectionForm.weather || null,
      notes: inspectionForm.notes || null,
      voice_transcript: inspectionForm.voice_transcript || null,
      user_id: session?.user.id,
    };

    const result = editingInspection
      ? await supabase.from("inspections").update(payload).eq("id", editingInspection)
      : await supabase.from("inspections").insert(payload);

    if (result.error) {
      notify("Kontrol kaydedilemedi: " + result.error.message);
      return;
    }

    setShowInspectionForm(false);
    setInspectionForm(emptyInspection);
    setEditingInspection(null);
    await refreshData();
    notify("Koloni kontrolü kaydedildi.");
  }

  async function deleteInspection(id: string) {
    if (!window.confirm("Bu kontrol kaydını silmek istediğinize emin misiniz?")) return;
    const result = await supabase.from("inspections").delete().eq("id", id);
    if (result.error) {
      notify("Kontrol silinemedi: " + result.error.message);
      return;
    }
    await refreshData();
    notify("Kontrol kaydı silindi.");
  }


  // SAĞLIK VE VARROA KAYITLARI

  function openNewHealth() {
    setEditingHealth(null);
    setHealthForm({
      ...emptyHealthRecord,
      colony_id: colonies[0]?.id || "",
      applied_at: localDateValue(),
    });
    setShowHealthForm(true);
  }

  function openEditHealth(item: HealthRecord) {
    setEditingHealth(item.id);
    setHealthForm({
      colony_id: item.colony_id || "",
      applied_at: item.applied_at || "",
      category: item.category || "varroa",
      product_name: item.product_name || "",
      active_ingredient: item.active_ingredient || "",
      dosage: item.dosage || "",
      method: item.method || "",
      reason: item.reason || "",
      withdrawal_until: item.withdrawal_until || "",
      result: item.result || "",
      notes: item.notes || "",
    });
    setShowHealthForm(true);
  }

  async function saveHealth() {
    if (!healthForm.colony_id || !isValidDateValue(healthForm.applied_at)) {
      notify("Koloni ve uygulama tarihi zorunludur.");
      return;
    }

    if (!isOptionalDateValue(healthForm.withdrawal_until)) {
      notify("Bal tüketim kısıtlama tarihi geçerli olmalıdır.");
      return;
    }

    const payload = {
      colony_id: healthForm.colony_id,
      applied_at: healthForm.applied_at,
      category: healthForm.category,
      product_name: healthForm.product_name || null,
      active_ingredient: healthForm.active_ingredient || null,
      dosage: healthForm.dosage || null,
      method: healthForm.method || null,
      reason: healthForm.reason || null,
      withdrawal_until: healthForm.withdrawal_until || null,
      result: healthForm.result || null,
      notes: healthForm.notes || null,
      user_id: session?.user.id,
    };

    const result = editingHealth
      ? await supabase.from("health_records").update(payload).eq("id", editingHealth)
      : await supabase.from("health_records").insert(payload);

    if (result.error) {
      notify("Sağlık kaydı kaydedilemedi: " + result.error.message);
      return;
    }

    setShowHealthForm(false);
    setHealthForm(emptyHealthRecord);
    setEditingHealth(null);
    await refreshData();
    notify("Sağlık kaydı kaydedildi.");
  }

  async function deleteHealth(id: string) {
    if (!window.confirm("Bu sağlık kaydını silmek istediğinize emin misiniz?")) return;

    const result = await supabase.from("health_records").delete().eq("id", id);

    if (result.error) {
      notify("Sağlık kaydı silinemedi: " + result.error.message);
      return;
    }

    await refreshData();
    notify("Sağlık kaydı silindi.");
  }

    async function saveFeeding() {
    if (!feedingForm.colony_id || !isValidDateValue(feedingForm.fed_at)) {
      notify("Koloni ve besleme tarihi zorunludur.");
      return;
    }

    const feedingAmount = feedingForm.amount ? Number(feedingForm.amount) : null;
    if (feedingAmount !== null && (!Number.isFinite(feedingAmount) || feedingAmount <= 0)) {
      notify("Besleme miktarı sıfırdan büyük geçerli bir sayı olmalıdır.");
      return;
    }

    const payload = {
      colony_id: feedingForm.colony_id,
      fed_at: feedingForm.fed_at,
      feed_type: feedingForm.feed_type,
      product_name: feedingForm.product_name || null,
      amount: feedingAmount,
      unit: feedingForm.unit || null,
      syrup_ratio: feedingForm.syrup_ratio || null,
      method: feedingForm.method || null,
      reason: feedingForm.reason || null,
      notes: feedingForm.notes || null,
      user_id: session?.user.id,
    };

    const result = editingFeeding
      ? await supabase.from("feeding_records").update(payload).eq("id", editingFeeding)
      : await supabase.from("feeding_records").insert(payload);

    if (result.error) {
      notify("Besleme kaydı kaydedilemedi: " + result.error.message);
      return;
    }

    setShowFeedingForm(false);
    setFeedingForm(emptyFeedingRecord);
    setEditingFeeding(null);
    await refreshData();
    notify("Besleme kaydı kaydedildi.");
  }
  
    async function deleteFeeding(id: string) {
    if (!window.confirm("Bu besleme kaydını silmek istediğinize emin misiniz?")) return;

    const result = await supabase.from("feeding_records").delete().eq("id", id);

    if (result.error) {
      notify("Besleme kaydı silinemedi: " + result.error.message);
      return;
    }

    await refreshData();
    notify("Besleme kaydı silindi.");
  }

  async function saveHarvest() {
  if (!harvestForm.apiary_id || !isValidDateValue(harvestForm.harvested_at) || !harvestForm.amount_kg) {
    notify("Arılık, hasat tarihi ve miktar zorunludur.");
    return;
  }

  const harvestAmount = Number(harvestForm.amount_kg);
  const moisturePercent = harvestForm.moisture_percent ? Number(harvestForm.moisture_percent) : null;

  if (!Number.isFinite(harvestAmount) || harvestAmount <= 0) {
    notify("Hasat miktarı sıfırdan büyük geçerli bir sayı olmalıdır.");
    return;
  }

  if (moisturePercent !== null && (!Number.isFinite(moisturePercent) || moisturePercent < 0 || moisturePercent > 100)) {
    notify("Nem oranı 0 ile 100 arasında olmalıdır.");
    return;
  }

  const payload = {
    apiary_id: harvestForm.apiary_id,
    colony_id: harvestForm.colony_id || null,
    harvested_at: harvestForm.harvested_at,
    honey_type: harvestForm.honey_type,
    amount_kg: harvestAmount,
    moisture_percent: moisturePercent,
    notes: harvestForm.notes || null,
    user_id: session?.user.id,
  };

  const result = editingHarvest
    ? await supabase.from("harvest_records").update(payload).eq("id", editingHarvest)
    : await supabase.from("harvest_records").insert(payload);

  if (result.error) {
    notify("Hasat kaydı kaydedilemedi: " + result.error.message);
    return;
  }

  setShowHarvestForm(false);
  setHarvestForm(emptyHarvestRecord);
  setEditingHarvest(null);
  await refreshData();
  notify("Hasat kaydı kaydedildi.");
}

async function deleteHarvest(id: string) {
  if (!window.confirm("Bu hasat kaydını silmek istediğinize emin misiniz?")) return;

  const result = await supabase.from("harvest_records").delete().eq("id", id);

  if (result.error) {
    notify("Hasat kaydı silinemedi: " + result.error.message);
    return;
  }

  await refreshData();
  notify("Hasat kaydı silindi.");
}
  async function saveColonyEvent() {
  if (!colonyEventForm.colony_id || !colonyEventForm.event_type || !colonyEventForm.event_date) {
    notify("Koloni, olay türü ve tarih zorunludur.");
    return;
  }

  const eventDate = new Date(colonyEventForm.event_date);
  if (Number.isNaN(eventDate.getTime())) {
    notify("Koloni olayı için geçerli bir tarih girilmelidir.");
    return;
  }

  const payload = {
    colony_id: colonyEventForm.colony_id,
    related_colony_id: colonyEventForm.related_colony_id || null,
    event_type: colonyEventForm.event_type,
    event_date: eventDate.toISOString(),
    details: {},
    notes: colonyEventForm.notes || null,
    user_id: session?.user.id,
  };

  const result = editingColonyEvent
    ? await supabase.from("colony_events").update(payload).eq("id", editingColonyEvent)
    : await supabase.from("colony_events").insert(payload);

  if (result.error) {
    notify("Koloni olayı kaydedilemedi: " + result.error.message);
    return;
  }

  setShowColonyEventForm(false);
  setColonyEventForm(emptyColonyEvent);
  setEditingColonyEvent(null);
  await refreshData();
  notify("Koloni olayı kaydedildi.");
}

async function deleteColonyEvent(id: string) {
  if (!window.confirm("Bu koloni olayını silmek istediğinize emin misiniz?")) return;

  const result = await supabase.from("colony_events").delete().eq("id", id);

  if (result.error) {
    notify("Koloni olayı silinemedi: " + result.error.message);
    return;
  }

  await refreshData();
  notify("Koloni olayı silindi.");
}

  async function saveInventoryItem() {
  if (!inventoryForm.name.trim()) {
    notify("Malzeme adı zorunludur.");
    return;
  }

  const quantity = Number(inventoryForm.quantity || 0);
  const minimumQuantity = Number(inventoryForm.minimum_quantity || 0);
  const unitCost = inventoryForm.unit_cost ? Number(inventoryForm.unit_cost) : null;

  if (!Number.isFinite(quantity) || quantity < 0) {
    notify("Stok miktarı sıfır veya daha büyük geçerli bir sayı olmalıdır.");
    return;
  }

  if (!Number.isFinite(minimumQuantity) || minimumQuantity < 0) {
    notify("Minimum stok miktarı sıfır veya daha büyük geçerli bir sayı olmalıdır.");
    return;
  }

  if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) {
    notify("Birim maliyet sıfır veya daha büyük geçerli bir sayı olmalıdır.");
    return;
  }

  if (!isOptionalDateValue(inventoryForm.purchased_at)) {
    notify("Malzeme alış tarihi geçerli olmalıdır.");
    return;
  }

  const payload = {
    name: inventoryForm.name.trim(),
    category: inventoryForm.category,
    quantity,
    unit: inventoryForm.unit,
    minimum_quantity: minimumQuantity,
    unit_cost: unitCost,
    supplier: inventoryForm.supplier || null,
    purchased_at: inventoryForm.purchased_at || null,
    notes: inventoryForm.notes || null,
    user_id: session?.user.id,
  };

  const result = editingInventory
    ? await supabase.from("inventory_items").update(payload).eq("id", editingInventory)
    : await supabase.from("inventory_items").insert(payload);

  if (result.error) {
    notify("Envanter kaydedilemedi: " + result.error.message);
    return;
  }

  setShowInventoryForm(false);
  setInventoryForm(emptyInventoryItem);
  setEditingInventory(null);
  await refreshData();
  notify("Envanter kaydedildi.");
}

async function deleteInventoryItem(id: string) {
  if (!window.confirm("Bu envanter kaydını silmek istediğinize emin misiniz?")) return;

  const result = await supabase.from("inventory_items").delete().eq("id", id);

  if (result.error) {
    notify("Envanter silinemedi: " + result.error.message);
    return;
  }

  await refreshData();
  notify("Envanter kaydı silindi.");
}

function openNewInventoryItem() {
  setInventoryForm(emptyInventoryItem);
  setEditingInventory(null);
  setShowInventoryForm(true);
}

function openEditInventoryItem(item: InventoryItem) {
  setInventoryForm({
    name: item.name,
    category: item.category,
    quantity: String(item.quantity ?? 0),
    unit: item.unit,
    minimum_quantity: String(item.minimum_quantity ?? 0),
    unit_cost: item.unit_cost == null ? "" : String(item.unit_cost),
    supplier: item.supplier || "",
    purchased_at: item.purchased_at || "",
    notes: item.notes || "",
  });

  setEditingInventory(item.id);
  setShowInventoryForm(true);
}

  async function saveFinanceRecord() {
  const financeAmount = Number(financeForm.amount);
  if (!financeForm.amount || !Number.isFinite(financeAmount) || financeAmount <= 0) {
    notify("Geçerli bir tutar giriniz.");
    return;
  }

  if (!isValidDateValue(financeForm.recorded_at)) {
    notify("Finans kayıt tarihi zorunlu ve geçerli olmalıdır.");
    return;
  }

  const payload = {
    record_type: financeForm.record_type,
    category: financeForm.category,
    amount: financeAmount,
    recorded_at: financeForm.recorded_at,
    apiary_id: financeForm.apiary_id || null,
    colony_id: financeForm.colony_id || null,
    description: financeForm.description || null,
    counterparty: financeForm.counterparty || null,
    payment_method: financeForm.payment_method || null,
    user_id: session?.user.id,
  };

  const result = editingFinance
    ? await supabase.from("finance_records").update(payload).eq("id", editingFinance)
    : await supabase.from("finance_records").insert(payload);

  if (result.error) {
    notify("Finans kaydı kaydedilemedi: " + result.error.message);
    return;
  }

  setShowFinanceForm(false);
  setFinanceForm(emptyFinanceRecord);
  setEditingFinance(null);
  await refreshData();
  notify("Finans kaydı kaydedildi.");
}

async function deleteFinanceRecord(id: string) {
  if (!window.confirm("Bu finans kaydını silmek istediğinize emin misiniz?")) return;

  const result = await supabase.from("finance_records").delete().eq("id", id);

  if (result.error) {
    notify("Finans kaydı silinemedi: " + result.error.message);
    return;
  }

  await refreshData();
  notify("Finans kaydı silindi.");
}

function openNewFinanceRecord() {
  setFinanceForm(emptyFinanceRecord);
  setEditingFinance(null);
  setShowFinanceForm(true);
}

function openEditFinanceRecord(item: FinanceRecord) {
  setFinanceForm({
    record_type: item.record_type,
    category: item.category,
    amount: String(item.amount),
    recorded_at: item.recorded_at,
    apiary_id: item.apiary_id || "",
    colony_id: item.colony_id || "",
    description: item.description || "",
    counterparty: item.counterparty || "",
    payment_method: item.payment_method || "",
  });

  setEditingFinance(item.id);
  setShowFinanceForm(true);
}

  async function saveCustomer() {
  if (!customerForm.full_name.trim()) {
    notify("Müşteri adı zorunludur.");
    return;
  }

  const payload = {
    ...customerForm,
    full_name: customerForm.full_name.trim(),
    user_id: session?.user.id,
  };

  const result = editingCustomer
    ? await supabase.from("customers").update(payload).eq("id", editingCustomer)
    : await supabase.from("customers").insert(payload);

  if (result.error) {
    notify("Müşteri kaydedilemedi: " + result.error.message);
    return;
  }

  setShowCustomerForm(false);
  setCustomerForm(emptyCustomerForm);
  setEditingCustomer(null);
  await refreshData();
  notify("Müşteri kaydedildi.");
}

async function deleteCustomer(id: string) {
  if (!window.confirm("Bu müşteriyi silmek istediğinize emin misiniz?")) return;

  const result = await supabase.from("customers").delete().eq("id", id);

  if (result.error) {
    notify("Müşteri silinemedi: " + result.error.message);
    return;
  }

  await refreshData();
  notify("Müşteri silindi.");
}

function openNewCustomer() {
  setCustomerForm(emptyCustomerForm);
  setEditingCustomer(null);
  setShowCustomerForm(true);
}

function openEditCustomer(item: Customer) {
  setCustomerForm({
    full_name: item.full_name,
    phone: item.phone || "",
    province: item.province || "",
    district: item.district || "",
    semt: item.semt || "",
    neighborhood: item.neighborhood || "",
    address: item.address || "",
    notes: item.notes || "",
  });

  setEditingCustomer(item.id);
  setShowCustomerForm(true);
}

  function addOrderItem() {
  if (!orderItemForm.product_name.trim()) {
    notify("Ürün adı zorunludur.");
    return;
  }

  const quantity = Number(orderItemForm.quantity);
  const unitPrice = Number(orderItemForm.unit_price);

  if (
    !orderItemForm.quantity.trim() || !orderItemForm.unit_price.trim() ||
    quantity <= 0 || unitPrice < 0 ||
    !Number.isFinite(quantity) || !Number.isFinite(unitPrice) ||
    !Number.isFinite(quantity * unitPrice)
  ) {
    notify("Miktar ve birim fiyatı kontrol edin.");
    return;
  }

  setOrderItemDrafts((prev) => [
    ...prev,
    {
      product_name: orderItemForm.product_name.trim(),
      quantity,
      unit: orderItemForm.unit,
      unit_price: unitPrice,
      notes: orderItemForm.notes.trim(),
    },
  ]);

  setOrderItemForm({
    product_name: "",
    quantity: "1",
    unit: "kg",
    unit_price: "",
    notes: "",
  });
}

function removeOrderItem(index: number) {
  setOrderItemDrafts((prev) => prev.filter((_, i) => i !== index));
}
  async function saveOrder() {
  if (!orderForm.customer_id) {
    notify("Lütfen müşteri seçin.");
    return;
  }

  if (orderItemDrafts.length === 0) {
    notify("Siparişe en az bir ürün ekleyin.");
    return;
  }

  const invalidItem = orderItemDrafts.some((item) =>
    !item.product_name.trim() ||
    !Number.isFinite(item.quantity) ||
    item.quantity <= 0 ||
    !Number.isFinite(item.unit_price) ||
    item.unit_price < 0
  );

  if (invalidItem) {
    notify("Ürün adı, miktar veya birim fiyat bilgilerini kontrol edin.");
    return;
  }

  const totalAmount = orderItemDrafts.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );

  if (!Number.isFinite(totalAmount)) {
    notify("Sipariş toplamı hesaplanamadı. Ürün miktar ve fiyatlarını kontrol edin.");
    return;
  }

  if (!isValidDateValue(orderForm.order_date) || !isOptionalDateValue(orderForm.delivery_date)) {
    notify("Sipariş ve teslimat tarihlerini kontrol edin.");
    return;
  }

  const payload = {
    ...orderForm,
    delivery_date: orderForm.delivery_date || null,
    total_amount: totalAmount,
    user_id: session?.user.id,
  };

  const itemsPayload = (orderId: string) =>
    orderItemDrafts.map((item) => ({
      ...item,
      order_id: orderId,
      user_id: session?.user.id,
      subtotal: item.quantity * item.unit_price,
    }));

  if (editingOrder) {
    const [previousOrderResult, oldItemsResult] = await Promise.all([
      supabase
        .from("orders")
        .select("customer_id, order_type, order_date, delivery_date, status, payment_status, delivery_status, total_amount, notes")
        .eq("id", editingOrder)
        .single(),
      supabase
        .from("order_items")
        .select("id")
        .eq("order_id", editingOrder),
    ]);

    if (previousOrderResult.error || !previousOrderResult.data) {
      notify("Mevcut sipariş bilgileri alınamadı: " + (previousOrderResult.error?.message || "Sipariş bulunamadı."));
      return;
    }

    if (oldItemsResult.error) {
      notify("Mevcut sipariş ürünleri okunamadı: " + oldItemsResult.error.message);
      return;
    }

    const newItemsResult = await supabase
      .from("order_items")
      .insert(itemsPayload(editingOrder))
      .select("id");

    if (newItemsResult.error || !newItemsResult.data) {
      notify("Yeni ürün satırları kaydedilemedi: " + (newItemsResult.error?.message || "Bilinmeyen hata"));
      return;
    }

    const newItemIds = newItemsResult.data.map((item) => item.id);
    const updateResult = await supabase
      .from("orders")
      .update(payload)
      .eq("id", editingOrder);

    if (updateResult.error) {
      const cleanupResult = await supabase
        .from("order_items")
        .delete()
        .in("id", newItemIds);

      notify(
        "Sipariş güncellenemedi: " + updateResult.error.message +
        (cleanupResult.error ? " Yeni ürünlerin temizliği de başarısız oldu; lütfen siparişi kontrol edin." : " Eski sipariş ve ürünleri korundu.")
      );
      return;
    }

    const oldItemIds = oldItemsResult.data.map((item) => item.id);
    if (oldItemIds.length > 0) {
      const deleteOldResult = await supabase
        .from("order_items")
        .delete()
        .in("id", oldItemIds);

      if (deleteOldResult.error) {
        const previousOrder = previousOrderResult.data;
        const rollbackOrderResult = await supabase
          .from("orders")
          .update({
            ...previousOrder,
            user_id: session?.user.id,
          })
          .eq("id", editingOrder);

        const cleanupResult = await supabase
          .from("order_items")
          .delete()
          .in("id", newItemIds);

        notify(
          "Eski ürün satırları kaldırılamadı: " + deleteOldResult.error.message +
          (rollbackOrderResult.error || cleanupResult.error
            ? " Geri alma işlemi tam tamamlanamadı; siparişi kontrol edin."
            : " Önceki sipariş bilgileri ve ürünleri korundu.")
        );
        return;
      }
    }
  } else {
    const orderResult = await supabase
      .from("orders")
      .insert(payload)
      .select("id")
      .single();

    if (orderResult.error || !orderResult.data) {
      notify("Sipariş kaydedilemedi: " + (orderResult.error?.message || "Bilinmeyen hata"));
      return;
    }

    const itemResult = await supabase
      .from("order_items")
      .insert(itemsPayload(orderResult.data.id));

    if (itemResult.error) {
      const cleanupResult = await supabase
        .from("orders")
        .delete()
        .eq("id", orderResult.data.id);

      notify(
        "Sipariş ürünleri kaydedilemedi: " + itemResult.error.message +
        (cleanupResult.error
          ? " Oluşan boş sipariş otomatik silinemedi; lütfen sipariş listesini kontrol edin."
          : " Eksik sipariş kaydı otomatik olarak temizlendi.")
      );
      return;
    }
  }

  setShowOrderForm(false);
  setEditingOrder(null);
  setOrderForm(emptyOrderForm);
  setOrderItemDrafts([]);
  await refreshData();
  notify("Sipariş kaydedildi.");
}

  function openNewOrder() {
  setOrderForm(emptyOrderForm);
  setOrderItemDrafts([]);
  setOrderItemForm({
    product_name: "",
    quantity: "1",
    unit: "kg",
    unit_price: "",
    notes: "",
  });
  setEditingOrder(null);
  setShowOrderForm(true);
}

function openEditOrder(item: Order) {
  setOrderForm({
    customer_id: item.customer_id,
    order_type: item.order_type || "sale",
    order_date: item.order_date,
    delivery_date: item.delivery_date || "",
    status: item.status,
    payment_status: item.payment_status,
    delivery_status: item.delivery_status,
    notes: item.notes || "",
  });

  const existingItems = orderItems
    .filter((orderItem) => orderItem.order_id === item.id)
    .map((orderItem) => ({
      product_name: orderItem.product_name,
      quantity: Number(orderItem.quantity),
      unit: orderItem.unit,
      unit_price: Number(orderItem.unit_price),
      notes: orderItem.notes || "",
    }));

  setOrderItemDrafts(existingItems);
  setOrderItemForm({
    product_name: "",
    quantity: "1",
    unit: "kg",
    unit_price: "",
    notes: "",
  });
  setEditingOrder(item.id);
  setShowOrderForm(true);
}
  
  const selectedHives = hives.filter((h) => h.apiary_id === colonyForm.apiary_id);
   const isWithinReportDates = (date: string) => {
    if (reportStartDate && date < reportStartDate) return false;
    if (reportEndDate && date > reportEndDate) return false;
    return true;
  };

  const reportFinanceRecords = financeRecords.filter((r) =>
    isWithinReportDates(r.recorded_at)
  );

  const reportHarvestRecords = harvestRecords.filter((r) =>
    isWithinReportDates(r.harvested_at)
  );

  const reportOrders = orders.filter((r) =>
    isWithinReportDates(r.order_date)
  );

  const reportHealthRecords = healthRecords.filter((r) =>
    isWithinReportDates(r.applied_at)
  );

  const reportFeedingRecords = feedingRecords.filter((r) =>
    isWithinReportDates(r.fed_at)
  );

  const monthlyFinanceReport = reportFinanceRecords.reduce((acc, record) => {
  const month = record.recorded_at.slice(0, 7);

  if (!acc[month]) {
    acc[month] = { income: 0, expense: 0 };
  }

  if (record.record_type === "income") {
    acc[month].income += Number(record.amount);
  } else if (record.record_type === "expense") {
    acc[month].expense += Number(record.amount);
  }

  return acc;
}, {} as Record<string, { income: number; expense: number }>);
  const colonyYieldReport = colonies
  .map((colony) => {
    const totalKg = reportHarvestRecords
      .filter((record) => record.colony_id === colony.id)
      .reduce((sum, record) => sum + Number(record.amount_kg), 0);

    return {
      colonyId: colony.id,
      colonyCode: colony.colony_code,
      totalKg,
    };
  })
  .sort((a, b) => b.totalKg - a.totalKg);
  
  if (loading) {
    return <div className="loading-screen" role="status" aria-live="polite"><span className="loading-mark">🐝</span><strong>Apiary Manager</strong><span>Veriler hazırlanıyor...</span></div>;
  }

  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h1>Apiary Manager 2.0</h1>
          <p>Arıcılık yönetim sistemi</p>
          <label>E-posta</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-posta adresiniz" />
          <label>Şifre</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Şifreniz" />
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
          <div><strong>Apiary Manager</strong><small>2.0</small></div>
        </div>
        <div className="menu-caption">YÖNETİM</div>
        <nav className="main-navigation" aria-label="Ana menü">
          {menu.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`nav-item ${active === item.id ? "active" : ""}`}
              onClick={() => navigateToSection(item.id)}
              aria-current={active === item.id ? "page" : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button className="logout-button" onClick={handleLogout}>Çıkış Yap</button>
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
          {notice && <div className="notice" role="status" aria-live="polite">{notice}</div>}
          {dataLoading && <p className="data-loading" role="status" aria-live="polite">Veriler yükleniyor...</p>}

          {active === "dashboard" && (
            <>
              <div className="welcome">
                <h2>Arılığınıza hoş geldiniz</h2>
                <p>Arılıklarınızın, kolonilerinizin, üretiminizin ve işletme hareketlerinizin genel durumu.</p>
              </div>

              <WeatherPanel apiaries={apiaries} />

              <div className="stats-grid">
                <div className="stat-card"><span>Arılık Sayısı</span><strong>{apiaries.length}</strong></div>
                <div className="stat-card"><span>Kovan Sayısı</span><strong>{hives.length}</strong></div>
                <div className="stat-card"><span>Koloni Sayısı</span><strong>{colonies.length}</strong></div>
                <div className="stat-card"><span>Aktif Koloni</span><strong>{colonies.filter((c) => c.status === "active").length}</strong></div>
                <div className="stat-card">
                  <span>Toplam Bal Üretimi</span>
                  <strong>{harvestRecords.reduce((sum, r) => sum + Number(r.amount_kg), 0).toLocaleString("tr-TR")} kg</strong>
                </div>
                <div className="stat-card">
                  <span>Toplam Gelir</span>
                  <strong>{financeRecords.filter((r) => r.record_type === "income").reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString("tr-TR")} TL</strong>
                </div>
                <div className="stat-card">
                  <span>Toplam Gider</span>
                  <strong>{financeRecords.filter((r) => r.record_type === "expense").reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString("tr-TR")} TL</strong>
                </div>
                <div className="stat-card">
                  <span>Teslimatı Bekleyen Sipariş</span>
                  <strong>{orders.filter((r) => r.delivery_status !== "Teslim Edildi").length}</strong>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <h3>Hızlı İşlemler</h3>
                  <button className="quick-link" onClick={() => setActive("apiaries")}>Arılıkları Yönet</button>
                  <button className="quick-link" onClick={() => setActive("hives")}>Kovanları Yönet</button>
                  <button className="quick-link" onClick={() => setActive("colonies")}>Kolonileri Yönet</button>
                  <button className="quick-link" onClick={() => setActive("queens")}>Ana Arıları Yönet</button>
                  <button className="quick-link" onClick={() => setActive("inspections")}>Koloni Kontrolleri</button>
                  <button className="quick-link" onClick={() => setActive("health")}>Sağlık ve Varroa Kayıtları</button>
                  <button className="quick-link" onClick={() => setActive("feeding")}>Besleme Kayıtları</button>
                  <button className="quick-link" onClick={() => setActive("harvest")}>Bal Hasadı Kayıtları</button>
                  <button className="quick-link" onClick={() => setActive("finance")}>Finans Kayıtları</button>
                  <button className="quick-link" onClick={() => setActive("orders")}>Siparişleri Yönet</button>
                </div>

                <div className="panel">
                  <h3>Arılık Özeti</h3>
                  {apiaries.length === 0 ? <p>Henüz arılık eklenmemiş.</p> : apiaries.map((a) => <p key={a.id}><strong>{a.name}</strong> — {a.location || "Konum belirtilmemiş"}</p>)}
                  <h3>Koloni Durumu</h3>
                  <p>Aktif: {colonies.filter((c) => c.status === "active").length}</p>
                  <p>Diğer durumlar: {colonies.filter((c) => c.status !== "active").length}</p>
                  <p>Boş kovan: {hives.filter((h) => h.status === "Boş").length}</p>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <h3>Son Koloni Kontrolü</h3>
                  {inspections.length === 0 ? <p>Henüz kontrol kaydı yok.</p> : (
                    <>
                      <p><strong>{colonies.find((c) => c.id === inspections[0].colony_id)?.colony_code || "Koloni"}</strong></p>
                      <p>Tarih: {new Date(inspections[0].inspected_at).toLocaleDateString("tr-TR")}</p>
                      <p>Arı çerçevesi: {inspections[0].bee_frames ?? "-"} · Yavru çerçevesi: {inspections[0].brood_frames ?? "-"}</p>
                      <button className="quick-link" onClick={() => setActive("inspections")}>Tüm kontrolleri gör</button>
                    </>
                  )}
                </div>
                <div className="panel">
                  <h3>Son Besleme ve Sağlık İşlemleri</h3>
                  {feedingRecords.length === 0 ? <p>Henüz besleme kaydı yok.</p> : (
                    <p>Son besleme: {new Date(feedingRecords[0].fed_at).toLocaleDateString("tr-TR")} · {colonies.find((c) => c.id === feedingRecords[0].colony_id)?.colony_code || "Koloni"}</p>
                  )}
                  {healthRecords.length === 0 ? <p>Henüz sağlık uygulaması yok.</p> : (
                    <p>Son sağlık uygulaması: {new Date(healthRecords[0].applied_at).toLocaleDateString("tr-TR")} · {healthRecords[0].product_name || healthRecords[0].category}</p>
                  )}
                  <button className="quick-link" onClick={() => setActive("health")}>Sağlık kayıtlarını aç</button>
                  <button className="quick-link" onClick={() => setActive("feeding")}>Besleme kayıtlarını aç</button>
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
                  <label>Arılık Adı</label><input value={apiaryForm.name} onChange={(e) => setApiaryForm({ ...apiaryForm, name: e.target.value })} />
                  <label>Konum</label><input value={apiaryForm.location} onChange={(e) => setApiaryForm({ ...apiaryForm, location: e.target.value })} />
                  <label>Rakım (metre)</label><input type="number" value={apiaryForm.altitude_m} onChange={(e) => setApiaryForm({ ...apiaryForm, altitude_m: e.target.value })} />
                  <label>Flora</label><textarea value={apiaryForm.flora} onChange={(e) => setApiaryForm({ ...apiaryForm, flora: e.target.value })} />
                  <label>Notlar</label><textarea value={apiaryForm.notes} onChange={(e) => setApiaryForm({ ...apiaryForm, notes: e.target.value })} />
                  <button className="apiary-primary-button" onClick={saveApiary}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowApiaryForm(false)}>Vazgeç</button>
                </div>
              )}
              <div className="apiary-grid">
                {apiaries.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.name}</h3><p>{item.location}</p><p>Rakım: {item.altitude_m ?? "-"} m</p><p>Flora: {item.flora || "-"}</p>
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
                  <label>Kovan Numarası</label><input value={hiveForm.hive_number} onChange={(e) => setHiveForm({ ...hiveForm, hive_number: e.target.value })} />
                  <label>Kovan Tipi</label>
                  <select value={hiveForm.hive_type} onChange={(e) => setHiveForm({ ...hiveForm, hive_type: e.target.value })}>
                    <option>Langstroth</option><option>Dadant</option><option>Diğer</option>
                  </select>
                  <label>Marka</label><input value={hiveForm.brand} onChange={(e) => setHiveForm({ ...hiveForm, brand: e.target.value })} />
                  <label>Durum</label>
                  <select value={hiveForm.status} onChange={(e) => setHiveForm({ ...hiveForm, status: e.target.value })}>
                    <option>Aktif</option><option>Boş</option><option>Bakımda</option><option>Kullanım dışı</option>
                  </select>
                  <label>Kurulum Tarihi</label><input type="date" value={hiveForm.installed_at} onChange={(e) => setHiveForm({ ...hiveForm, installed_at: e.target.value })} />
                  <label>Notlar</label><textarea value={hiveForm.notes} onChange={(e) => setHiveForm({ ...hiveForm, notes: e.target.value })} />
                  <button className="apiary-primary-button" onClick={saveHive}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowHiveForm(false)}>Vazgeç</button>
                </div>
              )}
              <div className="apiary-grid">
                {hives.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>Kovan {item.hive_number}</h3>
                    <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
                    <p>Tip: {item.hive_type || "-"}</p><p>Marka: {item.brand || "-"}</p><p>Durum: {item.status}</p>
                    <button onClick={() => openEditHive(item)}>Düzenle</button><button onClick={() => deleteHive(item.id)}>Sil</button>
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
                  <select value={colonyForm.apiary_id} onChange={(e) => setColonyForm({ ...colonyForm, apiary_id: e.target.value, hive_id: "" })}>
                    <option value="">Arılık seçin</option>
                    {apiaries.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <label>Kovan</label>
                  <select value={colonyForm.hive_id} onChange={(e) => setColonyForm({ ...colonyForm, hive_id: e.target.value })}>
                    <option value="">Kovan seçin (isteğe bağlı)</option>
                    {selectedHives.map((h) => <option key={h.id} value={h.id}>Kovan {h.hive_number}</option>)}
                  </select>
                  <label>Koloni Kodu</label><input value={colonyForm.colony_code} onChange={(e) => setColonyForm({ ...colonyForm, colony_code: e.target.value })} placeholder="Örn. K-001" />
                  <label>Ana Koloni (Bölünme Kaynağı)</label>
                  <select value={colonyForm.parent_colony_id} onChange={(e) => setColonyForm({ ...colonyForm, parent_colony_id: e.target.value })}>
                    <option value="">Ana koloni yok</option>
                    {colonies.filter((c) => c.id !== editingColony).map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
                  </select>
                  <label>Koloni Durumu</label>
                  <select value={colonyForm.status} onChange={(e) => setColonyForm({ ...colonyForm, status: e.target.value })}>
                    <option value="active">Aktif</option><option value="weak">Zayıf</option><option value="queenless">Anasız</option><option value="dead">Söndü</option><option value="sold">Satıldı</option><option value="merged">Birleştirildi</option><option value="archived">Arşivlendi</option>
                  </select>
                  <label>Koloni Gücü (1–5)</label><input type="number" min="1" max="5" value={colonyForm.strength} onChange={(e) => setColonyForm({ ...colonyForm, strength: e.target.value })} />
                  <label>Arılı Çerçeve Sayısı</label><input type="number" min="0" value={colonyForm.bee_frames} onChange={(e) => setColonyForm({ ...colonyForm, bee_frames: e.target.value })} />
                  <label>Yavrulu Çerçeve Sayısı</label><input type="number" min="0" value={colonyForm.brood_frames} onChange={(e) => setColonyForm({ ...colonyForm, brood_frames: e.target.value })} />
                  <label>Başlangıç Tarihi</label><input type="date" value={colonyForm.started_at} onChange={(e) => setColonyForm({ ...colonyForm, started_at: e.target.value })} />
                  <label>Koloni Kökeni</label><input value={colonyForm.origin} onChange={(e) => setColonyForm({ ...colonyForm, origin: e.target.value })} placeholder="Örn. Satın alındı, bölme, oğul" />
                  <label>Notlar</label><textarea value={colonyForm.notes} onChange={(e) => setColonyForm({ ...colonyForm, notes: e.target.value })} />
                  <button className="apiary-primary-button" onClick={saveColony}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowColonyForm(false)}>Vazgeç</button>
                </div>
              )}

              {showColonyEventForm && (
                <div className="apiary-form">
                  <h3>{editingColonyEvent ? "Koloni Olayını Düzenle" : "Yeni Koloni Olayı"}</h3>

                  <label>Koloni</label>
                  <select value={colonyEventForm.colony_id} onChange={(e) => setColonyEventForm({ ...colonyEventForm, colony_id: e.target.value })}>
                    <option value="">Koloni seçin</option>
                    {colonies.map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
                  </select>

                  <label>Olay Türü</label>
                  <select value={colonyEventForm.event_type} onChange={(e) => setColonyEventForm({ ...colonyEventForm, event_type: e.target.value })}>
                    <option value="oğul verme">Oğul verme</option>
                    <option value="bölme">Bölme</option>
                    <option value="birleştirme">Birleştirme</option>
                    <option value="ana arı değişimi">Ana arı değişimi</option>
                    <option value="ana arı kabulü">Ana arı kabulü</option>
                    <option value="koloni kaybı">Koloni kaybı</option>
                    <option value="nakil">Nakil</option>
                    <option value="diğer">Diğer</option>
                  </select>

                  <label>İlişkili Koloni (isteğe bağlı)</label>
                  <select value={colonyEventForm.related_colony_id} onChange={(e) => setColonyEventForm({ ...colonyEventForm, related_colony_id: e.target.value })}>
                    <option value="">Yok</option>
                    {colonies.filter((c) => c.id !== colonyEventForm.colony_id).map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
                  </select>

                  <label>Olay Tarihi</label>
                  <input type="datetime-local" value={colonyEventForm.event_date} onChange={(e) => setColonyEventForm({ ...colonyEventForm, event_date: e.target.value })} />

                  <label>Notlar</label>
                  <textarea value={colonyEventForm.notes} onChange={(e) => setColonyEventForm({ ...colonyEventForm, notes: e.target.value })} />

                  <button className="apiary-primary-button" onClick={saveColonyEvent}>Kaydet</button>
                  <button className="back-button" onClick={() => {
                    setShowColonyEventForm(false);
                    setEditingColonyEvent(null);
                    setColonyEventForm(emptyColonyEvent);
                  }}>Vazgeç</button>
                </div>
              )}
              <div className="apiary-grid">
                {colonies.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.colony_code}</h3>
                    <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
                    <p>Kovan: {hives.find((h) => h.id === item.hive_id)?.hive_number || "Atanmamış"}</p>
                    <p>Durum: {item.status}</p><p>Güç: {item.strength ?? "-"} / 5</p>
                    <p>Arılı çerçeve: {item.bee_frames ?? 0}</p><p>Yavrulu çerçeve: {item.brood_frames ?? 0}</p><p>Köken: {item.origin || "-"}</p>
                    <button onClick={() => {
  setColonyEventForm({
    ...emptyColonyEvent,
    colony_id: item.id,
  });
  setEditingColonyEvent(null);
  setShowColonyEventForm(true);
}}>
  + Olay Ekle
</button>

{colonyEvents
  .filter((event) => event.colony_id === item.id)
  .map((event) => (
   <div key={event.id} className="apiary-event" style={{ marginTop: "12px", padding: "12px", border: "1px solid #ddd", borderRadius: "8px" }}>
  <h4>{event.event_type}</h4>
  <p>Tarih: {new Date(event.event_date).toLocaleString("tr-TR")}</p>
  <p>İlişkili koloni: {colonies.find((c) => c.id === event.related_colony_id)?.colony_code || "-"}</p>
  <p>Not: {event.notes || "-"}</p>

  <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
    <button onClick={() => {
      setColonyEventForm({
        colony_id: event.colony_id,
        related_colony_id: event.related_colony_id || "",
        event_type: event.event_type,
        event_date: new Date(event.event_date).toISOString().slice(0, 16),
        notes: event.notes || "",
      });
      setEditingColonyEvent(event.id);
      setShowColonyEventForm(true);
    }}>Düzenle</button>

    <button onClick={() => deleteColonyEvent(event.id)}>Sil</button>
  </div>
</div>
))}

                    <button onClick={() => openEditColony(item)}>Düzenle</button><button onClick={() => deleteColony(item.id)}>Sil</button>
                  </div>
                ))}
                {colonies.length === 0 && <p>Henüz koloni eklenmemiş.</p>}
              </div>
            </>
          )}

          {active === "queens" && (
            <>
              <div className="module-heading">
                <div><h2>Ana Arılar</h2><p>Ana arılarınızı, ırklarını, yaşlarını ve koloni eşleşmelerini takip edin.</p></div>
                <button className="apiary-primary-button" onClick={openNewQueen}>+ Yeni Ana Arı Ekle</button>
              </div>
              {showQueenForm && (
                <div className="apiary-form">
                  <h3>{editingQueen ? "Ana Arıyı Düzenle" : "Yeni Ana Arı"}</h3>
                  <label>Bağlı Olduğu Koloni</label>
                  <select value={queenForm.colony_id} onChange={(e) => setQueenForm({ ...queenForm, colony_id: e.target.value })}>
                    <option value="">Koloni seçin</option>
                    {colonies.map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
                  </select>
                  <label>Ana Arı Irkı</label>
                  <select value={queenForm.breed} onChange={(e) => setQueenForm({ ...queenForm, breed: e.target.value })}>
                    <option value="Kafkas">Kafkas</option><option value="Anadolu">Anadolu</option><option value="Karniyol">Karniyol</option><option value="İtalyan">İtalyan</option><option value="Buckfast">Buckfast</option><option value="Melez">Melez</option><option value="Diğer">Diğer</option>
                  </select>
                  <label>Renk / İşaretleme</label><input value={queenForm.marking} onChange={(e) => setQueenForm({ ...queenForm, marking: e.target.value })} placeholder="Örn. Mavi, 2026" />
                  <label>Doğum Yılı</label><input type="number" min="2000" max="2100" value={queenForm.birth_year} onChange={(e) => setQueenForm({ ...queenForm, birth_year: e.target.value })} placeholder="Örn. 2026" />
                  <label>Kaynağı</label><input value={queenForm.source} onChange={(e) => setQueenForm({ ...queenForm, source: e.target.value })} placeholder="Örn. Yetiştirici, satın alma, kendi üretimim" />
                  <label>Koloniye Verilme Tarihi</label><input type="date" value={queenForm.introduced_on} onChange={(e) => setQueenForm({ ...queenForm, introduced_on: e.target.value })} />
                  <label>Ana Arı Durumu</label>
                  <select value={queenForm.status} onChange={(e) => setQueenForm({ ...queenForm, status: e.target.value })}>
                    <option value="active">Aktif</option><option value="replaced">Değiştirildi</option><option value="lost">Kayıp</option><option value="dead">Öldü</option><option value="sold">Satıldı</option>
                  </select>
                  <label>Notlar</label><textarea value={queenForm.notes} onChange={(e) => setQueenForm({ ...queenForm, notes: e.target.value })} placeholder="Ana arı hakkında ek bilgiler..." />
                  <button className="apiary-primary-button" onClick={saveQueen}>Kaydet</button>
                  <button className="back-button" onClick={() => setShowQueenForm(false)}>Vazgeç</button>
                </div>
              )}
              <div className="apiary-grid">
                {queens.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.breed || "Irk belirtilmemiş"} Ana Arı</h3>
                    <p>Koloni: {colonies.find((c) => c.id === item.colony_id)?.colony_code || "-"}</p>
                    <p>Doğum yılı: {item.birth_year ?? "-"}</p><p>İşaretleme: {item.marking || "-"}</p>
                    <p>Kaynak: {item.source || "-"}</p><p>Koloniye verilme: {item.introduced_on || "-"}</p>
                    <p>Durum: {item.status || "-"}</p><p>Notlar: {item.notes || "-"}</p>
                    <button onClick={() => openEditQueen(item)}>Düzenle</button><button onClick={() => deleteQueen(item.id)}>Sil</button>
                  </div>
                ))}
                {queens.length === 0 && <p>Henüz ana arı kaydı eklenmemiş.</p>}
              </div>
            </>
          )}

          {active === "inspections" && (
            <>
              <div className="module-heading">
                <div><h2>Koloni Kontrolleri</h2><p>Her kontrolde koloni gelişimini, yavru durumunu ve davranışını kaydedin.</p></div>
                <button className="apiary-primary-button" onClick={openNewInspection}>+ Yeni Kontrol Kaydı</button>
              </div>

              {showInspectionForm && (
                <div className="apiary-form">
                  <h3>{editingInspection ? "Kontrol Kaydını Düzenle" : "Yeni Koloni Kontrolü"}</h3>

                  <label>Koloni</label>
                  <select value={inspectionForm.colony_id} onChange={(e) => setInspectionForm({ ...inspectionForm, colony_id: e.target.value })}>
                    <option value="">Koloni seçin</option>
                    {colonies.map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
                  </select>

                  <label>Kontrol Tarihi</label>
                  <input type="date" value={inspectionForm.inspected_at} onChange={(e) => setInspectionForm({ ...inspectionForm, inspected_at: e.target.value })} />

                  <h3>Gözlem Durumu</h3>
                  <label className="inspection-check"><input type="checkbox" checked={inspectionForm.queen_seen} onChange={(e) => setInspectionForm({ ...inspectionForm, queen_seen: e.target.checked })} /> Ana arı görüldü</label>
                  <label className="inspection-check"><input type="checkbox" checked={inspectionForm.eggs_seen} onChange={(e) => setInspectionForm({ ...inspectionForm, eggs_seen: e.target.checked })} /> Yumurta görüldü</label>
                  <label className="inspection-check"><input type="checkbox" checked={inspectionForm.larvae_seen} onChange={(e) => setInspectionForm({ ...inspectionForm, larvae_seen: e.target.checked })} /> Açık yavru görüldü</label>
                  <label className="inspection-check"><input type="checkbox" checked={inspectionForm.capped_brood_seen} onChange={(e) => setInspectionForm({ ...inspectionForm, capped_brood_seen: e.target.checked })} /> Kapalı yavru görüldü</label>

                  <h3>Çerçeve Sayıları</h3>
                  <label>Arılı Çerçeve</label>
                  <input type="number" min="0" value={inspectionForm.bee_frames} onChange={(e) => setInspectionForm({ ...inspectionForm, bee_frames: e.target.value })} />
                  <label>Yavrulu Çerçeve</label>
                  <input type="number" min="0" value={inspectionForm.brood_frames} onChange={(e) => setInspectionForm({ ...inspectionForm, brood_frames: e.target.value })} />
                  <label>Ballı Çerçeve</label>
                  <input type="number" min="0" value={inspectionForm.honey_frames} onChange={(e) => setInspectionForm({ ...inspectionForm, honey_frames: e.target.value })} />
                  <label>Polenli Çerçeve</label>
                  <input type="number" min="0" value={inspectionForm.pollen_frames} onChange={(e) => setInspectionForm({ ...inspectionForm, pollen_frames: e.target.value })} />

                  <h3>Koloni Davranışı</h3>
                  <label>Hırçınlık Seviyesi</label>
                  <select value={inspectionForm.temperament} onChange={(e) => setInspectionForm({ ...inspectionForm, temperament: e.target.value })}>
                    <option value="1">1 - Çok sakin</option>
                    <option value="2">2 - Sakin</option>
                    <option value="3">3 - Orta</option>
                    <option value="4">4 - Hırçın</option>
                    <option value="5">5 - Çok hırçın</option>
                  </select>

                  <label>Hava Durumu</label>
                  <input value={inspectionForm.weather} onChange={(e) => setInspectionForm({ ...inspectionForm, weather: e.target.value })} placeholder="Örn. Güneşli, ılık, hafif rüzgârlı" />

                  <label>Gözlem Notları</label>
                  <textarea value={inspectionForm.notes} onChange={(e) => setInspectionForm({ ...inspectionForm, notes: e.target.value })} placeholder="Kolonide gözlemlediğiniz diğer durumlar..." />

                  <label>Ses Kaydı Metni</label>
                  <textarea value={inspectionForm.voice_transcript} onChange={(e) => setInspectionForm({ ...inspectionForm, voice_transcript: e.target.value })} placeholder="İleride sesli kayıt çözümlemesi burada saklanacak." />

                  <button className="apiary-primary-button" onClick={saveInspection}>Kontrolü Kaydet</button>
                  <button className="back-button" onClick={() => setShowInspectionForm(false)}>Vazgeç</button>
                </div>
              )}

              <div className="apiary-grid">
                {inspections.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{colonies.find((c) => c.id === item.colony_id)?.colony_code || "Koloni"} — {item.inspected_at}</h3>
                    <p>Ana arı: {item.queen_seen ? "Görüldü" : "Görülmedi"}</p>
                    <p>Yumurta: {item.eggs_seen ? "Var" : "Yok"}</p>
                    <p>Açık yavru: {item.larvae_seen ? "Var" : "Yok"}</p>
                    <p>Kapalı yavru: {item.capped_brood_seen ? "Var" : "Yok"}</p>
                    <p>Arılı çerçeve: {item.bee_frames ?? 0}</p>
                    <p>Yavrulu çerçeve: {item.brood_frames ?? 0}</p>
                    <p>Ballı çerçeve: {item.honey_frames ?? 0}</p>
                    <p>Polenli çerçeve: {item.pollen_frames ?? 0}</p>
                    <p>Hırçınlık: {item.temperament || "-"} / 5</p>
                    <p>Hava: {item.weather || "-"}</p>
                    <p>Notlar: {item.notes || "-"}</p>
                    <button onClick={() => openEditInspection(item)}>Düzenle</button>
                    <button onClick={() => deleteInspection(item.id)}>Sil</button>
                  </div>
                ))}
                {inspections.length === 0 && <p>Henüz kontrol kaydı eklenmemiş.</p>}
              </div>
            </>
          )}


          {active === "health" && (
            <>
              <div className="module-heading">
                <div>
                  <h2>Sağlık ve Varroa</h2>
                  <p>Kolonilerde yapılan varroa, hastalık ve tedavi uygulamalarını takip edin.</p>
                </div>
                <button
                  className="apiary-primary-button"
                  onClick={openNewHealth}
                  disabled={colonies.length === 0}
                >
                  + Yeni Sağlık Kaydı
                </button>
              </div>

              {colonies.length === 0 && (
                <div className="panel">
                  <p>Sağlık kaydı ekleyebilmek için önce en az bir koloni oluşturmalısınız.</p>
                </div>
              )}

              {showHealthForm && (
                <div className="apiary-form">
                  <h3>{editingHealth ? "Sağlık Kaydını Düzenle" : "Yeni Sağlık / Varroa Kaydı"}</h3>

                  <label>Koloni</label>
                  <select
                    value={healthForm.colony_id}
                    onChange={(e) => setHealthForm({ ...healthForm, colony_id: e.target.value })}
                  >
                    <option value="">Koloni seçin</option>
                    {colonies.map((c) => (
                      <option key={c.id} value={c.id}>{c.colony_code}</option>
                    ))}
                  </select>

                  <label>Uygulama Tarihi</label>
                  <input
                    type="date"
                    value={healthForm.applied_at}
                    onChange={(e) => setHealthForm({ ...healthForm, applied_at: e.target.value })}
                  />

                  <label>Kayıt Kategorisi</label>
                  <select
                    value={healthForm.category}
                    onChange={(e) => setHealthForm({ ...healthForm, category: e.target.value })}
                  >
                    <option value="varroa">Varroa Mücadelesi</option>
                    <option value="disease">Hastalık</option>
                    <option value="treatment">Tedavi / İlaçlama</option>
                    <option value="other">Diğer</option>
                  </select>

                  <label>Ürün / İlaç Adı</label>
                  <input
                    value={healthForm.product_name}
                    onChange={(e) => setHealthForm({ ...healthForm, product_name: e.target.value })}
                    placeholder="Ürün veya ilaç adı"
                  />

                  <label>Etken Madde</label>
                  <input
                    value={healthForm.active_ingredient}
                    onChange={(e) => setHealthForm({ ...healthForm, active_ingredient: e.target.value })}
                    placeholder="Örn. Oksalik asit"
                  />

                  <label>Doz / Miktar</label>
                  <input
                    value={healthForm.dosage}
                    onChange={(e) => setHealthForm({ ...healthForm, dosage: e.target.value })}
                    placeholder="Uygulanan doz veya miktar"
                  />

                  <label>Uygulama Yöntemi</label>
                  <input
                    value={healthForm.method}
                    onChange={(e) => setHealthForm({ ...healthForm, method: e.target.value })}
                    placeholder="Örn. Damlatma, buharlaştırma"
                  />

                  <label>Uygulama Nedeni / Gözlem</label>
                  <textarea
                    value={healthForm.reason}
                    onChange={(e) => setHealthForm({ ...healthForm, reason: e.target.value })}
                    placeholder="Uygulamanın nedeni veya gözlenen belirti"
                  />

                  <label>Bal Hasadı İçin Bekleme Bitiş Tarihi</label>
                  <input
                    type="date"
                    value={healthForm.withdrawal_until}
                    onChange={(e) => setHealthForm({ ...healthForm, withdrawal_until: e.target.value })}
                  />

                  <label>Uygulama Sonucu</label>
                  <textarea
                    value={healthForm.result}
                    onChange={(e) => setHealthForm({ ...healthForm, result: e.target.value })}
                    placeholder="Uygulama sonrası gözlemler"
                  />

                  <label>Notlar</label>
                  <textarea
                    value={healthForm.notes}
                    onChange={(e) => setHealthForm({ ...healthForm, notes: e.target.value })}
                    placeholder="Ek bilgiler"
                  />

                  <button className="apiary-primary-button" onClick={saveHealth}>Sağlık Kaydını Kaydet</button>
                  <button
                    className="back-button"
                    onClick={() => {
                      setShowHealthForm(false);
                      setEditingHealth(null);
                      setHealthForm(emptyHealthRecord);
                    }}
                  >
                    Vazgeç
                  </button>
                </div>
              )}

              <div className="apiary-grid">
                {healthRecords.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>
                      {colonies.find((c) => c.id === item.colony_id)?.colony_code || "Koloni"}
                      {" — "}
                      {item.applied_at}
                    </h3>
                    <p>
                      Kategori: {
                        item.category === "varroa" ? "Varroa Mücadelesi" :
                        item.category === "disease" ? "Hastalık" :
                        item.category === "treatment" ? "Tedavi / İlaçlama" :
                        item.category === "other" ? "Diğer" : item.category
                      }
                    </p>
                    <p>Ürün / İlaç: {item.product_name || "-"}</p>
                    <p>Etken madde: {item.active_ingredient || "-"}</p>
                    <p>Doz / Miktar: {item.dosage || "-"}</p>
                    <p>Uygulama yöntemi: {item.method || "-"}</p>
                    <p>Neden / Gözlem: {item.reason || "-"}</p>
                    <p>Bekleme bitiş tarihi: {item.withdrawal_until || "-"}</p>
                    <p>Sonuç: {item.result || "-"}</p>
                    <p>Notlar: {item.notes || "-"}</p>
                    <button onClick={() => openEditHealth(item)}>Düzenle</button>
                    <button onClick={() => deleteHealth(item.id)}>Sil</button>
                  </div>
                ))}
                {healthRecords.length === 0 && (
                  <p>Henüz sağlık veya varroa kaydı eklenmemiş.</p>
                )}
              </div>
            </>
          )}

           {active === "feeding" && (
            <>
              <div className="module-heading">
                <div>
                  <h2>Besleme Yönetimi</h2>
                  <p>Kolonilerin şurup, kek ve diğer besleme kayıtlarını takip edin.</p>
                </div>
                <button
                  className="apiary-primary-button"
                  onClick={() => {
                    setFeedingForm({
                      ...emptyFeedingRecord,
                      fed_at: localDateValue(),
                    });
                    setEditingFeeding(null);
                    setShowFeedingForm(true);
                  }}
                  disabled={colonies.length === 0}
                >
                  + Yeni Besleme Kaydı
                </button>
              </div>

              {showFeedingForm && (
                <div className="apiary-form">
                  <h3>{editingFeeding ? "Besleme Kaydını Düzenle" : "Yeni Besleme Kaydı"}</h3>

                  <label>Koloni</label>
                  <select
                    value={feedingForm.colony_id}
                    onChange={(e) => setFeedingForm({ ...feedingForm, colony_id: e.target.value })}
                  >
                    <option value="">Koloni seçin</option>
                    {colonies.map((c) => (
                      <option key={c.id} value={c.id}>{c.colony_code}</option>
                    ))}
                  </select>

                  <label>Besleme Tarihi</label>
                  <input
                    type="date"
                    value={feedingForm.fed_at}
                    onChange={(e) => setFeedingForm({ ...feedingForm, fed_at: e.target.value })}
                  />

                  <label>Besleme Türü</label>
                  <select
                    value={feedingForm.feed_type}
                    onChange={(e) => setFeedingForm({ ...feedingForm, feed_type: e.target.value })}
                  >
                    <option value="syrup">Şurup</option>
                    <option value="fondant">Arı keki</option>
                    <option value="honey">Bal</option>
                    <option value="pollen">Polen / Protein</option>
                    <option value="other">Diğer</option>
                  </select>

                  <label>Ürün / Yem Adı</label>
                  <input
                    value={feedingForm.product_name}
                    onChange={(e) => setFeedingForm({ ...feedingForm, product_name: e.target.value })}
                    placeholder="Örn. Şeker şurubu"
                  />

                  <label>Miktar</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={feedingForm.amount}
                    onChange={(e) => setFeedingForm({ ...feedingForm, amount: e.target.value })}
                    placeholder="Örn. 1"
                  />

                  <label>Birim</label>
                  <select
                    value={feedingForm.unit}
                    onChange={(e) => setFeedingForm({ ...feedingForm, unit: e.target.value })}
                  >
                    <option value="litre">Litre</option>
                    <option value="kg">Kilogram</option>
                    <option value="gram">Gram</option>
                    <option value="adet">Adet</option>
                  </select>

                  <label>Şurup Oranı</label>
                  <input
                    value={feedingForm.syrup_ratio}
                    onChange={(e) => setFeedingForm({ ...feedingForm, syrup_ratio: e.target.value })}
                    placeholder="Örn. 1:1 veya 2:1"
                  />

                  <label>Verilme Yöntemi</label>
                  <input
                    value={feedingForm.method}
                    onChange={(e) => setFeedingForm({ ...feedingForm, method: e.target.value })}
                    placeholder="Örn. Üst yemlik"
                  />

                  <label>Besleme Nedeni</label>
                  <input
                    value={feedingForm.reason}
                    onChange={(e) => setFeedingForm({ ...feedingForm, reason: e.target.value })}
                    placeholder="Örn. Kışlık stok hazırlığı"
                  />

                  <label>Notlar</label>
                  <textarea
                    value={feedingForm.notes}
                    onChange={(e) => setFeedingForm({ ...feedingForm, notes: e.target.value })}
                    placeholder="Ek bilgiler"
                  />

                  <button className="apiary-primary-button" onClick={saveFeeding}>Besleme Kaydını Kaydet</button>
                  <button
                    className="back-button"
                    onClick={() => {
                      setShowFeedingForm(false);
                      setEditingFeeding(null);
                      setFeedingForm(emptyFeedingRecord);
                    }}
                  >
                    Vazgeç
                  </button>
                </div>
              )}

              <div className="apiary-grid">
                {feedingRecords.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>
                      {colonies.find((c) => c.id === item.colony_id)?.colony_code || "Koloni"}
                      {" — "}
                      {item.fed_at}
                    </h3>
                    <p>Besleme türü: {item.feed_type === "syrup" ? "Şurup" : item.feed_type === "fondant" ? "Arı keki" : item.feed_type === "honey" ? "Bal" : item.feed_type === "pollen" ? "Polen / Protein" : "Diğer"}</p>
                    <p>Ürün: {item.product_name || "-"}</p>
                    <p>Miktar: {item.amount ?? "-"} {item.unit || ""}</p>
                    <p>Şurup oranı: {item.syrup_ratio || "-"}</p>
                    <p>Yöntem: {item.method || "-"}</p>
                    <p>Neden: {item.reason || "-"}</p>
                    <p>Notlar: {item.notes || "-"}</p>
                    <button onClick={() => {
                      setFeedingForm({
                        colony_id: item.colony_id,
                        fed_at: item.fed_at,
                        feed_type: item.feed_type,
                        product_name: item.product_name || "",
                        amount: item.amount?.toString() || "",
                        unit: item.unit || "litre",
                        syrup_ratio: item.syrup_ratio || "",
                        method: item.method || "",
                        reason: item.reason || "",
                        notes: item.notes || "",
                      });
                      setEditingFeeding(item.id);
                      setShowFeedingForm(true);
                    }}>Düzenle</button>
                    <button onClick={() => deleteFeeding(item.id)}>Sil</button>
                  </div>
                ))}
                {feedingRecords.length === 0 && (
                  <p>Henüz besleme kaydı eklenmemiş.</p>
                )}
              </div>
            </>
          )}

          {active === "harvest" && (
            <>
              <div className="module-heading">
                <div>
                  <h2>Bal Hasadı</h2>
                  <p>Hasat miktarlarını, bal türlerini ve nem oranlarını takip edin.</p>
                </div>
                <button
                  className="apiary-primary-button"
                  onClick={() => {
                    setHarvestForm({
                      ...emptyHarvestRecord,
                      harvested_at: localDateValue(),
                    });
                    setEditingHarvest(null);
                    setShowHarvestForm(true);
                  }}
                >
                  + Yeni Hasat Kaydı
                </button>
              </div>

              {showHarvestForm && (
                <div className="apiary-form">
                  <h3>{editingHarvest ? "Hasat Kaydını Düzenle" : "Yeni Hasat Kaydı"}</h3>

                  <label>Arılık *</label>
                  <select
                    value={harvestForm.apiary_id}
                    onChange={(e) =>
                      setHarvestForm({
                        ...harvestForm,
                        apiary_id: e.target.value,
                        colony_id: "",
                      })
                    }
                  >
                    <option value="">Arılık seçin</option>
                    {apiaries.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>

                  <label>Koloni (isteğe bağlı)</label>
                  <select
                    value={harvestForm.colony_id}
                    onChange={(e) => setHarvestForm({ ...harvestForm, colony_id: e.target.value })}
                  >
                    <option value="">Koloni seçin</option>
                    {colonies
                      .filter((item) => item.apiary_id === harvestForm.apiary_id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.colony_code}
                        </option>
                      ))}
                  </select>

                  <label>Hasat Tarihi *</label>
                  <input
                    type="date"
                    value={harvestForm.harvested_at}
                    onChange={(e) => setHarvestForm({ ...harvestForm, harvested_at: e.target.value })}
                  />

                  <label>Bal Türü</label>
                  <select
                    value={harvestForm.honey_type}
                    onChange={(e) => setHarvestForm({ ...harvestForm, honey_type: e.target.value })}
                  >
                    <option value="süzme">Süzme Bal</option>
                    <option value="petek">Petek Bal</option>
                    <option value="karakovan">Karakovan Balı</option>
                    <option value="diğer">Diğer</option>
                  </select>

                  <label>Miktar (kg) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={harvestForm.amount_kg}
                    onChange={(e) => setHarvestForm({ ...harvestForm, amount_kg: e.target.value })}
                  />

                  <label>Nem Oranı (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={harvestForm.moisture_percent}
                    onChange={(e) => setHarvestForm({ ...harvestForm, moisture_percent: e.target.value })}
                  />

                  <label>Notlar</label>
                  <textarea
                    value={harvestForm.notes}
                    onChange={(e) => setHarvestForm({ ...harvestForm, notes: e.target.value })}
                  />

                  <button onClick={saveHarvest}>Kaydet</button>
                  <button onClick={() => {
                    setShowHarvestForm(false);
                    setHarvestForm(emptyHarvestRecord);
                    setEditingHarvest(null);
                  }}>İptal</button>
                </div>
              )}

              <div className="apiary-card-list">
                {harvestRecords.map((item) => (
                  <div className="apiary-card" key={item.id}>
                    <h3>{item.amount_kg} kg - {item.honey_type}</h3>
                    <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
                    <p>Koloni: {colonies.find((c) => c.id === item.colony_id)?.colony_code || "-"}</p>
                    <p>Hasat tarihi: {item.harvested_at}</p>
                    <p>Nem oranı: {item.moisture_percent ?? "-"}%</p>
                    <p>Notlar: {item.notes || "-"}</p>

                    <button onClick={() => {
                      setHarvestForm({
                        apiary_id: item.apiary_id,
                        colony_id: item.colony_id || "",
                        harvested_at: item.harvested_at,
                        honey_type: item.honey_type,
                        amount_kg: item.amount_kg.toString(),
                        moisture_percent: item.moisture_percent?.toString() || "",
                        notes: item.notes || "",
                      });
                      setEditingHarvest(item.id);
                      setShowHarvestForm(true);
                    }}>Düzenle</button>

                    <button onClick={() => deleteHarvest(item.id)}>Sil</button>
                  </div>
                ))}

                {harvestRecords.length === 0 && (
                  <p>Henüz bal hasadı kaydı eklenmemiş.</p>
                )}
              </div>
            </>
          )}
          {active === "inventory" && (
  <>
    <div className="module-heading">
      <div>
        <h2>Envanter</h2>
        <p>Arıcılık malzemelerini ve stok durumunu takip edin.</p>
      </div>
      <button className="apiary-primary-button" onClick={openNewInventoryItem}>
        + Malzeme Ekle
      </button>
    </div>

    {showInventoryForm && (
      <div className="apiary-form">
        <h3>{editingInventory ? "Malzemeyi Düzenle" : "Yeni Malzeme"}</h3>

        <label>Malzeme adı</label>
        <input
          value={inventoryForm.name}
          onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })}
          placeholder="Örn. Temel petek"
        />

        <label>Kategori</label>
        <select
          value={inventoryForm.category}
          onChange={(e) => setInventoryForm({ ...inventoryForm, category: e.target.value })}
        >
          <option>Kovan</option>
          <option>Kovan ekipmanı</option>
          <option>Çerçeve ve petek</option>
          <option>Arıcılık aletleri</option>
          <option>Besleme</option>
          <option>Sağlık/Varroa</option>
          <option>Koruyucu kıyafet</option>
          <option>Diğer</option>
        </select>

        <label>Miktar</label>
        <input type="number" min="0" step="0.01" value={inventoryForm.quantity}
          onChange={(e) => setInventoryForm({ ...inventoryForm, quantity: e.target.value })} />

        <label>Birim</label>
        <select value={inventoryForm.unit}
          onChange={(e) => setInventoryForm({ ...inventoryForm, unit: e.target.value })}>
          <option>adet</option>
          <option>kg</option>
          <option>gram</option>
          <option>litre</option>
          <option>ml</option>
          <option>paket</option>
          <option>kutu</option>
          <option>rulo</option>
        </select>

        <label>Minimum stok miktarı</label>
        <input type="number" min="0" step="0.01" value={inventoryForm.minimum_quantity}
          onChange={(e) => setInventoryForm({ ...inventoryForm, minimum_quantity: e.target.value })} />

        <label>Birim maliyet (TL)</label>
        <input type="number" min="0" step="0.01" value={inventoryForm.unit_cost}
          onChange={(e) => setInventoryForm({ ...inventoryForm, unit_cost: e.target.value })} />

        <label>Tedarikçi</label>
        <input value={inventoryForm.supplier}
          onChange={(e) => setInventoryForm({ ...inventoryForm, supplier: e.target.value })} />

        <label>Alış tarihi</label>
        <input type="date" value={inventoryForm.purchased_at}
          onChange={(e) => setInventoryForm({ ...inventoryForm, purchased_at: e.target.value })} />

        <label>Notlar</label>
        <textarea value={inventoryForm.notes}
          onChange={(e) => setInventoryForm({ ...inventoryForm, notes: e.target.value })} />

        <button className="apiary-primary-button" onClick={saveInventoryItem}>Kaydet</button>
        <button className="back-button" onClick={() => {
          setShowInventoryForm(false);
          setEditingInventory(null);
          setInventoryForm(emptyInventoryItem);
        }}>Vazgeç</button>
      </div>
    )}

     <div className="apiary-grid">
      {inventoryItems.map((item) => (
        <div className="apiary-card" key={item.id}>
          <h3>{item.name}</h3>
          <p>Kategori: {item.category}</p>
          <p>Stok: {item.quantity} {item.unit}</p>
          <p>Minimum stok: {item.minimum_quantity} {item.unit}</p>

          {item.minimum_quantity > 0 && item.quantity <= item.minimum_quantity && (
            <p style={{ color: "#dc2626", fontWeight: "bold" }}>
              Stok az! Malzeme takviyesi gerekli.
            </p>
          )}

          <p>Birim maliyet: {item.unit_cost ?? "-"} TL</p>
          <p>Tedarikçi: {item.supplier || "-"}</p>
          <p>Alış tarihi: {item.purchased_at || "-"}</p>
          <p>Not: {item.notes || "-"}</p>

          <button onClick={() => openEditInventoryItem(item)}>Düzenle</button>
          <button onClick={() => deleteInventoryItem(item.id)}>Sil</button>
        </div>
      ))}

      {inventoryItems.length === 0 && (
        <p>Henüz envanter kaydı eklenmemiş.</p>
      )}
    </div>
  </>
)}
          {active === "orders" && (
  <>
    <div className="module-heading">
      <div>
        <h2>Müşteriler ve Siparişler</h2>
        <p>Müşteri bilgilerini ve teslimat adreslerini yönetin.</p>
      </div>
      <button className="apiary-primary-button" onClick={openNewCustomer}>
        + Müşteri Ekle
      </button>
    </div>

    {showCustomerForm && (
      <div className="apiary-form">
        <h3>{editingCustomer ? "Müşteriyi Düzenle" : "Yeni Müşteri"}</h3>

        <label>Ad Soyad</label>
        <input value={customerForm.full_name}
          onChange={(e) => setCustomerForm({ ...customerForm, full_name: e.target.value })} />

        <label>Telefon</label>
        <input value={customerForm.phone}
          onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })} />

        <label>İl</label>
        <input value={customerForm.province}
          onChange={(e) => setCustomerForm({ ...customerForm, province: e.target.value })} />

        <label>İlçe</label>
        <input value={customerForm.district}
          onChange={(e) => setCustomerForm({ ...customerForm, district: e.target.value })} />

        <label>Semt</label>
        <input value={customerForm.semt}
          onChange={(e) => setCustomerForm({ ...customerForm, semt: e.target.value })} />

        <label>Mahalle</label>
        <input value={customerForm.neighborhood}
          onChange={(e) => setCustomerForm({ ...customerForm, neighborhood: e.target.value })} />

        <label>Açık Adres</label>
        <textarea value={customerForm.address}
          onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} />

        <label>Notlar</label>
        <textarea value={customerForm.notes}
          onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })} />

        <button className="apiary-primary-button" onClick={saveCustomer}>Kaydet</button>
        <button className="back-button" onClick={() => {
          setShowCustomerForm(false);
          setEditingCustomer(null);
          setCustomerForm(emptyCustomerForm);
        }}>Vazgeç</button>
      </div>
    )}

    <div className="apiary-grid">
      {customers.map((item) => (
        <div className="apiary-card" key={item.id}>
          <h3>{item.full_name}</h3>
          <p>Telefon: {item.phone || "-"}</p>
          <p>İl: {item.province || "-"}</p>
          <p>İlçe: {item.district || "-"}</p>
          <p>Semt: {item.semt || "-"}</p>
          <p>Mahalle: {item.neighborhood || "-"}</p>
          <p>Adres: {item.address || "-"}</p>
          <p>Not: {item.notes || "-"}</p>
          <button onClick={() => openEditCustomer(item)}>Düzenle</button>
          <button onClick={() => deleteCustomer(item.id)}>Sil</button>
        </div>
      ))}

      {customers.length === 0 && (
        <p>Henüz müşteri kaydı eklenmemiş.</p>
      )}
    </div>
  </>
)}

{active === "orders" && (
  <>
    <div className="module-heading">
      <div>
        <h2>Sipariş Yönetimi</h2>
        <p>Müşteri siparişlerini, ürünleri ve teslimatları takip edin.</p>
      </div>
      <button className="apiary-primary-button" onClick={openNewOrder}>
        + Yeni Sipariş
      </button>
    </div>

    {showOrderForm && (
      <div className="apiary-form">
        <h3>{editingOrder ? "Siparişi Düzenle" : "Yeni Sipariş"}</h3>

        <label>Müşteri</label>
        <select
          value={orderForm.customer_id}
          onChange={(e) => setOrderForm({ ...orderForm, customer_id: e.target.value })}
        >
          <option value="">Müşteri seçin</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.full_name}</option>
          ))}
        </select>

        <label>Sipariş Tarihi</label>
        <input type="date" value={orderForm.order_date}
          onChange={(e) => setOrderForm({ ...orderForm, order_date: e.target.value })} />

        <label>Teslimat Tarihi</label>
        <input type="date" value={orderForm.delivery_date}
          onChange={(e) => setOrderForm({ ...orderForm, delivery_date: e.target.value })} />

        <h3>Sipariş Ürünleri</h3>

        <label>Ürün Adı</label>
        <input value={orderItemForm.product_name}
          onChange={(e) => setOrderItemForm({ ...orderItemForm, product_name: e.target.value })} />

        <label>Miktar</label>
        <input type="number" min="0.01" step="0.01"
          value={orderItemForm.quantity}
          onChange={(e) => setOrderItemForm({ ...orderItemForm, quantity: e.target.value })} />

        <label>Birim</label>
        <select value={orderItemForm.unit}
          onChange={(e) => setOrderItemForm({ ...orderItemForm, unit: e.target.value })}>
          <option value="kg">kg</option>
          <option value="adet">Adet</option>
          <option value="kavanoz">Kavanoz</option>
          <option value="gram">Gram</option>
          <option value="litre">Litre</option>
        </select>

        <label>Birim Fiyat (TL)</label>
        <input type="number" min="0" step="0.01"
          value={orderItemForm.unit_price}
          onChange={(e) => setOrderItemForm({ ...orderItemForm, unit_price: e.target.value })} />

        <label>Ürün Notu</label>
        <input value={orderItemForm.notes}
          onChange={(e) => setOrderItemForm({ ...orderItemForm, notes: e.target.value })} />

        <button type="button" onClick={addOrderItem}>
          + Ürünü Siparişe Ekle
        </button>

        {orderItemDrafts.map((item, index) => (
          <div className="apiary-card" key={index}>
            <p><strong>{item.product_name}</strong></p>
            <p>{item.quantity} {item.unit} × {item.unit_price} TL</p>
            <p>Ara toplam: {(item.quantity * item.unit_price).toLocaleString("tr-TR")} TL</p>
            <button type="button" onClick={() => removeOrderItem(index)}>Ürünü Kaldır</button>
          </div>
        ))}

        <h3>
          Toplam: {orderItemDrafts.reduce(
            (sum, item) => sum + item.quantity * item.unit_price, 0
          ).toLocaleString("tr-TR")} TL
        </h3>

        <label>Sipariş Durumu</label>
        <select value={orderForm.status}
          onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value })}>
          <option>Beklemede</option>
          <option>Onaylandı</option>
          <option>Hazırlanıyor</option>
          <option>Tamamlandı</option>
          <option>İptal</option>
        </select>

        <label>Ödeme Durumu</label>
        <select value={orderForm.payment_status}
          onChange={(e) => setOrderForm({ ...orderForm, payment_status: e.target.value })}>
          <option>Ödenmedi</option>
          <option>Kısmi Ödendi</option>
          <option>Ödendi</option>
        </select>

        <label>Teslimat Durumu</label>
        <select value={orderForm.delivery_status}
          onChange={(e) => setOrderForm({ ...orderForm, delivery_status: e.target.value })}>
          <option>Bekliyor</option>
          <option>Hazırlanıyor</option>
          <option>Yola Çıktı</option>
          <option>Teslim Edildi</option>
        </select>

        <label>Sipariş Notları</label>
        <textarea value={orderForm.notes}
          onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })} />

        <button className="apiary-primary-button" onClick={saveOrder}>
          Siparişi Kaydet
        </button>

        <button className="back-button" onClick={() => {
          setShowOrderForm(false);
          setEditingOrder(null);
          setOrderForm(emptyOrderForm);
          setOrderItemDrafts([]);
        }}>
          Vazgeç
        </button>
      </div>
    )}

    <div className="apiary-grid">
      {orders.map((item) => {
        const customer = customers.find((c) => c.id === item.customer_id);
        const products = orderItems.filter((p) => p.order_id === item.id);

        return (
          <div className="apiary-card" key={item.id}>
            <h3>{customer?.full_name || "Müşteri bulunamadı"}</h3>
            <p>Telefon: {customer?.phone || "-"}</p>
            <p>Adres: {customer?.province || ""} {customer?.district || ""} {customer?.neighborhood || ""} {customer?.address || ""}</p>
            <p>Sipariş Tarihi: {item.order_date}</p>
            <p>Teslimat Tarihi: {item.delivery_date || "-"}</p>

            <h4>Ürünler</h4>
            {products.map((product) => (
              <p key={product.id}>
                {product.product_name}: {product.quantity} {product.unit} × {Number(product.unit_price).toLocaleString("tr-TR")} TL
              </p>
            ))}

            <h3>Toplam: {Number(item.total_amount).toLocaleString("tr-TR")} TL</h3>
            <p>Sipariş: {item.status}</p>
            <p>Ödeme: {item.payment_status}</p>
            <p>Teslimat: {item.delivery_status}</p>
            <p>Not: {item.notes || "-"}</p>

            <button onClick={() => openEditOrder(item)}>Düzenle</button>
          </div>
        );
      })}

      {orders.length === 0 && (
        <p>Henüz sipariş kaydı bulunmuyor.</p>
      )}
    </div>
  </>
)}          
          
          {active === "finance" && (
  <>
    <div className="module-heading">
      <div>
        <h2>Finans</h2>
        <p>Arıcılık gelirlerini, giderlerini ve kârlılığı takip edin.</p>
      </div>
      <button className="apiary-primary-button" onClick={openNewFinanceRecord}>
        + Finans Kaydı Ekle
      </button>
    </div>

    <div className="apiary-grid">
      <div className="apiary-card">
        <h3>Toplam Gelir</h3>
        <h2>{financeRecords.filter((r) => r.record_type === "income").reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString("tr-TR")} TL</h2>
      </div>
      <div className="apiary-card">
        <h3>Toplam Gider</h3>
        <h2>{financeRecords.filter((r) => r.record_type === "expense").reduce((sum, r) => sum + Number(r.amount), 0).toLocaleString("tr-TR")} TL</h2>
      </div>
      <div className="apiary-card">
        <h3>Net Bakiye</h3>
        <h2>{(
          financeRecords.filter((r) => r.record_type === "income").reduce((sum, r) => sum + Number(r.amount), 0) -
          financeRecords.filter((r) => r.record_type === "expense").reduce((sum, r) => sum + Number(r.amount), 0)
        ).toLocaleString("tr-TR")} TL</h2>
      </div>
    </div>

    {showFinanceForm && (
      <div className="apiary-form">
        <h3>{editingFinance ? "Finans Kaydını Düzenle" : "Yeni Finans Kaydı"}</h3>

        <label>Kayıt Türü</label>
        <select value={financeForm.record_type}
          onChange={(e) => setFinanceForm({ ...financeForm, record_type: e.target.value })}>
          <option value="income">Gelir</option>
          <option value="expense">Gider</option>
        </select>

        <label>Kategori</label>
        <select value={financeForm.category}
          onChange={(e) => setFinanceForm({ ...financeForm, category: e.target.value })}>
          <option>Bal Satışı</option>
          <option>Arı ve Koloni Satışı</option>
          <option>Arıcılık Malzemesi</option>
          <option>Şeker ve Besleme</option>
          <option>İlaç ve Varroa Mücadelesi</option>
          <option>Kovan ve Ekipman</option>
          <option>Ulaşım</option>
          <option>Diğer</option>
        </select>

        <label>Tutar (TL)</label>
        <input type="number" min="0" step="0.01" value={financeForm.amount}
          onChange={(e) => setFinanceForm({ ...financeForm, amount: e.target.value })} />

        <label>Tarih</label>
        <input type="date" value={financeForm.recorded_at}
          onChange={(e) => setFinanceForm({ ...financeForm, recorded_at: e.target.value })} />

        <label>Arılık</label>
        <select value={financeForm.apiary_id}
          onChange={(e) => setFinanceForm({ ...financeForm, apiary_id: e.target.value })}>
          <option value="">Arılık seçilmedi</option>
          {apiaries.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>

        <label>Koloni</label>
        <select value={financeForm.colony_id}
          onChange={(e) => setFinanceForm({ ...financeForm, colony_id: e.target.value })}>
          <option value="">Koloni seçilmedi</option>
          {colonies.map((c) => <option key={c.id} value={c.id}>{c.colony_code}</option>)}
        </select>

        <label>İşlem yapılan kişi / Firma</label>
        <input value={financeForm.counterparty}
          onChange={(e) => setFinanceForm({ ...financeForm, counterparty: e.target.value })} />

        <label>Ödeme yöntemi</label>
        <input value={financeForm.payment_method}
          onChange={(e) => setFinanceForm({ ...financeForm, payment_method: e.target.value })}
          placeholder="Nakit, havale, kart..." />

        <label>Açıklama</label>
        <textarea value={financeForm.description}
          onChange={(e) => setFinanceForm({ ...financeForm, description: e.target.value })} />

        <button className="apiary-primary-button" onClick={saveFinanceRecord}>Kaydet</button>
        <button className="back-button" onClick={() => {
          setShowFinanceForm(false);
          setEditingFinance(null);
          setFinanceForm(emptyFinanceRecord);
        }}>Vazgeç</button>
      </div>
    )}

    <div className="apiary-grid">
      {financeRecords.map((item) => (
        <div className="apiary-card" key={item.id}>
          <h3>{item.record_type === "income" ? "Gelir" : "Gider"} – {item.category}</h3>
          <h2>{Number(item.amount).toLocaleString("tr-TR")} TL</h2>
          <p>Tarih: {item.recorded_at}</p>
          <p>Arılık: {apiaries.find((a) => a.id === item.apiary_id)?.name || "-"}</p>
          <p>Koloni: {colonies.find((c) => c.id === item.colony_id)?.colony_code || "-"}</p>
          <p>İşlem yapılan kişi / Firma: {item.counterparty || "-"}</p>
          <p>Ödeme yöntemi: {item.payment_method || "-"}</p>
          <p>Açıklama: {item.description || "-"}</p>
          <button onClick={() => openEditFinanceRecord(item)}>Düzenle</button>
          <button onClick={() => deleteFinanceRecord(item.id)}>Sil</button>
        </div>
      ))}

      {financeRecords.length === 0 && (
        <p>Henüz finans kaydı eklenmemiş.</p>
      )}
    </div>
  </>
)}

          {active === "reports" && (
  <>
    <div className="module-heading">
      <div>
        <h2>Arıcılık Raporları</h2>
        <p>İşletmenin üretim, finans ve satış performansı.</p>
        <div className="apiary-form">
  <label>Başlangıç Tarihi</label>
  <input
    type="date"
    value={reportStartDate}
    onChange={(e) => setReportStartDate(e.target.value)}
  />

  <label>Bitiş Tarihi</label>
  <input
    type="date"
    value={reportEndDate}
    onChange={(e) => setReportEndDate(e.target.value)}
  />

  <button
    type="button"
    className="back-button"
    onClick={() => {
      setReportStartDate("");
      setReportEndDate("");
    }}
  >
    Tarih Filtresini Temizle
  </button>
</div>
      </div>
    </div>

   <div className="apiary-grid">
  <div className="apiary-card">
    <h3>Toplam Gelir</h3>
    <h2>
      {reportFinanceRecords
        .filter((r) => r.record_type === "income")
        .reduce((sum, r) => sum + Number(r.amount), 0)
        .toLocaleString("tr-TR")} TL
    </h2>
  </div>

  <div className="apiary-card">
    <h3>Toplam Gider</h3>
    <h2>
      {reportFinanceRecords
        .filter((r) => r.record_type === "expense")
        .reduce((sum, r) => sum + Number(r.amount), 0)
        .toLocaleString("tr-TR")} TL
    </h2>
  </div>

  <div className="apiary-card">
    <h3>Net Kâr / Zarar</h3>
    <h2>
      {(
        reportFinanceRecords
          .filter((r) => r.record_type === "income")
          .reduce((sum, r) => sum + Number(r.amount), 0) -
        reportFinanceRecords
          .filter((r) => r.record_type === "expense")
          .reduce((sum, r) => sum + Number(r.amount), 0)
      ).toLocaleString("tr-TR")} TL
    </h2>
  </div>

  <div className="apiary-card">
    <h3>Toplam Bal Üretimi</h3>
    <h2>
      {reportHarvestRecords
        .reduce((sum, r) => sum + Number(r.amount_kg), 0)
        .toLocaleString("tr-TR")} kg
    </h2>
  </div>

  <div className="apiary-card">
    <h3>Toplam Koloni</h3>
    <h2>{colonies.length}</h2>
  </div>

     <div className="apiary-card">
  <h3>Toplam Sipariş</h3>
  <h2>{reportOrders.length}</h2>
</div>

<div className="apiary-card">
  <h3>Siparişlerin Toplam Tutarı</h3>
  <h2>
    {reportOrders
      .reduce((sum, r) => sum + Number(r.total_amount), 0)
      .toLocaleString("tr-TR")} TL
  </h2>
</div>

<div className="apiary-card">
  <h3>Ödeme Bekleyen Sipariş</h3>
  <h2>{reportOrders.filter((r) => r.payment_status !== "Ödendi").length}</h2>
</div>

<div className="apiary-card">
  <h3>Teslimatı Bekleyen Sipariş</h3>
  <h2>{reportOrders.filter((r) => r.delivery_status !== "Teslim Edildi").length}</h2>
</div>

<div className="apiary-card">
  <h3>Sağlık Uygulaması</h3>
  <h2>{reportHealthRecords.length}</h2>
</div>

<div className="apiary-card">
  <h3>Besleme Kaydı</h3>
  <h2>{reportFeedingRecords.length}</h2>
</div>
     
  <div className="apiary-card">
  <h3>Aylık Gelir - Gider Raporu</h3>

  {Object.entries(monthlyFinanceReport)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, values]) => (
      <div key={month}>
        <h4>
          {new Date(month + "-01").toLocaleDateString("tr-TR", {
            month: "long",
            year: "numeric",
          })}
        </h4>
        <p>Gelir: {values.income.toLocaleString("tr-TR")} TL</p>
        <p>Gider: {values.expense.toLocaleString("tr-TR")} TL</p>
        <p>
          Net: {(values.income - values.expense).toLocaleString("tr-TR")} TL
        </p>
      </div>
    ))}

  {Object.keys(monthlyFinanceReport).length === 0 && (
    <p>Seçilen tarih aralığında finans kaydı bulunmuyor.</p>
  )}
</div>

<div className="apiary-card">
  <h3>Koloni Başına Bal Verimi</h3>

  {colonyYieldReport.map((item) => (
    <div key={item.colonyId}>
      <p>
        <strong>{item.colonyCode}</strong>: {item.totalKg.toLocaleString("tr-TR")} kg
      </p>
    </div>
  ))}

  {colonyYieldReport.length > 0 && (
    <p>
      En yüksek verim: <strong>{colonyYieldReport[0].colonyCode}</strong>
      {" "}({colonyYieldReport[0].totalKg.toLocaleString("tr-TR")} kg)
    </p>
  )}

  {colonyYieldReport.length === 0 && (
    <p>Henüz koloni bazlı hasat kaydı bulunmuyor.</p>
  )}
</div>
</div>
</>
)}
    
         {!["dashboard", "apiaries", "hives", "colonies", "queens", "inspections", "health", "feeding", "harvest", "inventory", "finance", "orders", "reports"].includes(active) && (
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
