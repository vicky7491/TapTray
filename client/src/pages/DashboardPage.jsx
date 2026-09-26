import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, CircleCheck, Clock3, MapPin, Plus, Store, Utensils } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { getApiError, http } from "../api/http.js";
import DashboardFrame from "../components/DashboardFrame.jsx";
import { FormField, TextInput } from "../components/FormField.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const businessSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters").max(80),
  type: z.string().min(1, "Choose a business type"),
  logo: z.string().trim().max(1000).refine((value) => !value || /^https?:\/\/\S+$/i.test(value), "Use a public http or https image URL"),
  coverImage: z.string().trim().max(1000).refine((value) => !value || /^https?:\/\/\S+$/i.test(value), "Use a public http or https image URL"),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  razorpayLinkedAccountId: z.string().trim().max(100).optional(),
  description: z.string().trim().max(240).optional(),
  primaryColor: z.string().regex(/^#[\da-fA-F]{6}$/, "Use a six digit hex color"),
  accentColor: z.string().regex(/^#[\da-fA-F]{6}$/, "Use a six digit hex color"),
  isAcceptingOrders: z.boolean(),
});

const types = ["Cafe", "Canteen", "Food stall", "Restaurant", "Bakery", "Juice shop", "Food truck", "Other"];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [requestError, setRequestError] = useState("");
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const selected = businesses.find((business) => business.id === selectedId) || null;
  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm({ resolver: zodResolver(businessSchema), defaultValues: { name: "", type: "Cafe", logo: "", coverImage: "", phone: "", address: "", razorpayLinkedAccountId: "", description: "", primaryColor: "#2e5b48", accentColor: "#e8a765", isAcceptingOrders: true } });
  const isAcceptingOrders = watch("isAcceptingOrders");

  useEffect(() => {
    async function loadBusinesses() {
      try {
        const { data } = await http.get("/businesses");
        const list = data.data.businesses;
        setBusinesses(list);
        const savedId = sessionStorage.getItem("taptray-business-id");
        const selectedBusiness = list.find((business) => business.id === savedId) || list[0];
        setSelectedId(selectedBusiness?.id || "");
        if (selectedBusiness?.id) sessionStorage.setItem("taptray-business-id", selectedBusiness.id);
      } catch (error) {
        setRequestError(getApiError(error));
      } finally {
        setLoading(false);
      }
    }
    loadBusinesses();
  }, []);

  useEffect(() => {
    if (!selected) {
      reset({ name: "", type: "Cafe", phone: "", address: "", razorpayLinkedAccountId: "", description: "", logo: "", coverImage: "", primaryColor: "#2e5b48", accentColor: "#e8a765", isAcceptingOrders: true });
      return;
    }
    reset({
      name: selected.name,
      type: selected.type,
      logo: selected.logo || "",
      coverImage: selected.coverImage || "",
      phone: selected.phone || "",
      address: selected.address || "",
      razorpayLinkedAccountId: selected.razorpayLinkedAccountId || "",
      description: selected.description || "",
      primaryColor: selected.theme?.primaryColor || "#2e5b48",
      accentColor: selected.theme?.accentColor || "#e8a765",
      isAcceptingOrders: selected.isAcceptingOrders !== false,
    });
  }, [selected, reset]);

  async function saveBusiness(values) {
    setRequestError("");
    setSaved(false);
    setSaving(true);
    try {
      if (selected && !editing) {
        const { data } = await http.patch(`/businesses/${selected.id}`, values);
        setBusinesses((items) => items.map((item) => item.id === selected.id ? data.data.business : item));
      } else {
        const { data } = await http.post("/businesses", values);
        const created = data.data.business;
        setBusinesses((items) => [...items, created]);
        setSelectedId(created.id);
        sessionStorage.setItem("taptray-business-id", created.id);
        setEditing(false);
      }
      setSaved(true);
    } catch (error) {
      setRequestError(getApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function beginNewBusiness() {
    setSelectedId("");
    setEditing(true);
    setSaved(false);
    setRequestError("");
    reset({ name: "", type: "Cafe", phone: "", address: "", razorpayLinkedAccountId: "", description: "", logo: "", coverImage: "", primaryColor: "#2e5b48", accentColor: "#e8a765", isAcceptingOrders: true });
  }

  if (loading) return <div className="screen-loader"><span className="loader-dot" />Getting your workspace ready…</div>;

  return (
    <DashboardFrame user={user} title="Business profile" onLogout={logout}>
        <div className="dashboard-content">
          <div className="dashboard-heading-row">
            <div><span className="page-kicker">SET UP YOUR BUSINESS</span><h1>Let’s get you ready.</h1><p>A few details help customers know they’re ordering from the right place.</p></div>
            {businesses.length > 0 && <button className="button button-outline" onClick={beginNewBusiness}><Plus size={16} /> Add another business</button>}
          </div>

          {requestError && <div className="form-alert dashboard-alert" role="alert">{requestError}</div>}

          <div className="dashboard-grid">
            <section className="profile-panel">
              <div className="panel-head"><div><span className="panel-number">01</span><h2>Business details</h2></div><span className="required-note">* Required</span></div>
              {businesses.length > 1 && <label className="field-wrap business-switcher"><span className="field-label">Editing</span><select className="text-input" value={selected?.id || ""} onChange={(event) => { setSelectedId(event.target.value); sessionStorage.setItem("taptray-business-id", event.target.value); setEditing(false); setSaved(false); }}><option value="" disabled>Select a business</option>{businesses.map((business) => <option key={business.id} value={business.id}>{business.name}</option>)}</select></label>}
              <form className="business-form" onSubmit={handleSubmit(saveBusiness)} noValidate>
                <FormField label="Business name *" error={errors.name?.message}>
                  <TextInput placeholder="e.g. Quick Bites" {...register("name")} />
                </FormField>
                <FormField label="Business type *" error={errors.type?.message}>
                  <select className="text-input" {...register("type")}>{types.map((type) => <option key={type} value={type}>{type}</option>)}</select>
                </FormField>
                <div className="form-two-col">
                  <FormField label="Phone number" error={errors.phone?.message}>
                    <TextInput type="tel" autoComplete="tel" placeholder="+91 98765 43210" {...register("phone")} />
                  </FormField>
                  <FormField label="Primary color" error={errors.primaryColor?.message}>
                    <Controller control={control} name="primaryColor" render={({ field }) => <span className="color-input-wrap"><input type="color" aria-label="Choose your brand color" value={field.value} onChange={field.onChange} /><TextInput placeholder="#2e5b48" maxLength={7} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></span>} />
                  </FormField>
                </div>
                <FormField label="Accent color" error={errors.accentColor?.message} hint="Used for small highlights on your storefront.">
                  <Controller control={control} name="accentColor" render={({ field }) => <span className="color-input-wrap"><input type="color" aria-label="Choose your accent color" value={field.value} onChange={field.onChange} /><TextInput placeholder="#e8a765" maxLength={7} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></span>} />
                </FormField>
                <FormField label="Address" error={errors.address?.message} hint="Optional. Helps customers find your shop.">
                  <TextInput placeholder="Street, area, city" {...register("address")} />
                </FormField>
                <FormField label="Razorpay Route linked account ID" error={errors.razorpayLinkedAccountId?.message} hint="Optional. Add the acc_… ID after this shop is onboarded in your Razorpay Route account to enable online payments.">
                  <TextInput placeholder="acc_…" {...register("razorpayLinkedAccountId")} />
                </FormField>
                <div className="form-two-col">
                  <FormField label="Logo image URL" error={errors.logo?.message} hint="Optional. Public http or https image.">
                    <TextInput type="url" placeholder="https://…" {...register("logo")} />
                  </FormField>
                  <FormField label="Cover image URL" error={errors.coverImage?.message} hint="Optional. Public http or https image.">
                    <TextInput type="url" placeholder="https://…" {...register("coverImage")} />
                  </FormField>
                </div>
                <FormField label="A short introduction" error={errors.description?.message} hint="Optional. Let customers know what you serve.">
                  <textarea className="text-input text-area" rows="3" placeholder="Fresh momos and quick bites, made throughout the day." {...register("description")} />
                </FormField>
                <label className="business-open-control"><input type="checkbox" {...register("isAcceptingOrders")} /><span><b>Accept customer orders</b><small>Turn this off when your business is closed or too busy.</small></span><i>{isAcceptingOrders ? "Open" : "Paused"}</i></label>
                {saved && <div className="save-success"><CircleCheck size={17} /> Business details saved</div>}
                <button className="button button-dark save-button" type="submit" disabled={saving}>{saving ? "Saving…" : selected && !editing ? "Save changes" : "Create business profile"}<ArrowRight size={16} /></button>
              </form>
            </section>

            <aside className="setup-column">
              <section className="setup-card">
                <div className="setup-card-head"><span><Utensils size={18} /></span><div><small>YOUR CUSTOMER-FACING NAME</small><h3>{selected?.name || "Your business name"}</h3></div></div>
                <div className="preview-rule" />
                <p>{selected?.description || "Your menu and ordering page will use your business profile details."}</p>
                {selected?.address && <div className="preview-meta"><MapPin size={14} /> {selected.address}</div>}
                <div className="preview-bottom"><span className="preview-dot" style={{ backgroundColor: selected?.theme?.primaryColor || "#2e5b48" }} /> This color will shape your storefront</div>
              </section>
              <section className="progress-card">
                <div className="progress-top"><span>YOUR SETUP</span><b>{selected ? "1 of 4" : "0 of 4"}</b></div>
                <div className="progress-track"><i style={{ width: selected ? "25%" : "0%" }} /></div>
                <div className={`progress-line ${selected ? "done" : "active"}`}><span>{selected ? <Check size={12} /> : "1"}</span><div><b>Business profile</b><small>{selected ? "Ready to go" : "Start here"}</small></div><Clock3 size={14} /></div>
                <div className="progress-line"><span>2</span><div><b>Menu and categories</b><small>Next step</small></div></div>
                <div className="progress-line"><span>3</span><div><b>QR ordering point</b><small>Table or shop counter</small></div></div>
                <div className="progress-line"><span>4</span><div><b>Receive orders</b><small>Almost there</small></div></div>
                <div className="setup-foot"><span><Check size={14} /></span> Your customers will order in their browser—no app needed.</div>
              </section>
              <div className="help-note"><span>NEED A HAND?</span><p>Keep it simple. You can change these details any time from your workspace.</p></div>
            </aside>
          </div>

          {businesses.length > 0 && <section className="business-list"><div className="business-list-title"><div><span className="page-kicker">YOUR LOCATIONS</span><h2>Your businesses</h2></div><span>{businesses.length} {businesses.length === 1 ? "business" : "businesses"}</span></div><div className="business-tiles">{businesses.map((business) => <button key={business.id} className={`business-tile ${selected?.id === business.id ? "selected" : ""}`} onClick={() => { setSelectedId(business.id); sessionStorage.setItem("taptray-business-id", business.id); setEditing(false); setSaved(false); }}><span className="tile-mark" style={{ background: business.theme?.primaryColor || "#2e5b48" }}><Store size={16} /></span><span className="tile-info"><b>{business.name}</b><small>{business.type} · /{business.slug}</small></span>{selected?.id === business.id && <Check size={16} />}</button>)}</div></section>}
        </div>
    </DashboardFrame>
  );
}
