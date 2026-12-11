import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import * as XLSX from "xlsx";
import {
  Activity, AlertTriangle, ArrowDownToLine, BarChart3, Boxes, CalendarDays,
  Check, CheckCircle2, ChevronDown, CircleDollarSign, ClipboardList, CloudSun,
  Command, CreditCard, FileSpreadsheet, Flower2, Gauge, HeartPulse, Home,
  LogOut, Menu, Package, Plus, Search, Settings2, ShieldCheck, Sprout,
  Truck, Users, Wallet, Warehouse, X
} from "lucide-react";
import { supabase } from "./supabase";

type RowData = Record<string, any>;
type Field = { key: string; label: string; type?: "text"|"number"|"date"|"datetime-local"|"select"|"textarea"|"boolean"; required?: boolean; options?: string[]; relation?: "apiaries"|"hives"|"colonies"|"customers"; placeholder?: string; };
type ModuleConfig = { title: string; singular: string; description: string; table: string; columns: {key:string;label:string;format?:(v:any,r:RowData)=>string}[]; fields: Field[]; sort: string; };
type OrderLine = { product_name: string; quantity: string; unit: string; unit_price: string; notes: string; };
type OrderFormState = { customer_id: string; order_date: string; delivery_date: string; notes: string; };

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
};
const money = (v: number) => new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:2}).format(Number(v||0));
const number = (v: any) => Number(v||0).toLocaleString("tr-TR",{maximumFractionDigits:2});
const dateText = (v: any) => v ? new Date(v).toLocaleDateString("tr-TR") : "—";
const dateTimeLocal = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
const titleCase = (v:string) => v.replace(/_/g," ").replace(/\b\w/g,(c: string)=>c.toLocaleUpperCase("tr-TR"));

const modules: Record<string,ModuleConfig> = {
  apiaries:{title:"Arılıklar",singular:"Arılık",description:"Arılık konumları, rakım ve bitki örtüsü kayıtları.",table:"apiaries",sort:"created_at",columns:[{key:"name",label:"Arılık"},{key:"location",label:"Konum"},{key:"altitude_m",label:"Rakım",format:v=>v?number(v)+" m":"—"},{key:"flora",label:"Flora"}],fields:[{key:"name",label:"Arılık adı",required:true},{key:"location",label:"Konum / mevki",placeholder:"Yazıcık, Niksar, Tokat"},{key:"altitude_m",label:"Rakım (m)",type:"number"},{key:"flora",label:"Flora"},{key:"notes",label:"Notlar",type:"textarea"}]},
  hives:{title:"Kovanlar",singular:"Kovan",description:"Fiziksel kovan envanteri ve bağlı arılıklar.",table:"hives",sort:"hive_number",columns:[{key:"hive_number",label:"Kovan no"},{key:"apiary_id",label:"Arılık",format:(v,r)=>r.apiary?.name||"—"},{key:"hive_type",label:"Tip"},{key:"brand",label:"Marka"},{key:"status",label:"Durum"}],fields:[{key:"apiary_id",label:"Arılık",type:"select",relation:"apiaries",required:true},{key:"hive_number",label:"Kovan numarası",required:true},{key:"hive_type",label:"Kovan tipi",type:"select",options:["Langstroth","Dadant","Ruşet","Diğer"]},{key:"brand",label:"Marka / malzeme"},{key:"status",label:"Durum",type:"select",options:["Aktif","Boş","Bakımda","Pasif"],required:true},{key:"installed_at",label:"Edinme tarihi",type:"date"},{key:"notes",label:"Notlar",type:"textarea"}]},
  colonies:{title:"Koloniler",singular:"Koloni",description:"Koloni gücü, konum, soy ilişkileri ve gelişim takibi.",table:"colonies",sort:"created_at",columns:[{key:"colony_code",label:"Koloni"},{key:"apiary_id",label:"Arılık",format:(v,r)=>r.apiary?.name||"—"},{key:"hive_id",label:"Kovan",format:(v,r)=>r.hive?.hive_number||"—"},{key:"strength",label:"Güç"},{key:"bee_frames",label:"Arılı çerçeve",format:number},{key:"brood_frames",label:"Yavru çerçeve",format:number},{key:"status",label:"Durum"}],fields:[{key:"apiary_id",label:"Arılık",type:"select",relation:"apiaries",required:true},{key:"hive_id",label:"Kovan",type:"select",relation:"hives"},{key:"parent_colony_id",label:"Ana koloni / kaynak",type:"select",relation:"colonies"},{key:"colony_code",label:"Koloni kodu",required:true},{key:"status",label:"Durum",type:"select",options:["Aktif","Ana arısız","Bölündü","Birleştirildi","Kaybedildi"],required:true},{key:"strength",label:"Güç (1–5)",type:"number"},{key:"bee_frames",label:"Arılı çerçeve",type:"number"},{key:"brood_frames",label:"Yavru çerçeve",type:"number"},{key:"started_at",label:"Başlangıç tarihi",type:"date"},{key:"origin",label:"Kaynak / ırk"},{key:"notes",label:"Notlar",type:"textarea"}]},
  queens:{title:"Ana Arılar",singular:"Ana arı",description:"Ana arı yaşı, ırkı, işaret rengi ve koloni geçmişi.",table:"queens",sort:"created_at",columns:[{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"—"},{key:"breed",label:"Irk"},{key:"birth_year",label:"Doğum yılı"},{key:"marking",label:"İşaret"},{key:"status",label:"Durum"}],fields:[{key:"colony_id",label:"Koloni",type:"select",relation:"colonies",required:true},{key:"breed",label:"Irk"},{key:"marking",label:"İşaret rengi / no"},{key:"birth_year",label:"Doğum yılı",type:"number"},{key:"source",label:"Kaynak"},{key:"introduced_on",label:"Koloniye veriliş",type:"date"},{key:"status",label:"Durum",type:"select",options:["Aktif","Değiştirildi","Kayıp","Satıldı"],required:true},{key:"notes",label:"Notlar",type:"textarea"}]},
  inspections:{title:"Koloni Kontrolleri",singular:"Kontrol kaydı",description:"Ana arı, yumurta, yavru, çerçeve ve saha gözlemleri.",table:"inspections",sort:"inspected_at",columns:[{key:"inspected_at",label:"Tarih",format:dateText},{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"—"},{key:"queen_seen",label:"Ana arı",format:v=>v===true?"Görüldü":v===false?"Görülmedi":"—"},{key:"bee_frames",label:"Arılı"},{key:"brood_frames",label:"Yavru"},{key:"temperament",label:"Mizaç"}],fields:[{key:"colony_id",label:"Koloni",type:"select",relation:"colonies",required:true},{key:"inspected_at",label:"Kontrol zamanı",type:"datetime-local",required:true},{key:"queen_seen",label:"Ana arı görüldü",type:"boolean"},{key:"eggs_seen",label:"Yumurta görüldü",type:"boolean"},{key:"larvae_seen",label:"Larva görüldü",type:"boolean"},{key:"capped_brood_seen",label:"Kapalı yavru görüldü",type:"boolean"},{key:"bee_frames",label:"Arılı çerçeve",type:"number"},{key:"brood_frames",label:"Yavru çerçeve",type:"number"},{key:"honey_frames",label:"Ballı çerçeve",type:"number"},{key:"pollen_frames",label:"Polenli çerçeve",type:"number"},{key:"temperament",label:"Mizaç",type:"select",options:["Sakin","Orta","Hırçın"]},{key:"weather",label:"Hava koşulları"},{key:"notes",label:"Gözlem / yapılacaklar",type:"textarea"}]},
  health_records:{title:"Sağlık & Varroa",singular:"Sağlık kaydı",description:"Varroa ölçümleri, uygulamalar, etken madde ve bekleme süreleri.",table:"health_records",sort:"applied_at",columns:[{key:"applied_at",label:"Tarih",format:dateText},{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"—"},{key:"category",label:"Kayıt türü"},{key:"product_name",label:"Ürün"},{key:"dosage",label:"Doz"},{key:"withdrawal_until",label:"Bal hasadı bekleme",format:dateText}],fields:[{key:"colony_id",label:"Koloni",type:"select",relation:"colonies",required:true},{key:"applied_at",label:"Uygulama / ölçüm tarihi",type:"date",required:true},{key:"category",label:"Kayıt türü",type:"select",options:["Varroa ölçümü","Varroa mücadelesi","Hastalık","İlaçlama","Diğer"],required:true},{key:"product_name",label:"Ürün adı"},{key:"active_ingredient",label:"Etken madde"},{key:"dosage",label:"Doz"},{key:"method",label:"Uygulama yöntemi"},{key:"reason",label:"Amaç / gerekçe"},{key:"withdrawal_until",label:"Hasat bekleme sonu",type:"date"},{key:"result",label:"Sonuç"},{key:"notes",label:"Notlar",type:"textarea"}]},
  feeding_records:{title:"Besleme",singular:"Besleme kaydı",description:"Şurup, kek ve diğer beslemelerin koloni bazında takibi.",table:"feeding_records",sort:"fed_at",columns:[{key:"fed_at",label:"Tarih",format:dateText},{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"—"},{key:"feed_type",label:"Besleme türü"},{key:"product_name",label:"Ürün"},{key:"amount",label:"Miktar",format:(v,r)=>number(v)+" "+(r.unit||"")}],fields:[{key:"colony_id",label:"Koloni",type:"select",relation:"colonies",required:true},{key:"fed_at",label:"Besleme tarihi",type:"date",required:true},{key:"feed_type",label:"Besleme türü",type:"select",options:["Şurup","Fondan kek","Protein keki","Polen","Diğer"],required:true},{key:"product_name",label:"Ürün"},{key:"amount",label:"Miktar",type:"number"},{key:"unit",label:"Birim",type:"select",options:["kg","L","adet","g"]},{key:"syrup_ratio",label:"Şurup oranı"},{key:"method",label:"Yöntem"},{key:"reason",label:"Amaç"},{key:"notes",label:"Notlar",type:"textarea"}]},
  harvest_records:{title:"Bal Hasadı",singular:"Hasat kaydı",description:"Arılık ve koloni bazında hasat miktarı ve nem oranı.",table:"harvest_records",sort:"harvested_at",columns:[{key:"harvested_at",label:"Hasat tarihi",format:dateText},{key:"apiary_id",label:"Arılık",format:(v,r)=>r.apiary?.name||"—"},{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"Toplu hasat"},{key:"honey_type",label:"Bal türü"},{key:"amount_kg",label:"Miktar",format:v=>number(v)+" kg"},{key:"moisture_percent",label:"Nem",format:v=>v==null?"—":"%"+number(v)}],fields:[{key:"apiary_id",label:"Arılık",type:"select",relation:"apiaries",required:true},{key:"colony_id",label:"Koloni (isteğe bağlı)",type:"select",relation:"colonies"},{key:"harvested_at",label:"Hasat tarihi",type:"date",required:true},{key:"honey_type",label:"Bal türü / stok ürün adı",required:true},{key:"amount_kg",label:"Miktar (kg)",type:"number",required:true},{key:"moisture_percent",label:"Nem (%)",type:"number"},{key:"notes",label:"Notlar",type:"textarea"}]},
  colony_events:{title:"Koloni Geçmişi",singular:"Koloni olayı",description:"Bölme, birleştirme, ana arı değişimi ve koloni hareketleri.",table:"colony_events",sort:"event_date",columns:[{key:"event_date",label:"Tarih",format:dateText},{key:"colony_id",label:"Koloni",format:(v,r)=>r.colony?.colony_code||"—"},{key:"event_type",label:"Olay"},{key:"related_colony_id",label:"İlişkili koloni",format:(v,r)=>r.related?.colony_code||"—"},{key:"notes",label:"Açıklama"}],fields:[{key:"colony_id",label:"Koloni",type:"select",relation:"colonies",required:true},{key:"related_colony_id",label:"İlişkili koloni",type:"select",relation:"colonies"},{key:"event_type",label:"Olay türü",type:"select",options:["Bölme","Birleştirme","Ana arı değişimi","Ana arı kaybı","Arılık değişimi","Oğul","Kayıp","Diğer"],required:true},{key:"event_date",label:"Tarih",type:"datetime-local",required:true},{key:"details",label:"Detay",type:"textarea"},{key:"notes",label:"Notlar",type:"textarea"}]},
  inventory_items:{title:"Envanter & Bal Stoğu",singular:"Stok kartı",description:"Bal ürünleri, arıcılık malzemeleri, kritik stok ve maliyetler.",table:"inventory_items",sort:"name",columns:[{key:"name",label:"Ürün"},{key:"category",label:"Kategori"},{key:"quantity",label:"Mevcut",format:(v,r)=>number(v)+" "+r.unit},{key:"minimum_quantity",label:"Kritik seviye",format:(v,r)=>number(v)+" "+r.unit},{key:"unit_cost",label:"Birim maliyet",format:v=>v==null?"—":money(v)}],fields:[{key:"name",label:"Ürün adı",required:true},{key:"category",label:"Kategori",type:"select",options:["Bal Stoğu","Arıcılık Malzemesi","Ambalaj","Yem / Besleme","İlaç / Sağlık","Diğer"],required:true},{key:"quantity",label:"Miktar",type:"number",required:true},{key:"unit",label:"Birim",type:"select",options:["kg","adet","L","g","paket"],required:true},{key:"minimum_quantity",label:"Minimum stok",type:"number",required:true},{key:"unit_cost",label:"Birim maliyet (TL)",type:"number"},{key:"supplier",label:"Tedarikçi"},{key:"purchased_at",label:"Alış tarihi",type:"date"},{key:"notes",label:"Notlar",type:"textarea"}]},
  finance_records:{title:"Gelir & Gider",singular:"Finans kaydı",description:"İşletme gelirleri, giderleri ve sipariş tahsilatları.",table:"finance_records",sort:"recorded_at",columns:[{key:"recorded_at",label:"Tarih",format:dateText},{key:"record_type",label:"Tür",format:v=>v==="income"?"Gelir":"Gider"},{key:"category",label:"Kategori"},{key:"description",label:"Açıklama"},{key:"counterparty",label:"Cari"},{key:"amount",label:"Tutar",format:money}],fields:[{key:"record_type",label:"Kayıt türü",type:"select",options:["income","expense"],required:true},{key:"category",label:"Kategori",type:"select",options:["Bal Satışı","Arı / Koloni Satışı","Kovan / Ekipman","Yem / Besleme","İlaç / Sağlık","Nakliye","Ambalaj","Diğer"],required:true},{key:"amount",label:"Tutar (TL)",type:"number",required:true},{key:"recorded_at",label:"Tarih",type:"date",required:true},{key:"apiary_id",label:"Arılık",type:"select",relation:"apiaries"},{key:"colony_id",label:"Koloni",type:"select",relation:"colonies"},{key:"description",label:"Açıklama"},{key:"counterparty",label:"Cari / kişi"},{key:"payment_method",label:"Ödeme yöntemi"}]},
  customers:{title:"Müşteriler",singular:"Müşteri",description:"Müşteri iletişim bilgileri ve teslimat bölgeleri.",table:"customers",sort:"full_name",columns:[{key:"full_name",label:"Müşteri"},{key:"phone",label:"Telefon"},{key:"district",label:"İlçe"},{key:"semt",label:"Semt"},{key:"neighborhood",label:"Mahalle"},{key:"address",label:"Adres"}],fields:[{key:"full_name",label:"Ad soyad",required:true},{key:"phone",label:"Telefon"},{key:"province",label:"İl"},{key:"district",label:"İlçe"},{key:"semt",label:"Semt"},{key:"neighborhood",label:"Mahalle"},{key:"address",label:"Açık adres",type:"textarea"},{key:"notes",label:"Notlar",type:"textarea"}]}
};

const menu = [
  {id:"dashboard",label:"Genel Bakış",icon:Home},
  {id:"apiaries",label:"Arılıklar",icon:Warehouse},
  {id:"hives",label:"Kovanlar",icon:Boxes},
  {id:"colonies",label:"Koloniler",icon:Sprout},
  {id:"queens",label:"Ana Arılar",icon:Flower2},
  {id:"inspections",label:"Koloni Kontrolleri",icon:ClipboardList},
  {id:"health_records",label:"Sağlık & Varroa",icon:HeartPulse},
  {id:"feeding_records",label:"Besleme",icon:Activity},
  {id:"harvest_records",label:"Bal Hasadı",icon:Package},
  {id:"colony_events",label:"Koloni Geçmişi",icon:Command},
  {id:"inventory_items",label:"Envanter & Stok",icon:Boxes},
  {id:"finance_records",label:"Gelir & Gider",icon:Wallet},
  {id:"customers",label:"Müşteriler",icon:Users},
  {id:"orders",label:"Sipariş & Teslimat",icon:Truck},
  {id:"reports",label:"Raporlar",icon:FileSpreadsheet}
];

const emptyOrderLine = ():OrderLine => ({product_name:"Süzme Bal",quantity:"",unit:"kg",unit_price:"",notes:""});
const emptyOrderForm = ():OrderFormState => ({customer_id:"",order_date:today(),delivery_date:"",notes:""});

export default function App() {
  const [session,setSession] = useState<Session|null>(null);
  const [authLoading,setAuthLoading] = useState(true);
  const [authMode,setAuthMode] = useState<"login"|"signup">("login");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [authMessage,setAuthMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [active,setActive] = useState("dashboard");
  const [data,setData] = useState<Record<string,RowData[]>>({});
  const [loading,setLoading] = useState(false);
  const [search,setSearch] = useState("");
  const [notice,setNotice] = useState("");
  const [modal,setModal] = useState<{module:string;record:RowData|null}|null>(null);
  const [form,setForm] = useState<RowData>({});
  const [orderForm,setOrderForm] = useState<OrderFormState>(emptyOrderForm());
  const [orderLines,setOrderLines] = useState<OrderLine[]>([emptyOrderLine()]);
  const [orderModal,setOrderModal] = useState<{record:RowData|null}|null>(null);
  const [paymentModal,setPaymentModal] = useState<RowData|null>(null);
  const [paymentAmount,setPaymentAmount] = useState("");
  const [paymentMethod,setPaymentMethod] = useState("Nakit");
  const [paymentDate,setPaymentDate] = useState(today());
  const [orderFilter,setOrderFilter] = useState("pending");
  const [routeDate,setRouteDate] = useState(today());
  const [weather,setWeather] = useState<RowData|null>(null);
  const [weatherLoading,setWeatherLoading] = useState(false);
  const [mobileNav,setMobileNav] = useState(false);

  const notify = useCallback((message:string) => { setNotice(message); window.setTimeout(()=>setNotice(""),4200); },[]);
  const rows = (key:string) => data[key] || [];
  const apiaries=rows("apiaries"), hives=rows("hives"), colonies=rows("colonies"), customers=rows("customers");
  const orders=rows("orders"), orderItems=rows("order_items"), payments=rows("order_payments"), inventory=rows("inventory_items"), finance=rows("finance_records");

  useEffect(()=>{
    let alive=true;
    const {data:sub}=supabase.auth.onAuthStateChange((_event,next)=>{if(alive)setSession(next);});
    supabase.auth.getSession().then(({data:res,error})=>{
      if(!alive)return;
      if(error)setAuthMessage(error.message);
      setSession(res.session);setAuthLoading(false);
    }).catch(e=>{if(alive){setAuthMessage(String(e));setAuthLoading(false);}});
    return()=>{alive=false;sub.subscription.unsubscribe();};
  },[]);

  const refreshData = useCallback(async()=>{
    if(!session?.user.id)return;
    setLoading(true);
    const names=Object.keys(modules).map(k=>modules[k].table).concat(["orders","order_items","order_payments","order_stock_movements"]);
    const results=await Promise.all(names.map(async table=>{
      const sort=table==="orders"?"order_date":table==="order_items"?"created_at":table==="order_payments"?"paid_at":table==="order_stock_movements"?"created_at":modules[table]?.sort||"created_at";
      const {data:result,error}=await supabase.from(table).select("*").order(sort,{ascending:false});
      return {table,data:result||[],error};
    }));
    const next:Record<string,RowData[]>={};
    const errors:string[]=[];
    results.forEach(r=>{next[r.table]=r.data as RowData[];if(r.error)errors.push(r.table+": "+r.error.message);});
    const lookup=(table:string,id:string)=>next[table]?.find(x=>x.id===id);
    next.hives=(next.hives||[]).map(x=>({...x,apiary:lookup("apiaries",x.apiary_id)}));
    next.colonies=(next.colonies||[]).map(x=>({...x,apiary:lookup("apiaries",x.apiary_id),hive:lookup("hives",x.hive_id),parent:lookup("colonies",x.parent_colony_id)}));
    next.queens=(next.queens||[]).map(x=>({...x,colony:lookup("colonies",x.colony_id)}));
    ["inspections","health_records","feeding_records"].forEach(t=>{next[t]=(next[t]||[]).map(x=>({...x,colony:lookup("colonies",x.colony_id)}));});
    next.harvest_records=(next.harvest_records||[]).map(x=>({...x,apiary:lookup("apiaries",x.apiary_id),colony:lookup("colonies",x.colony_id)}));
    next.colony_events=(next.colony_events||[]).map(x=>({...x,colony:lookup("colonies",x.colony_id),related:lookup("colonies",x.related_colony_id)}));
    next.orders=(next.orders||[]).map(x=>({...x,customer:lookup("customers",x.customer_id)}));
    setData(next);
    setLoading(false);
    if(errors.length)notify("Bazı kayıtlar yüklenemedi: "+errors.slice(0,2).join(" · "));
  },[session?.user.id,notify]);

  useEffect(()=>{if(session?.user.id)refreshData();else setData({});},[session?.user.id,refreshData]);

  async function handleAuth(e:React.FormEvent){
    e.preventDefault();setBusy(true);setAuthMessage("");
    try{
      const result=authMode==="login"
        ? await supabase.auth.signInWithPassword({email:email.trim(),password})
        : await supabase.auth.signUp({email:email.trim(),password});
      if(result.error)setAuthMessage(result.error.message);
      else if(authMode==="signup")setAuthMessage("Kayıt oluşturuldu. E-posta doğrulaması gerekiyorsa gelen kutunuzu kontrol edin.");
    }catch(err){setAuthMessage(err instanceof Error?err.message:String(err));}
    finally{setBusy(false);}
  }
  async function logout(){const {error}=await supabase.auth.signOut();if(error)notify(error.message);}

  const openNew=(key:string)=>{
    const cfg=modules[key];const initial:RowData={};
    cfg.fields.forEach(f=>{
      if(f.type==="boolean")initial[f.key]=false;
      else if(f.type==="date")initial[f.key]=today();
      else if(f.type==="datetime-local")initial[f.key]=dateTimeLocal();
      else if(f.type==="select"&&f.options?.length)initial[f.key]=f.options[0];
      else if(f.relation)initial[f.key]=f.relation==="apiaries"?apiaries[0]?.id||"":f.relation==="hives"?hives[0]?.id||"":f.relation==="colonies"?colonies[0]?.id||"":"";
      else initial[f.key]="";
    });
    if(key==="colonies"&&!initial.status)initial.status="Aktif";
    if(key==="hives"&&!initial.status)initial.status="Aktif";
    if(key==="queens"&&!initial.status)initial.status="Aktif";
    if(key==="finance_records"){initial.record_type="expense";initial.recorded_at=today();}
    if(key==="harvest_records"){initial.harvested_at=today();initial.honey_type="Süzme Bal";}
    setForm(initial);setModal({module:key,record:null});
  };
  const openEdit=(key:string,record:RowData)=>{
    const next={...record};
    modules[key].fields.forEach(f=>{
      if(f.type==="datetime-local"&&next[f.key])next[f.key]=new Date(next[f.key]).toISOString().slice(0,16);
      if(f.type==="boolean")next[f.key]=Boolean(next[f.key]);
      if(f.type==="textarea"&&f.key==="details"&&typeof next[f.key]==="object")next[f.key]=JSON.stringify(next[f.key],null,2);
    });
    setForm(next);setModal({module:key,record});
  };

  async function saveRecord(e:React.FormEvent){
    e.preventDefault();if(!modal||!session?.user.id)return;
    const cfg=modules[modal.module];const payload:RowData={user_id:session.user.id};
    cfg.fields.forEach(f=>{
      let value=form[f.key];
      if(f.type==="number")value=value===""||value==null?null:Number(value);
      if(f.type==="boolean")value=Boolean(value);
      if(f.type==="datetime-local"&&value)value=new Date(value).toISOString();
      if(f.key==="details"){try{value=value?JSON.parse(value):{};}catch{value={summary:String(value)};}}
      if(value!==""&&value!==undefined)payload[f.key]=value;
      else if(f.required)payload[f.key]=value;
    });
    for(const f of cfg.fields){if(f.required&&(payload[f.key]===undefined||payload[f.key]===null||payload[f.key]==="")){notify(f.label+" alanı zorunludur.");return;}}
    if(modal.module==="colonies"&&payload.strength!==null&&(payload.strength<1||payload.strength>5)){notify("Koloni gücü 1–5 arasında olmalı.");return;}
    if(modal.module==="harvest_records"&&Number(payload.amount_kg)<=0){notify("Hasat miktarı sıfırdan büyük olmalı.");return;}
    const result=modal.record
      ? await supabase.from(cfg.table).update(payload).eq("id",modal.record.id)
      : await supabase.from(cfg.table).insert(payload);
    if(result.error){notify("Kayıt yapılamadı: "+result.error.message);return;}
    setModal(null);await refreshData();notify(cfg.singular+" kaydedildi.");
  }
  async function deleteRecord(key:string,record:RowData){
    if(!window.confirm("Bu kaydı silmek istediğinize emin misiniz?"))return;
    const {error}=await supabase.from(modules[key].table).delete().eq("id",record.id);
    if(error){notify("Silinemedi: "+error.message);return;}
    await refreshData();notify("Kayıt silindi.");
  }

  function openOrder(record:RowData|null=null){
    setOrderForm(record?{customer_id:record.customer_id,order_date:record.order_date,delivery_date:record.delivery_date||"",notes:record.notes||""}: {...emptyOrderForm(),customer_id:customers[0]?.id||""});
    setOrderLines(record?orderItems.filter(x=>x.order_id===record.id).map(x=>({product_name:x.product_name,quantity:String(x.quantity),unit:x.unit,unit_price:String(x.unit_price),notes:x.notes||""})):[emptyOrderLine()]);
    setOrderModal({record});
  }
  const orderTotal=orderLines.reduce((sum,l)=>sum+(Number(l.quantity)||0)*(Number(l.unit_price)||0),0);
  function updateLine(index:number,key:keyof OrderLine,value:string){setOrderLines(prev=>prev.map((l,i)=>i===index?{...l,[key]:value}:l));}
  async function saveOrder(e:React.FormEvent){
    e.preventDefault();if(!session?.user.id||!orderForm.customer_id){notify("Müşteri seçin.");return;}
    const valid=orderLines.filter(l=>l.product_name.trim()&&Number(l.quantity)>0&&Number(l.unit_price)>=0);
    if(!valid.length){notify("En az bir geçerli ürün satırı ekleyin.");return;}
    const total=valid.reduce((s,l)=>s+Number(l.quantity)*Number(l.unit_price),0);
    const existing=orderModal?.record;
    if(existing&&Number(existing.paid_amount||0)>total+0.009){notify("Yeni sipariş toplamı, alınmış tahsilattan düşük olamaz.");return;}
    const basePayload={customer_id:orderForm.customer_id,order_date:orderForm.order_date,delivery_date:orderForm.delivery_date||null,notes:orderForm.notes||null,total_amount:total,updated_at:new Date().toISOString()};
    let orderId=existing?.id;
    if(existing){
      if(existing.delivery_status==="Teslim Edildi"){notify("Teslim edilmiş sipariş düzenlenemez.");return;}
      const {error}=await supabase.from("orders").update(basePayload).eq("id",existing.id);
      if(error){notify("Sipariş güncellenemedi: "+error.message);return;}
      const {error:delError}=await supabase.from("order_items").delete().eq("order_id",existing.id);
      if(delError){notify("Eski sipariş satırları güncellenemedi: "+delError.message);return;}
    }else{
      const {data:created,error}=await supabase.from("orders").insert({...basePayload,user_id:session.user.id,order_type:"sale",status:"open",payment_status:"Ödenmedi",delivery_status:"Bekliyor",paid_amount:0}).select().single();
      if(error||!created){notify("Sipariş oluşturulamadı: "+(error?.message||"Bilinmeyen hata"));return;}
      orderId=created.id;
    }
    const linePayload=valid.map(l=>({user_id:session.user.id,order_id:orderId,product_name:l.product_name.trim(),quantity:Number(l.quantity),unit:l.unit,unit_price:Number(l.unit_price),subtotal:Number(l.quantity)*Number(l.unit_price),notes:l.notes||null}));
    const {error:lineError}=await supabase.from("order_items").insert(linePayload);
    if(lineError){notify("Sipariş satırları kaydedilemedi: "+lineError.message);return;}
    setOrderModal(null);await refreshData();notify(existing?"Sipariş güncellendi.":"Sipariş oluşturuldu.");
  }

  async function deliverOrder(order:RowData){
    if(order.delivery_status==="Teslim Edildi"){notify("Bu sipariş zaten teslim edilmiş.");return;}
    if(!window.confirm("Teslimatı tamamla? İlgili bal stoğu otomatik düşülecek."))return;
    const {error}=await supabase.from("orders").update({delivery_status:"Teslim Edildi",delivered_at:new Date().toISOString(),status:"completed"}).eq("id",order.id).neq("delivery_status","Teslim Edildi");
    if(error){notify("Teslimat işlenemedi: "+error.message);return;}
    await refreshData();notify("Teslimat tamamlandı. Stok hareketi veritabanında işlendi.");
  }
  async function openPayment(order:RowData){setPaymentModal(order);setPaymentAmount(String(Math.max(0,Number(order.total_amount)-Number(order.paid_amount||0)).toFixed(2)));setPaymentDate(today());setPaymentMethod("Nakit");}
  async function savePayment(e:React.FormEvent){
    e.preventDefault();if(!paymentModal||!session?.user.id)return;
    const amount=Number(paymentAmount);const remaining=Number(paymentModal.total_amount)-Number(paymentModal.paid_amount||0);
    if(!Number.isFinite(amount)||amount<=0||amount>remaining+0.009){notify("Tahsilat tutarı kalan borçtan büyük olamaz.");return;}
    const {error}=await supabase.from("order_payments").insert({user_id:session.user.id,order_id:paymentModal.id,amount,paid_at:paymentDate,payment_method:paymentMethod});
    if(error){notify("Tahsilat kaydedilemedi: "+error.message);return;}
    setPaymentModal(null);await refreshData();notify("Tahsilat kaydedildi; sipariş bakiyesi ve finans geliri otomatik güncellendi.");
  }

  const customerById=(id:string)=>customers.find(c=>c.id===id);
  const orderBalance=(o:RowData)=>Math.max(0,Number(o.total_amount)-Number(o.paid_amount||0));
  const filteredOrders=useMemo(()=>orders.filter(o=>{
    const q=search.toLocaleLowerCase("tr-TR");
    const c=customerById(o.customer_id);
    const match=!q||[c?.full_name,c?.phone,c?.district,c?.semt,c?.neighborhood,o.notes].some(v=>String(v||"").toLocaleLowerCase("tr-TR").includes(q));
    const state=orderFilter==="all"|| (orderFilter==="pending"&&o.delivery_status!=="Teslim Edildi") || (orderFilter==="delivered"&&o.delivery_status==="Teslim Edildi") || (orderFilter==="unpaid"&&orderBalance(o)>0);
    return match&&state;
  }),[orders,search,orderFilter,customers]);
  const groupedDeliveries=useMemo(()=>{
    const groups:Record<string,RowData[]>={};
    filteredOrders.filter(o=>o.delivery_status!=="Teslim Edildi").forEach(o=>{
      const c=customerById(o.customer_id);const key=[c?.district||"İlçe belirtilmemiş",c?.semt||c?.neighborhood||"Semt belirtilmemiş"].join(" · ");
      (groups[key] ||= []).push({...o,customer:c});
    });
    return Object.entries(groups).sort((a,b)=>a[0].localeCompare(b[0],"tr"));
  },[filteredOrders,customers]);

  function exportOrders(){
    const wb=XLSX.utils.book_new();
    const summary=filteredOrders.map(o=>{const c=customerById(o.customer_id);return {"Sipariş tarihi":o.order_date,"Teslim tarihi":o.delivery_date||"","Müşteri":c?.full_name||"","Telefon":c?.phone||"","İlçe":c?.district||"","Semt":c?.semt||"","Mahalle":c?.neighborhood||"","Adres":c?.address||"","Ürünler":orderItems.filter(i=>i.order_id===o.id).map(i=>i.product_name+" "+number(i.quantity)+i.unit).join(" / "),"Toplam TL":Number(o.total_amount),"Tahsilat TL":Number(o.paid_amount||0),"Kalan TL":orderBalance(o),"Teslimat":o.delivery_status,"Ödeme":o.payment_status,"Not":o.notes||""};});
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(summary.length?summary:[{"Bilgi":"Kayıt yok"}]),"Siparişler");
    const route=filteredOrders.filter(o=>o.delivery_status!=="Teslim Edildi").sort((a,b)=>String(customerById(a.customer_id)?.district||"").localeCompare(String(customerById(b.customer_id)?.district||""),"tr")).map(o=>{const c=customerById(o.customer_id);return {"İlçe":c?.district||"","Semt":c?.semt||"","Mahalle":c?.neighborhood||"","Müşteri":c?.full_name||"","Telefon":c?.phone||"","Adres":c?.address||"","Teslim edilecek ürün":orderItems.filter(i=>i.order_id===o.id).map(i=>i.product_name+" "+number(i.quantity)+" "+i.unit).join(", "),"Tahsil edilecek TL":orderBalance(o),"Teslim tarihi":o.delivery_date||""};});
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(route.length?route:[{"Bilgi":"Bekleyen teslimat yok"}]),"Teslimat Rotası");
    const collect=filteredOrders.filter(o=>orderBalance(o)>0).map(o=>{const c=customerById(o.customer_id);return {"Müşteri":c?.full_name||"","Telefon":c?.phone||"","İlçe":c?.district||"","Semt":c?.semt||"","Sipariş toplamı":Number(o.total_amount),"Ödenen":Number(o.paid_amount||0),"Tahsil edilecek":orderBalance(o)};});
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(collect.length?collect:[{"Bilgi":"Bekleyen tahsilat yok"}]),"Tahsilat Listesi");
    XLSX.writeFile(wb,"Apiary-Manager-Siparis-Raporu-"+today()+".xlsx");
  }
  function exportAll(){
    const wb=XLSX.utils.book_new();
    Object.entries(modules).forEach(([key,cfg])=>{
      const source=rows(cfg.table);
      const list=source.map(r=>Object.fromEntries(cfg.columns.map(c=>[c.label,c.format?c.format(r[c.key],r):r[c.key]??""])));
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(list.length?list:[{"Bilgi":"Kayıt yok"}]),cfg.title.slice(0,31));
    });
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(orders.map(o=>({"Sipariş":o.id,"Müşteri":customerById(o.customer_id)?.full_name||"","Toplam":o.total_amount,"Tahsilat":o.paid_amount,"Kalan":orderBalance(o),"Teslimat":o.delivery_status}))),"Sipariş Özeti");
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(finance.map(f=>({"Tarih":f.recorded_at,"Tür":f.record_type,"Kategori":f.category,"Tutar":f.amount,"Açıklama":f.description,"Cari":f.counterparty}))),"Finans");
    XLSX.writeFile(wb,"Apiary-Manager-Genel-Rapor-"+today()+".xlsx");
  }

  useEffect(()=>{
    const apiary=apiaries.find(a=>String(a.name+" "+a.location).toLocaleLowerCase("tr-TR").includes("yazıcık"))||apiaries[0];
    if(!apiary)return;
    let cancelled=false;
    const run=async()=>{
      setWeatherLoading(true);
      try{
        let lat=40.4789,lon=37.1319,label=apiary.name;
        if(!String(apiary.name+" "+apiary.location).toLocaleLowerCase("tr-TR").includes("yazıcık")&&apiary.location){
          const geo=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(apiary.location.split(",")[0])+"&count=1&language=tr&format=json");
          const gj=await geo.json();if(gj.results?.[0]){lat=gj.results[0].latitude;lon=gj.results[0].longitude;label=gj.results[0].name;}
        }
        const res=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=auto");
        const json=await res.json();if(!cancelled)setWeather({...json,label});
      }catch{if(!cancelled)setWeather(null);}
      finally{if(!cancelled)setWeatherLoading(false);}
    };
    run();return()=>{cancelled=true;};
  },[apiaries]);

  const stats=useMemo(()=>{
    const delivered=orders.filter(o=>o.delivery_status==="Teslim Edildi").length;
    const outstanding=orders.reduce((s,o)=>s+orderBalance(o),0);
    const income=finance.filter(f=>f.record_type==="income").reduce((s,f)=>s+Number(f.amount),0);
    const expense=finance.filter(f=>f.record_type==="expense").reduce((s,f)=>s+Number(f.amount),0);
    const honey=inventory.filter(i=>String(i.category).toLocaleLowerCase("tr-TR").includes("bal")).reduce((s,i)=>s+Number(i.quantity),0);
    return {colonies:colonies.length,hives:hives.length,apiaries:apiaries.length,orders:orders.length,delivered,outstanding,income,expense,profit:income-expense,honey,lowStock:inventory.filter(i=>Number(i.quantity)<=Number(i.minimum_quantity)).length};
  },[orders,finance,inventory,colonies,hives,apiaries]);

  const pageTitle=menu.find(m=>m.id===active)?.label||"Genel Bakış";
  const moduleKey=active in modules?active:null;
  const currentConfig=moduleKey?modules[moduleKey]:null;
  const moduleRows=currentConfig?rows(currentConfig.table).filter(r=>!search||JSON.stringify(r).toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))):[];

  if(authLoading)return <div className="loading-screen"><div className="loader"/><span>Apiary Manager hazırlanıyor…</span></div>;
  if(!session)return <div className="auth-screen"><div className="auth-card"><div className="auth-mark"><Sprout size={28}/></div><p className="eyebrow">APIARY MANAGER 2.0</p><h1>{authMode==="login"?"Tekrar hoş geldiniz":"İşletme hesabınızı oluşturun"}</h1><p className="muted">Arılığınızı, kolonilerinizi ve satış operasyonunuzu tek merkezden yönetin.</p><form onSubmit={handleAuth} className="auth-form"><label>E-posta<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>Şifre<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete={authMode==="login"?"current-password":"new-password"}/></label>{authMessage&&<div className="inline-alert">{authMessage}</div>}<button className="primary-button full" disabled={busy}>{busy?"İşleniyor…":authMode==="login"?"Giriş yap":"Hesap oluştur"}</button></form><button className="link-button" onClick={()=>{setAuthMode(authMode==="login"?"signup":"login");setAuthMessage("");}}>{authMode==="login"?"Hesabınız yok mu? Kayıt olun":"Zaten hesabınız var mı? Giriş yapın"}</button><div className="auth-foot"><ShieldCheck size={15}/> Güvenli oturum · Kişisel kayıtlarınız korumalı</div></div></div>;

  return <div className="app-shell">
    {mobileNav&&<button className="nav-scrim" onClick={()=>setMobileNav(false)} aria-label="Menüyü kapat"/>}
    <aside className={"sidebar "+(mobileNav?"sidebar-open":"")}>
      <div className="brand"><div className="brand-symbol"><Sprout size={25}/></div><div><strong>APIARY MANAGER</strong><span>ARICILIK YÖNETİM SİSTEMİ</span></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
      <div className="nav-caption">İŞLETME</div><nav>{menu.map(item=>{const Icon=item.icon;return <button key={item.id} className={"nav-link "+(active===item.id?"active":"")} onClick={()=>{setActive(item.id);setSearch("");setMobileNav(false);window.history.replaceState({}, "", "/"+item.id);}}><Icon size={18}/><span>{item.label}</span>{item.id==="orders"&&orders.some(o=>o.delivery_status!=="Teslim Edildi")&&<i className="nav-dot"/>}</button>;})}</nav>
      <div className="sidebar-bottom"><div className="sync-indicator"><span className="sync-dot"/> Bulut verisi bağlı</div><div className="user-mini"><div className="avatar">{(session.user.email||"A").slice(0,1).toUpperCase()}</div><div className="user-info"><strong>{session.user.email}</strong><span>İşletme yöneticisi</span></div><button title="Çıkış yap" onClick={logout}><LogOut size={17}/></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div><div className="breadcrumb">İŞLETME <span>/</span> {pageTitle.toLocaleUpperCase("tr-TR")}</div><h1>{pageTitle}</h1></div></div><div className="topbar-actions"><div className="today-pill"><CalendarDays size={15}/>{new Date().toLocaleDateString("tr-TR",{day:"2-digit",month:"long",year:"numeric"})}</div><button className="icon-button" title="Yenile" onClick={refreshData}><Activity size={18}/></button><button className="profile-button" onClick={logout}>{(session.user.email||"A").slice(0,1).toUpperCase()}</button></div></header>
      <div className="page-content">
        {active==="dashboard"&&<div className="dashboard-page">
          <div className="welcome-row"><div><p className="eyebrow">İŞLETME ÖZETİ</p><h2>Arılığınızın kontrolü sizde.</h2><p className="muted">Koloni sağlığından bal satışına kadar tüm operasyon tek ekranda.</p></div><button className="primary-button" onClick={()=>openNew("inspections")}><Plus size={17}/> Kontrol kaydı ekle</button></div>
          <div className="stats-grid">
            <Stat icon={Sprout} label="Aktif koloni" value={stats.colonies} hint={stats.apiaries+" arılıkta"} />
            <Stat icon={Boxes} label="Kayıtlı kovan" value={stats.hives} hint="Fiziksel envanter"/>
            <Stat icon={Package} label="Bal stoğu" value={number(stats.honey)+" kg"} hint={stats.lowStock+" kritik stok uyarısı"} warning={stats.lowStock>0}/>
            <Stat icon={Truck} label="Bekleyen sipariş" value={orders.filter(o=>o.delivery_status!=="Teslim Edildi").length} hint={stats.delivered+" teslim edildi"}/>
          </div>
          <div className="dashboard-grid">
            <section className="panel weather-panel"><div className="panel-heading"><div><span className="eyebrow">SAHA KOŞULLARI</span><h3>Arılık hava durumu</h3></div><CloudSun size={22}/></div>{weatherLoading?<div className="weather-loading">Hava durumu alınıyor…</div>:weather?.current?<><div className="weather-current"><div><strong>{Math.round(weather.current.temperature_2m)}°</strong><span>{weather.label}</span></div><div className="weather-meta"><span>Nem %{weather.current.relative_humidity_2m}</span><span>Rüzgâr {number(weather.current.wind_speed_10m)} km/sa</span></div></div><div className="forecast-row">{weather.daily.time.slice(0,4).map((d:string,i:number)=><div key={d}><span>{i===0?"Bugün":new Date(d+"T12:00:00").toLocaleDateString("tr-TR",{weekday:"short"})}</span><b>{Math.round(weather.daily.temperature_2m_max[i])}°</b><small>{Math.round(weather.daily.temperature_2m_min[i])}°</small><i>%{weather.daily.precipitation_probability_max[i]||0} yağış</i></div>)}</div><div className="weather-advice"><ShieldCheck size={16}/>{weather.current.temperature_2m<14||weather.current.wind_speed_10m>25?"Soğuk veya rüzgârlı koşullar: açık kovan kontrolünü erteleyin.":"Saha çalışmasını planlarken sıcaklık, rüzgâr ve yağış olasılığını birlikte değerlendirin."}</div></>:<div className="empty-inline">Hava durumu alınamadı. Arılık konumunu kontrol edin.</div>}</section>
            <section className="panel finance-panel"><div className="panel-heading"><div><span className="eyebrow">FİNANSAL DURUM</span><h3>Gelir ve gider</h3></div><button className="text-action" onClick={()=>setActive("finance_records")}>Detaylar <ChevronDown size={14}/></button></div><div className="profit-value">{money(stats.profit)}<span>Net işletme sonucu</span></div><div className="finance-bars"><div><span>Gelir</span><b>{money(stats.income)}</b><i><em style={{width:(stats.income+stats.expense?stats.income/(stats.income+stats.expense)*100:0)+"%"}}/></i></div><div><span>Gider</span><b>{money(stats.expense)}</b><i><em className="expense-bar" style={{width:(stats.income+stats.expense?stats.expense/(stats.income+stats.expense)*100:0)+"%"}}/></i></div></div><div className="outstanding-box"><span>Bekleyen müşteri tahsilatı</span><strong>{money(stats.outstanding)}</strong></div></section>
          </div>
          <div className="dashboard-grid lower-grid"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">SON HAREKETLER</span><h3>Son siparişler</h3></div><button className="text-action" onClick={()=>setActive("orders")}>Tüm siparişler</button></div>{orders.slice(0,5).map(o=><div className="activity-row" key={o.id}><div className="activity-icon"><Truck size={17}/></div><div className="activity-main"><strong>{customerById(o.customer_id)?.full_name||"Müşteri"}</strong><span>{dateText(o.order_date)} · {o.delivery_status}</span></div><b>{money(o.total_amount)}</b></div>)}{!orders.length&&<Empty text="Henüz sipariş kaydı yok."/>}</section><section className="panel"><div className="panel-heading"><div><span className="eyebrow">OPERASYON</span><h3>Dikkat gerektirenler</h3></div><AlertTriangle size={20}/></div>{inventory.filter(i=>Number(i.quantity)<=Number(i.minimum_quantity)).slice(0,4).map(i=><div className="alert-row" key={i.id}><AlertTriangle size={17}/><div><strong>{i.name}</strong><span>Mevcut {number(i.quantity)} {i.unit} · Minimum {number(i.minimum_quantity)} {i.unit}</span></div></div>)}{orders.filter(o=>orderBalance(o)>0).slice(0,4).map(o=><div className="alert-row money-alert" key={o.id}><CircleDollarSign size={17}/><div><strong>{customerById(o.customer_id)?.full_name||"Müşteri"} · {money(orderBalance(o))}</strong><span>Bekleyen tahsilat</span></div></div>)}{!stats.lowStock&&!orders.some(o=>orderBalance(o)>0)&&<Empty text="Şu an kritik uyarı bulunmuyor."/>}</section></div>
        </div>}

        {currentConfig&&<section className="module-page"><div className="module-intro"><div><p className="eyebrow">KAYIT YÖNETİMİ</p><h2>{currentConfig.title}</h2><p className="muted">{currentConfig.description}</p></div><button className="primary-button" onClick={()=>openNew(moduleKey!)}><Plus size={17}/> Yeni {currentConfig.singular.toLocaleLowerCase("tr-TR")}</button></div><div className="toolbar"><div className="search-box"><Search size={17}/><input placeholder="Kayıtlarda ara…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch("")}><X size={15}/></button>}</div><span className="result-count">{moduleRows.length} kayıt</span></div><div className="table-panel"><div className="table-scroll"><table><thead><tr>{currentConfig.columns.map(c=><th key={c.key}>{c.label}</th>)}<th className="actions-head">İşlem</th></tr></thead><tbody>{moduleRows.map(row=><tr key={row.id}>{currentConfig.columns.map(c=><td key={c.key}>{c.format?c.format(row[c.key],row):row[c.key]??"—"}</td>)}<td><div className="row-actions"><button title="Düzenle" onClick={()=>openEdit(moduleKey!,row)}><Settings2 size={16}/></button><button title="Sil" className="danger-icon" onClick={()=>deleteRecord(moduleKey!,row)}><X size={16}/></button></div></td></tr>)}</tbody></table>{!moduleRows.length&&<Empty text={search?"Aramanızla eşleşen kayıt yok.":"Henüz kayıt eklenmemiş."}/>}</div></div></section>}

        {active==="orders"&&<section className="orders-page"><div className="module-intro"><div><p className="eyebrow">SATIŞ & LOJİSTİK</p><h2>Sipariş operasyonu</h2><p className="muted">Teslimat bölgelerini gruplayın, stok çıkışını ve tahsilatları tek yerden yönetin.</p></div><div className="intro-actions"><button className="secondary-button" onClick={exportOrders}><FileSpreadsheet size={17}/> Excel raporu</button><button className="primary-button" onClick={()=>openOrder()}><Plus size={17}/> Sipariş oluştur</button></div></div>
          <div className="order-kpis"><div><span>Açık sipariş</span><strong>{orders.filter(o=>o.delivery_status!=="Teslim Edildi").length}</strong></div><div><span>Bekleyen teslimat</span><strong>{orders.filter(o=>o.delivery_status!=="Teslim Edildi").length}</strong></div><div><span>Tahsilat bekleyen</span><strong>{money(stats.outstanding)}</strong></div><div><span>Toplam satış</span><strong>{money(orders.reduce((s,o)=>s+Number(o.total_amount),0))}</strong></div></div>
          <div className="orders-toolbar"><div className="segmented">{[{id:"pending",label:"Teslim edilecekler"},{id:"unpaid",label:"Tahsilat bekleyen"},{id:"delivered",label:"Teslim edilen"},{id:"all",label:"Tüm siparişler"}].map(x=><button key={x.id} className={orderFilter===x.id?"selected":""} onClick={()=>setOrderFilter(x.id)}>{x.label}</button>)}</div><div className="search-box"><Search size={16}/><input placeholder="Müşteri, ilçe, telefon ara…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
          {orderFilter==="pending"||orderFilter==="all"?<div className="route-heading"><div><Truck size={18}/><div><strong>Bölge bazlı teslimat planı</strong><span>İlçe ve semte göre gruplanmış bekleyen siparişler</span></div></div><span>{groupedDeliveries.length} teslimat bölgesi</span></div>:null}
          {(orderFilter==="pending"||orderFilter==="all")&&groupedDeliveries.map(([group,list])=><div className="district-group" key={group}><div className="district-title"><MapPinIcon/><strong>{group}</strong><span>{list.length} sipariş</span></div>{list.map(o=><OrderCard key={o.id} order={o} items={orderItems.filter(i=>i.order_id===o.id)} balance={orderBalance(o)} onEdit={()=>openOrder(o)} onDeliver={()=>deliverOrder(o)} onPay={()=>openPayment(o)}/>)}</div>)}
          {(orderFilter==="delivered"||orderFilter==="unpaid"||orderFilter==="all")&&<div className="table-panel order-table-panel"><div className="table-scroll"><table><thead><tr><th>Müşteri</th><th>Bölge</th><th>Sipariş tarihi</th><th>Toplam</th><th>Tahsilat</th><th>Kalan</th><th>Teslimat</th><th>İşlem</th></tr></thead><tbody>{filteredOrders.filter(o=>orderFilter==="all"|| (orderFilter==="delivered"&&o.delivery_status==="Teslim Edildi")||(orderFilter==="unpaid"&&orderBalance(o)>0)).map(o=>{const c=customerById(o.customer_id);return <tr key={o.id}><td><strong>{c?.full_name||"—"}</strong><small>{c?.phone||""}</small></td><td>{[c?.district,c?.semt,c?.neighborhood].filter(Boolean).join(" / ")||"—"}</td><td>{dateText(o.order_date)}</td><td>{money(o.total_amount)}</td><td>{money(o.paid_amount||0)}</td><td className={orderBalance(o)>0?"balance-due":""}>{money(orderBalance(o))}</td><td><span className={"status-pill "+(o.delivery_status==="Teslim Edildi"?"success":"pending")}>{o.delivery_status}</span></td><td><div className="row-actions">{orderBalance(o)>0&&<button title="Tahsilat al" onClick={()=>openPayment(o)}><Wallet size={16}/></button>}{o.delivery_status!=="Teslim Edildi"&&<button title="Düzenle" onClick={()=>openOrder(o)}><Settings2 size={16}/></button>}</div></td></tr>;})}</tbody></table>{!filteredOrders.length&&<Empty text="Bu filtrede sipariş yok."/>}</div></div>}
          {orderFilter==="pending"&&!groupedDeliveries.length&&<Empty text="Bekleyen teslimat bulunmuyor."/>}
        </section>}

        {active==="reports"&&<section className="module-page"><div className="module-intro"><div><p className="eyebrow">İŞLETME ANALİZİ</p><h2>Raporlar ve dışa aktarma</h2><p className="muted">Kayıtlarınızı Excel çalışma kitabı olarak indirin.</p></div><button className="primary-button" onClick={exportAll}><ArrowDownToLine size={17}/> Tüm raporları indir</button></div><div className="report-grid">{[{title:"Sipariş ve teslimat",desc:"Siparişler, semt bazlı teslimat rotası ve tahsilat bekleyen müşteriler.",action:exportOrders,icon:Truck},{title:"Arıcılık kayıtları",desc:"Arılıklar, kovanlar, koloniler, ana arılar ve kontroller.",action:()=>exportAll(),icon:Sprout},{title:"Finans ve stok",desc:"Gelir-gider, sipariş tahsilatları, bal stoğu ve malzeme envanteri.",action:()=>exportAll(),icon:Wallet}].map(x=>{const Icon=x.icon;return <div className="report-card" key={x.title}><div className="report-icon"><Icon size={22}/></div><h3>{x.title}</h3><p>{x.desc}</p><button className="secondary-button" onClick={x.action}><FileSpreadsheet size={16}/> Excel indir</button></div>;})}</div><div className="panel report-note"><ShieldCheck size={18}/><span>Raporlar mevcut oturum sahibinin verilerinden hazırlanır. Sipariş tahsilatları finans kayıtlarına otomatik işlendiği için aynı tahsilat ikinci kez gelir olarak eklenmez.</span></div></section>}
      </div>
    </main>

    {modal&&currentConfig&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null);}}><form className="modal-card" onSubmit={saveRecord}><div className="modal-head"><div><p className="eyebrow">{modal.record?"KAYDI DÜZENLE":"YENİ KAYIT"}</p><h3>{modal.record?"Düzenle: "+currentConfig.singular:currentConfig.singular+" ekle"}</h3></div><button type="button" className="icon-button" onClick={()=>setModal(null)}><X/></button></div><div className="form-grid">{currentConfig.fields.map(f=><FieldInput key={f.key} field={f} value={form[f.key]} onChange={v=>setForm(p=>({...p,[f.key]:v}))} data={data}/>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal(null)}>Vazgeç</button><button className="primary-button" disabled={busy}><Check size={17}/> Kaydet</button></div></form></div>}

    {orderModal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOrderModal(null);}}><form className="modal-card order-modal" onSubmit={saveOrder}><div className="modal-head"><div><p className="eyebrow">SİPARİŞ YÖNETİMİ</p><h3>{orderModal.record?"Siparişi düzenle":"Yeni sipariş oluştur"}</h3></div><button type="button" className="icon-button" onClick={()=>setOrderModal(null)}><X/></button></div><div className="form-grid"><label className="field"><span>Müşteri *</span><select required value={orderForm.customer_id} onChange={e=>setOrderForm(p=>({...p,customer_id:e.target.value}))}><option value="">Müşteri seçin</option>{customers.map(c=><option key={c.id} value={c.id}>{c.full_name} · {c.district||"Bölge yok"} {c.semt||""}</option>)}</select></label><label className="field"><span>Sipariş tarihi *</span><input type="date" required value={orderForm.order_date} onChange={e=>setOrderForm(p=>({...p,order_date:e.target.value}))}/></label><label className="field"><span>Teslimat tarihi</span><input type="date" value={orderForm.delivery_date} onChange={e=>setOrderForm(p=>({...p,delivery_date:e.target.value}))}/></label><label className="field field-wide"><span>Not</span><textarea value={orderForm.notes} onChange={e=>setOrderForm(p=>({...p,notes:e.target.value}))}/></label></div><div className="line-items-head"><h4>Sipariş ürünleri</h4><button type="button" className="text-action" onClick={()=>setOrderLines(p=>[...p,emptyOrderLine()])}><Plus size={15}/> Ürün ekle</button></div>{orderLines.map((l,i)=><div className="order-line-editor" key={i}><label className="field"><span>Ürün</span><input value={l.product_name} onChange={e=>updateLine(i,"product_name",e.target.value)}/></label><label className="field"><span>Miktar</span><input type="number" min="0.01" step="0.01" value={l.quantity} onChange={e=>updateLine(i,"quantity",e.target.value)}/></label><label className="field"><span>Birim</span><select value={l.unit} onChange={e=>updateLine(i,"unit",e.target.value)}><option>kg</option><option>adet</option><option>kavanoz</option><option>L</option></select></label><label className="field"><span>Birim fiyat (TL)</span><input type="number" min="0" step="0.01" value={l.unit_price} onChange={e=>updateLine(i,"unit_price",e.target.value)}/></label><button type="button" className="remove-line" disabled={orderLines.length===1} onClick={()=>setOrderLines(p=>p.filter((_,j)=>j!==i))}><X size={16}/></button></div>)}<div className="order-total"><span>Sipariş toplamı</span><strong>{money(orderTotal)}</strong></div>{orderModal.record&&Number(orderModal.record.paid_amount||0)>0&&<div className="inline-alert">Bu siparişte {money(orderModal.record.paid_amount)} tahsilat var. Yeni toplam tahsilat tutarının altına düşemez.</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOrderModal(null)}>Vazgeç</button><button className="primary-button"><Check size={17}/> Siparişi kaydet</button></div></form></div>}

    {paymentModal&&<div className="modal-backdrop"><form className="modal-card compact-modal" onSubmit={savePayment}><div className="modal-head"><div><p className="eyebrow">MÜŞTERİ TAHSİLATI</p><h3>{customerById(paymentModal.customer_id)?.full_name||"Sipariş"}</h3></div><button type="button" className="icon-button" onClick={()=>setPaymentModal(null)}><X/></button></div><div className="payment-summary"><span>Kalan borç</span><strong>{money(orderBalance(paymentModal))}</strong></div><label className="field"><span>Tahsil edilen tutar (TL) *</span><input type="number" min="0.01" max={orderBalance(paymentModal)} step="0.01" required value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)}/></label><div className="form-grid"><label className="field"><span>Tarih</span><input type="date" value={paymentDate} onChange={e=>setPaymentDate(e.target.value)}/></label><label className="field"><span>Yöntem</span><select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option>Nakit</option><option>Havale / EFT</option><option>Kredi kartı</option><option>Diğer</option></select></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setPaymentModal(null)}>Vazgeç</button><button className="primary-button"><CreditCard size={17}/> Tahsilatı kaydet</button></div></form></div>}
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}</div>}
  </div>;
}

function Stat({icon:Icon,label,value,hint,warning=false}:{icon:any;label:string;value:any;hint:string;warning?:boolean}){
  return <div className={"stat-card "+(warning?"stat-warning":"")}><div className="stat-top"><span>{label}</span><div><Icon size={19}/></div></div><strong>{value}</strong><small>{hint}</small></div>;
}
function Empty({text}:{text:string}){return <div className="empty-state"><div className="empty-symbol"><ClipboardList size={22}/></div><strong>{text}</strong><span>Yeni kayıt eklediğinizde burada görünecek.</span></div>;}
function MapPinIcon(){return <span className="map-pin-dot">⌖</span>;}
function OrderCard({order,items,balance,onEdit,onDeliver,onPay}:{order:RowData;items:RowData[];balance:number;onEdit:()=>void;onDeliver:()=>void;onPay:()=>void}){
  const c=order.customer||{};
  return <article className="order-card"><div className="order-customer"><div className="customer-avatar">{String(c.full_name||"M").slice(0,1).toLocaleUpperCase("tr-TR")}</div><div><strong>{c.full_name||"Müşteri"}</strong><span>{c.phone||"Telefon yok"}</span></div></div><div className="order-address"><strong>{[c.neighborhood,c.address].filter(Boolean).join(" · ")||"Adres girilmemiş"}</strong><span>{dateText(order.delivery_date||order.order_date)} · {c.district||"İlçe yok"}</span></div><div className="order-products">{items.map(i=><span key={i.id}>{i.product_name} <b>{number(i.quantity)} {i.unit}</b></span>)}</div><div className="order-money"><strong>{money(order.total_amount)}</strong><span className={balance>0?"balance-due":""}>{balance>0?"Kalan "+money(balance):"Ödeme tamam"}</span></div><div className="order-actions">{balance>0&&<button className="small-action" onClick={onPay}><Wallet size={15}/> Tahsilat</button>}<button className="small-action" onClick={onEdit}><Settings2 size={15}/> Düzenle</button><button className="small-action deliver-action" onClick={onDeliver}><Check size={15}/> Teslim edildi</button></div></article>;
}
function FieldInput({field,value,onChange,data}:{field:Field;value:any;onChange:(v:any)=>void;data:Record<string,RowData[]>}){
  const options=field.relation?(data[field.relation]||[]).map(r=>({value:r.id,label:r.name||r.hive_number||r.colony_code||r.full_name||"Kayıt"})):(field.options||[]).map(v=>({value:v,label:v}));
  return <label className={"field "+(field.type==="textarea"?"field-wide":"")}><span>{field.label}{field.required?" *":""}</span>{field.type==="textarea"?<textarea value={value??""} onChange={e=>onChange(e.target.value)} placeholder={field.placeholder}/>:field.type==="select"||field.relation?<select required={field.required} value={value??""} onChange={e=>onChange(e.target.value)}><option value="">Seçin</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:field.type==="boolean"?<select value={value?"true":"false"} onChange={e=>onChange(e.target.value==="true")}><option value="true">Evet</option><option value="false">Hayır</option></select>:<input type={field.type==="number"?"number":field.type||"text"} step={field.type==="number"?"any":undefined} required={field.required} value={value??""} onChange={e=>onChange(e.target.value)} placeholder={field.placeholder}/> }</label>;
}
