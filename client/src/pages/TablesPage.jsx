import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, ArrowRight, Check, Copy, Plus, Printer, QrCode, RefreshCw, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardFrame from "../components/DashboardFrame.jsx";
import { FormField, TextInput } from "../components/FormField.jsx";
import { getApiError, http } from "../api/http.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useBusinesses } from "../hooks/useBusinesses.js";

export default function TablesPage() {
  const { user, logout } = useAuth();
  const { businesses, business, businessId, setBusinessId, loading, error: workspaceError } = useBusinesses();
  const [tables, setTables] = useState([]);
  const [tableName, setTableName] = useState("");
  const [capacity, setCapacity] = useState(2);
  const [qrData, setQrData] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = tables.find((table) => table.id === selectedId) || tables.find((table) => table.isActive) || null;

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    http.get(`/businesses/${businessId}/tables`).then(({ data }) => {
      if (!active) return;
      const list = data.data.tables;
      setTables(list);
      setSelectedId(list.find((table) => table.isActive)?.id || "");
    }).catch((reason) => { if (active) setError(getApiError(reason)); });
    return () => { active = false; };
  }, [businessId]);

  const publicUrl = useMemo(() => business && selected ? `${window.location.origin}/q/${business.slug}/${selected.publicCode}` : "", [business, selected]);

  useEffect(() => {
    if (!publicUrl) { setQrData(""); return; }
    let active = true;
    QRCode.toDataURL(publicUrl, { errorCorrectionLevel: "H", width: 320, margin: 1, color: { dark: "#263d2e", light: "#ffffff" } })
      .then((url) => { if (active) setQrData(url); })
      .catch(() => { if (active) setError("Could not prepare this QR code."); });
    return () => { active = false; };
  }, [publicUrl]);

  async function addLocation(type) {
    const name = type === "COUNTER" ? "Pickup counter" : tableName.trim();
    if (!name) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const { data } = await http.post(`/businesses/${businessId}/tables`, { name, type, capacity: Number(capacity) });
      const table = data.data.table;
      setTables((items) => [...items, table]); setSelectedId(table.id); setTableName(""); setMessage(`${type === "TABLE" ? "Table" : "Counter"} QR is ready.`);
    } catch (reason) { setError(getApiError(reason)); } finally { setSaving(false); }
  }

  async function toggleTable(table) {
    setError("");
    try {
      const { data } = await http.patch(`/businesses/${businessId}/tables/${table.id}`, { isActive: !table.isActive });
      setTables((items) => items.map((item) => item.id === table.id ? data.data.table : item));
      if (table.isActive && selectedId === table.id) setSelectedId(tables.find((item) => item.id !== table.id && item.isActive)?.id || "");
    } catch (reason) { setError(getApiError(reason)); }
  }

  async function regenerate(table) {
    setSaving(true); setError(""); setMessage("");
    try {
      const { data } = await http.post(`/businesses/${businessId}/tables/${table.id}/regenerate-qr`);
      setTables((items) => items.map((item) => item.id === table.id ? data.data.table : item));
      setSelectedId(table.id); setMessage("A new QR code is ready. Print this one to replace the old code.");
    } catch (reason) { setError(getApiError(reason)); } finally { setSaving(false); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(publicUrl); setMessage("Ordering link copied."); }
    catch { setError("Could not copy the link. You can select and copy it instead."); }
  }

  if (loading) return <div className="screen-loader"><span className="loader-dot" />Loading your businesses…</div>;

  return <DashboardFrame user={user} title="QR codes" onLogout={logout}>
    <div className="dashboard-content management-content">
      <div className="dashboard-heading-row"><div><span className="page-kicker">TABLES, COUNTERS AND ORDERING POINTS</span><h1>Put ordering within reach.</h1><p>Table service or a standing counter shop: make the QR that fits your setup.</p></div>{businesses.length > 1 && <label className="business-inline"><span>Business</span><select className="text-input" value={businessId} onChange={(event) => setBusinessId(event.target.value)}>{businesses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</div>
      {(error || workspaceError) && <div className="form-alert dashboard-alert" role="alert">{error || workspaceError}</div>}
      {message && <div className="save-success management-message"><Check size={16} /> {message}</div>}
      {!business ? <section className="empty-panel"><span className="empty-icon">01</span><h2>Start with your business profile</h2><p>Add a business before creating its ordering points.</p><Link className="button button-dark" to="/dashboard">Set up your business <ArrowRight size={15} /></Link></section> : <div className="tables-layout">
        <div className="tables-list-column">
          <section className="management-card table-create-card">
            <div className="management-card-head"><div><span className="panel-number">03</span><div><h2>Create an ordering QR</h2><p>Add a table QR or use the counter QR for a shop with no table numbers.</p></div></div></div>
            <form className="table-create-form" onSubmit={(event) => { event.preventDefault(); addLocation("TABLE"); }}>
              <FormField label="Table name or number"><TextInput value={tableName} onChange={(event) => setTableName(event.target.value)} placeholder="e.g. Table 12" required maxLength={40} /></FormField>
              <FormField label="Seats"><TextInput type="number" min="1" max="50" value={capacity} onChange={(event) => setCapacity(event.target.value)} /></FormField>
              <button className="button button-dark" disabled={saving}><Plus size={15} /> Add table</button>
            </form>
            <button className="counter-link" disabled={saving || tables.some((table) => table.type === "COUNTER" && table.isActive)} onClick={() => addLocation("COUNTER")}><Plus size={14} /> {tables.some((table) => table.type === "COUNTER" && table.isActive) ? "Counter QR added · no table numbers needed" : "Add a shop counter QR · no table numbers needed"}</button>
          </section>

          <section className="table-cards-section"><div className="business-list-title"><div><span className="page-kicker">YOUR ORDERING POINTS</span><h2>Tables and counter QR</h2></div><span>{tables.length} total</span></div>
            {tables.length === 0 ? <div className="empty-panel slim"><span className="empty-icon"><QrCode size={22} /></span><h2>No QR codes yet.</h2><p>Add a table or a pickup counter to get started.</p></div> : <div className="table-card-list">{tables.map((table) => <button key={table.id} className={`table-card ${selected?.id === table.id ? "selected" : ""} ${!table.isActive ? "inactive" : ""}`} onClick={() => setSelectedId(table.id)}>
              <span className="table-symbol"><QrCode size={17} /></span><span className="table-card-info"><b>{table.name}</b><small>{table.type === "COUNTER" ? "Pickup ordering" : `${table.capacity} seats`} · {table.publicCode}</small></span><span className={`table-state ${table.isActive ? "active" : ""}`}>{table.isActive ? "Active" : "Disabled"}</span><span className="table-chevron">›</span>
            </button>)}</div>}
          </section>
        </div>

        <aside className="qr-preview-column">
          {selected ? <section className="qr-print-card" id="qr-print-card">
            <div className="qr-preview-brand"><span className="brand-icon">{business.logo ? <img src={business.logo} alt="" /> : <QrCode size={17} />}</span><div><small>{selected.type === "COUNTER" ? "SCAN TO ORDER AT COUNTER" : "SCAN TO ORDER"}</small><b>{business.name}</b></div></div>
            {qrData ? <img className="qr-preview-image" src={qrData} alt={`QR code for ${selected.name}`} /> : <div className="qr-preview-image qr-loading">Preparing QR…</div>}
            <span className="qr-table-label">{selected.type === "COUNTER" ? "ORDER FOR PICKUP" : selected.name.toUpperCase()}</span>
            <div className="qr-print-footer">Open your camera and scan to see the menu.</div>
          </section> : <section className="empty-panel qr-empty"><span className="empty-icon"><QrCode size={22} /></span><h2>Select an ordering point</h2><p>Your branded QR preview will appear here.</p></section>}
          {selected?.isActive && <div className="qr-actions">{qrData ? <a className="button button-dark" href={qrData} download={`${business.slug}-${selected.publicCode}-qr.png`}><ArrowDownToLine size={15} /> Download PNG</a> : <button className="button button-dark" disabled><ArrowDownToLine size={15} /> Preparing…</button>}<button className="button button-outline" disabled={!qrData} onClick={() => window.print()}><Printer size={15} /> Print</button><button className="button button-outline" onClick={copyLink}><Copy size={14} /> Copy link</button></div>}
          {selected && !selected.isActive && <div className="qr-disabled-note">This QR is disabled. Re-enable it to print a working code.</div>}
          {selected && <div className="qr-url-box"><span>ORDERING LINK</span><code>{publicUrl}</code><button disabled={saving} onClick={() => regenerate(selected)}><RefreshCw size={13} /> Generate a new QR</button></div>}
          {selected && <button className="disable-qr" onClick={() => toggleTable(selected)}>{selected.isActive ? <><Trash2 size={13} /> Disable this QR code</> : <><Check size={13} /> Re-enable this QR code</>}</button>}
        </aside>
      </div>}
    </div>
  </DashboardFrame>;
}
