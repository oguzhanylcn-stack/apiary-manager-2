import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { ArrowDownToLine, CalendarDays, CheckCircle2, ChevronDown, CircleDollarSign, Clock3, MapPin, PackageCheck, Plus, Search, Truck, Wallet } from "lucide-react";

type Customer = { id: string; full_name: string; phone: string | null; province: string | null; district: string | null; semt: string | null; neighborhood: string | null; address: string | null; notes: string | null };
type Order = { id: string; customer_id: string; order_type: string; order_date: string; delivery_date: string | null; status: string; payment_status: string; delivery_status: string; total_amount: number; paid_amount?: number; notes: string | null };
type OrderItem = { id: string; order_id: string; product_name: string; quantity: number; unit: string; unit_price: number; subtotal: number; notes: string | null };
type Payment = { id: string; order_id: string; amount: number; paid_at: string; payment_method: string | null; notes: string | null };
type Inventory = { id: string; name: string; quantity: number; unit: string; category: string };
type OrderForm = { customer_id: string; order_type: string; order_date: string; delivery_date: string; status: string; payment_status: string; delivery_status: string; notes: string };
type ItemDraft = { product_name: string; quantity: number; unit: string; unit_price: number; notes: string };
type ItemForm = { product_name: string; quantity: string; unit: string; unit_price: string; notes: string };
type Props = { orders: Order[]; customers: Customer[]; orderItems: OrderItem[]; payments: Payment[]; inventory: Inventory[]; onNew: () => void; onEdit: (order: Order) => void; onDeliver: (order: Order) => Promise<void>; onPayment: (order: Order, amount: number, method: string, date: string, notes: string) => Promise<void>; showOrderForm: boolean; editingOrder: string | null; orderForm: OrderForm; setOrderForm: Dispatch<SetStateAction<OrderForm>>; orderItemForm: ItemForm; setOrderItemForm: Dispatch<SetStateAction<ItemForm>>; orderItemDrafts: ItemDraft[]; onAddItem: () => void; onRemoveItem: (index: number) => void; onSaveOrder: () => Promise<void>; onCancelForm: () => void };

const money = (n: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n || 0);
const dateTR = (s?: string | null) => s ? new Date(s + (s.length === 10 ? "T12:00:00" : "")).toLocaleDateString("tr-TR") : "Tarih yok";
const clean = (s?: string | null) => (s || "").trim() || "Belirtilmemiş";
const escapeXml = (v: unknown) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function exportWorkbook(rows: Array<{ order: Order; customer: Customer; products: OrderItem[]; paid: number; balance: number }>, payments: Payment[], mode: "all" | "delivery" | "collection") {
  const deliveryRows = rows.filter(x => x.order.delivery_status !== "Teslim Edildi");
  const collectionRows = rows.filter(x => x.balance > 0);
  const sheets = [
    { name: "Dağıtım Planı", rows: mode === "collection" ? [] : deliveryRows.map(x => [x.customer.province, x.customer.district, x.customer.semt, x.customer.neighborhood, x.customer.full_name, x.customer.phone, x.customer.address, x.order.delivery_date, x.products.map(p => p.product_name + " · " + p.quantity + " " + p.unit).join(" | "), x.order.total_amount, x.paid, x.balance, x.order.notes || x.customer.notes || ""]) },
    { name: "Tahsilat Listesi", rows: mode === "delivery" ? [] : collectionRows.map(x => [x.customer.province, x.customer.district, x.customer.semt, x.customer.full_name, x.customer.phone, x.customer.address, x.order.delivery_date, x.order.total_amount, x.paid, x.balance, x.order.payment_status, x.order.notes || ""]) },
    { name: "Tahsilat Hareketleri", rows: mode === "delivery" ? [] : payments.map(p => { const x = rows.find(r => r.order.id === p.order_id); return [x?.customer.full_name || "", x?.customer.district || "", x?.customer.semt || "", p.paid_at, p.amount, p.payment_method || "", p.notes || ""]; }) }
  ];
  const headers = [
    ["İl", "İlçe", "Semt", "Mahalle", "Müşteri", "Telefon", "Adres", "Teslimat Tarihi", "Ürünler", "Sipariş Tutarı (TL)", "Alınan (TL)", "Kalan (TL)", "Not"],
    ["İl", "İlçe", "Semt", "Müşteri", "Telefon", "Adres", "Teslimat Tarihi", "Sipariş Tutarı (TL)", "Alınan (TL)", "Kalan (TL)", "Ödeme Durumu", "Not"],
    ["Müşteri", "İlçe", "Semt", "Tahsilat Tarihi", "Tutar (TL)", "Yöntem", "Not"]
  ];
  const xml = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    sheets.map((sheet, i) => '<Worksheet ss:Name="' + sheet.name + '"><Table>' +
      '<Row>' + headers[i].map(h => '<Cell><Data ss:Type="String">' + escapeXml(h) + '</Data></Cell>').join("") + '</Row>' +
      sheet.rows.map(row => '<Row>' + row.map(v => '<Cell><Data ss:Type="' + (typeof v === "number" ? "Number" : "String") + '">' + escapeXml(v) + '</Data></Cell>').join("") + '</Row>').join("") +
      '</Table></Worksheet>').join("") + '</Workbook>';
  const blob = new Blob(["\ufeff", xml], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Apiary-Manager-Siparis-" + new Date().toISOString().slice(0, 10) + ".xls";
  a.click();
  URL.revokeObjectURL(url);
}

export default function OrderOperations({ orders, customers, orderItems, payments, inventory, onNew, onEdit, onDeliver, onPayment, showOrderForm, editingOrder, orderForm, setOrderForm, orderItemForm, setOrderItemForm, orderItemDrafts, onAddItem, onRemoveItem, onSaveOrder, onCancelForm }: Props) {
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("Tümü");
  const [district, setDistrict] = useState("Tümü");
  const [deliveryFilter, setDeliveryFilter] = useState("Bekleyenler");
  const [dateFilter, setDateFilter] = useState("");
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Nakit");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentNotes, setPaymentNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const customersById = useMemo(() => new Map(customers.map(c => [c.id, c])), [customers]);
  const paymentsByOrder = useMemo(() => {
    const map = new Map<string, number>();
    payments.forEach(p => map.set(p.order_id, (map.get(p.order_id) || 0) + Number(p.amount)));
    return map;
  }, [payments]);
  const rows = useMemo(() => orders.map(order => {
    const customer = customersById.get(order.customer_id) || { id: order.customer_id, full_name: "Müşteri bulunamadı", phone: null, province: null, district: null, semt: null, neighborhood: null, address: null, notes: null };
    const products = orderItems.filter(p => p.order_id === order.id);
    const paid = paymentsByOrder.get(order.id) ?? Number(order.paid_amount || 0);
    return { order, customer, products, paid, balance: Math.max(0, Number(order.total_amount) - paid) };
  }), [orders, customersById, orderItems, paymentsByOrder]);
  const provinces = [...new Set(rows.map(r => r.customer.province).filter(Boolean) as string[])].sort((a,b)=>a.localeCompare(b,"tr"));
  const districts = [...new Set(rows.filter(r => province === "Tümü" || r.customer.province === province).map(r => r.customer.district).filter(Boolean) as string[])].sort((a,b)=>a.localeCompare(b,"tr"));
  const filtered = rows.filter(r => {
    const haystack = [r.customer.full_name,r.customer.phone,r.customer.province,r.customer.district,r.customer.semt,r.customer.neighborhood,r.customer.address,...r.products.map(p=>p.product_name)].join(" ").toLocaleLowerCase("tr");
    if (query && !haystack.includes(query.toLocaleLowerCase("tr"))) return false;
    if (province !== "Tümü" && r.customer.province !== province) return false;
    if (district !== "Tümü" && r.customer.district !== district) return false;
    if (dateFilter && r.order.delivery_date !== dateFilter) return false;
    if (deliveryFilter === "Bekleyenler" && r.order.delivery_status === "Teslim Edildi") return false;
    if (deliveryFilter === "Teslim Edildi" && r.order.delivery_status !== "Teslim Edildi") return false;
    if (deliveryFilter === "Ödeme Bekleyenler" && r.balance <= 0) return false;
    return true;
  }).sort((a,b) => {
    const locationA = [a.customer.province,a.customer.district,a.customer.semt].join(" ");
    const locationB = [b.customer.province,b.customer.district,b.customer.semt].join(" ");
    return locationA.localeCompare(locationB,"tr") || (a.order.delivery_date || "9999").localeCompare(b.order.delivery_date || "9999");
  });
  const grouped = filtered.reduce((acc, row) => {
    const key = [row.customer.province || "İl belirtilmemiş", row.customer.district || "İlçe belirtilmemiş", row.customer.semt || "Semt belirtilmemiş"].join(" · ");
    (acc[key] ||= []).push(row);
    return acc;
  }, {} as Record<string, typeof filtered>);
  const pending = rows.filter(r => r.order.delivery_status !== "Teslim Edildi");
  const outstanding = rows.filter(r => r.balance > 0);
  const totalOutstanding = outstanding.reduce((s,r)=>s+r.balance,0);
  const deliveredCount = rows.filter(r=>r.order.delivery_status === "Teslim Edildi").length;
  const honeyStock = inventory.filter(i => /bal/i.test(i.category) || /bal/i.test(i.name));
  const stockTotal = honeyStock.reduce((s,i)=>s+Number(i.quantity),0);

  async function submitPayment() {
    if (!paymentOrder || !paymentAmount || !Number.isFinite(Number(paymentAmount)) || Number(paymentAmount) <= 0) return;
    setSaving(true);
    try {
      await onPayment(paymentOrder, Number(paymentAmount), paymentMethod, paymentDate, paymentNotes);
      setPaymentOrder(null); setPaymentAmount(""); setPaymentNotes("");
    } finally { setSaving(false); }
  }

  return <div className="orders-workspace">
    <div className="orders-intro">
      <div><div className="orders-eyebrow">SATIŞ · DAĞITIM · TAHSİLAT</div><h2>Sipariş merkezi</h2><p>Siparişleri semte göre planla, teslimatları tamamla, tahsilatları ve bal stoğunu takip et.</p></div>
      <button className="orders-new-button" onClick={onNew}><Plus size={17}/> Yeni sipariş</button>
    </div>
    <div className="orders-kpis">
      <div className="orders-kpi"><span>Toplam sipariş</span><strong>{rows.length}</strong><small>kayıtlı sipariş</small></div>
      <div className="orders-kpi"><span>Dağıtım bekleyen</span><strong>{pending.length}</strong><small><Truck size={13}/> teslim edilmedi</small></div>
      <div className="orders-kpi"><span>Tahsil edilecek</span><strong>{money(totalOutstanding)}</strong><small><Wallet size={13}/> {outstanding.length} açık hesap</small></div>
      <div className="orders-kpi"><span>Teslim edilen</span><strong>{deliveredCount}</strong><small><PackageCheck size={13}/> tamamlandı</small></div>
      <div className="orders-kpi"><span>Bal stoğu</span><strong>{stockTotal.toLocaleString("tr-TR")} kg</strong><small>Bal kategorisindeki stok kartları</small></div>
    </div>
    <div className="orders-toolbar">
      <div className="orders-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Müşteri, telefon, adres veya ürün ara"/></div>
      <select value={province} onChange={e=>{setProvince(e.target.value);setDistrict("Tümü");}}><option value="Tümü">Tüm iller</option>{provinces.map(p=><option key={p}>{p}</option>)}</select>
      <select value={district} onChange={e=>setDistrict(e.target.value)}><option value="Tümü">Tüm ilçeler</option>{districts.map(d=><option key={d}>{d}</option>)}</select>
      <select value={deliveryFilter} onChange={e=>setDeliveryFilter(e.target.value)}><option>Bekleyenler</option><option>Tümü</option><option>Teslim Edildi</option><option>Ödeme Bekleyenler</option></select>
      <label className="orders-date-filter"><CalendarDays size={15}/><input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}/></label>
    </div>
    <div className="orders-export-row">
      <span><MapPin size={15}/> {filtered.length} sipariş · {Object.keys(grouped).length} dağıtım bölgesi</span>
      <div><button onClick={()=>exportWorkbook(rows,payments,"delivery")}><ArrowDownToLine size={15}/> Dağıtım Excel'i</button><button onClick={()=>exportWorkbook(rows,payments,"collection")}><ArrowDownToLine size={15}/> Tahsilat Excel'i</button><button onClick={()=>exportWorkbook(rows,payments,"all")}><ArrowDownToLine size={15}/> Tüm raporlar</button></div>
    </div>

    {Object.keys(grouped).length === 0 ? <div className="orders-empty"><PackageCheck size={30}/><strong>Bu filtrede sipariş bulunamadı</strong><span>Arama veya filtreleri değiştirebilirsin.</span></div> :
      Object.entries(grouped).map(([area, areaRows])=><section className="delivery-area" key={area}>
        <header><div><MapPin size={17}/><strong>{area}</strong><span>{areaRows.length} teslimat noktası</span></div><b>{money(areaRows.reduce((s,r)=>s+r.order.total_amount,0))}</b></header>
        <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>Müşteri / iletişim</th><th>Adres</th><th>Teslimat</th><th>Sipariş içeriği</th><th>Tutar</th><th>Tahsilat</th><th>Durum / işlem</th></tr></thead><tbody>
          {areaRows.map(({order,customer,products,paid,balance})=><tr key={order.id}>
            <td><strong>{customer.full_name}</strong><small>{customer.phone || "Telefon yok"}</small></td>
            <td>{[customer.neighborhood,customer.address].filter(Boolean).join(" · ") || "Adres yok"}</td>
            <td>{dateTR(order.delivery_date)}</td>
            <td><div className="order-products">{products.map(p=><span key={p.id}>{p.product_name} <b>{p.quantity} {p.unit}</b></span>)}</div></td>
            <td><strong>{money(Number(order.total_amount))}</strong></td>
            <td><strong>{money(paid)}</strong><small className={balance>0?"balance-open":"balance-paid"}>{balance>0?"Kalan "+money(balance):"Tam tahsilat"}</small></td>
            <td><div className="order-actions"><span className={"order-status "+(order.delivery_status==="Teslim Edildi"?"is-done":"is-waiting")}>{order.delivery_status}</span><button onClick={()=>setExpanded(expanded===order.id?null:order.id)} className="order-more"><ChevronDown size={15}/></button></div>
              {expanded===order.id && <div className="order-action-menu">{order.delivery_status !== "Teslim Edildi" && <button onClick={()=>onEdit(order)}>Siparişi düzenle</button>}{balance>0&&<button onClick={()=>{setPaymentOrder(order);setPaymentAmount(String(balance));}}>Tahsilat al</button>}{order.delivery_status!=="Teslim Edildi"&&<button onClick={()=>void onDeliver(order)}><CheckCircle2 size={14}/> Teslim edildi olarak işaretle</button>}</div>}
            </td>
          </tr>)}
        </tbody></table></div>
      </section>)
    }
    {showOrderForm && <div className="payment-overlay"><div className="order-form-dialog">
      <button className="payment-close" onClick={onCancelForm}>×</button>
      <div className="orders-eyebrow">SİPARİŞ KAYDI</div><h3>{editingOrder ? "Siparişi düzenle" : "Yeni sipariş oluştur"}</h3>
      <div className="order-form-grid">
        <label>Müşteri<select value={orderForm.customer_id} onChange={e=>setOrderForm(v=>({...v,customer_id:e.target.value}))}><option value="">Müşteri seçin</option>{customers.map(c=><option key={c.id} value={c.id}>{c.full_name} · {c.district || "İlçe yok"} / {c.semt || "Semt yok"}</option>)}</select></label>
        <label>Sipariş tarihi<input type="date" value={orderForm.order_date} onChange={e=>setOrderForm(v=>({...v,order_date:e.target.value}))}/></label>
        <label>Teslimat tarihi<input type="date" value={orderForm.delivery_date} onChange={e=>setOrderForm(v=>({...v,delivery_date:e.target.value}))}/></label>
        <label>Sipariş durumu<select value={orderForm.status} onChange={e=>setOrderForm(v=>({...v,status:e.target.value}))}><option>Beklemede</option><option>Onaylandı</option><option>Hazırlanıyor</option><option>Tamamlandı</option><option>İptal</option></select></label>
      </div>
      <div className="order-form-section"><strong>Sipariş ürünleri</strong><div className="order-form-grid">
        <label>Ürün adı<input value={orderItemForm.product_name} onChange={e=>setOrderItemForm(v=>({...v,product_name:e.target.value}))} placeholder="Örn. Süzme Bal"/></label>
        <label>Miktar<input type="number" min="0.01" step="0.01" value={orderItemForm.quantity} onChange={e=>setOrderItemForm(v=>({...v,quantity:e.target.value}))}/></label>
        <label>Birim<select value={orderItemForm.unit} onChange={e=>setOrderItemForm(v=>({...v,unit:e.target.value}))}><option value="kg">kg</option><option value="adet">Adet</option><option value="kavanoz">Kavanoz</option><option value="gram">Gram</option><option value="litre">Litre</option></select></label>
        <label>Birim fiyat (TL)<input type="number" min="0" step="0.01" value={orderItemForm.unit_price} onChange={e=>setOrderItemForm(v=>({...v,unit_price:e.target.value}))}/></label>
      </div><button className="orders-add-line" type="button" onClick={onAddItem}><Plus size={14}/> Ürünü ekle</button>
      {orderItemDrafts.map((item,index)=><div className="order-draft-line" key={index}><span>{item.product_name} · {item.quantity} {item.unit} × {money(item.unit_price)}</span><b>{money(item.quantity*item.unit_price)}</b><button type="button" onClick={()=>onRemoveItem(index)}>Kaldır</button></div>)}
      <div className="order-form-total"><span>Sipariş toplamı</span><strong>{money(orderItemDrafts.reduce((s,i)=>s+i.quantity*i.unit_price,0))}</strong></div></div>
      <label className="order-notes-label">Sipariş notu<textarea value={orderForm.notes} onChange={e=>setOrderForm(v=>({...v,notes:e.target.value}))}/></label>
      <p className="orders-managed-note">Tahsilat ve teslimat işlemleri sipariş kaydedildikten sonra sipariş listesinden yönetilir. Teslimatta bal stoğu otomatik düşülür.</p>
      <div className="order-form-buttons"><button className="orders-new-button" onClick={()=>void onSaveOrder()}><CheckCircle2 size={15}/> Siparişi kaydet</button><button className="order-form-cancel" onClick={onCancelForm}>Vazgeç</button></div>
    </div></div>}
    {paymentOrder && <div className="payment-overlay"><div className="payment-dialog">
      <button className="payment-close" onClick={()=>setPaymentOrder(null)}>×</button><div className="orders-eyebrow">SİPARİŞ TAHSİLATI</div><h3>{customersById.get(paymentOrder.customer_id)?.full_name || "Müşteri"}</h3>
      <p>Sipariş tutarı: <b>{money(Number(paymentOrder.total_amount))}</b></p>
      <label>Tahsil edilen tutar (TL)<input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)}/></label>
      <label>Tahsilat tarihi<input type="date" value={paymentDate} onChange={e=>setPaymentDate(e.target.value)}/></label>
      <label>Ödeme yöntemi<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option>Nakit</option><option>Havale / EFT</option><option>Kredi kartı</option><option>Diğer</option></select></label>
      <label>Not<textarea value={paymentNotes} onChange={e=>setPaymentNotes(e.target.value)}/></label>
      <button className="orders-new-button" disabled={saving} onClick={()=>void submitPayment()}><CircleDollarSign size={16}/>{saving?"Kaydediliyor...":"Tahsilatı kaydet"}</button>
    </div></div>}
    <p className="orders-footnote">Stok düşümü, sipariş satırındaki ürün adı ve birimiyle eşleşen bal stok kartı bulunduğunda teslimat işlemi sırasında veritabanında otomatik yapılır. Stok yetersizse teslimat kaydedilmez.</p>
  </div>;
}
