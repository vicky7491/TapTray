import { useEffect, useState } from "react";
import { ArrowRight, Check, ImagePlus, Leaf, Plus, Save, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardFrame from "../components/DashboardFrame.jsx";
import { FormField, TextInput } from "../components/FormField.jsx";
import { getApiError, http } from "../api/http.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useBusinesses } from "../hooks/useBusinesses.js";

const blankProduct = { categoryId: "", name: "", description: "", imageUrl: "", price: "", isVegetarian: true, isAvailable: true, sortOrder: 0 };

export default function MenuPage() {
  const { user, logout } = useAuth();
  const { businesses, business, businessId, setBusinessId, loading, error: workspaceError } = useBusinesses();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDrafts, setCategoryDrafts] = useState({});
  const [productDraft, setProductDraft] = useState(blankProduct);
  const [editingProductId, setEditingProductId] = useState("");
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    setLoadingMenu(true);
    http.get(`/businesses/${businessId}/menu`).then(({ data }) => {
      if (!active) return;
      const menu = data.data;
      setCategories(menu.categories);
      setProducts(menu.products);
      setCategoryDrafts(Object.fromEntries(menu.categories.map((item) => [item.id, item.name])));
    }).catch((reason) => { if (active) setError(getApiError(reason)); }).finally(() => { if (active) setLoadingMenu(false); });
    return () => { active = false; };
  }, [businessId]);

  async function addCategory(event) {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const { data } = await http.post(`/businesses/${businessId}/menu/categories`, { name: categoryName.trim() });
      const item = data.data.category;
      setCategories((items) => [...items, item]);
      setCategoryDrafts((items) => ({ ...items, [item.id]: item.name }));
      setCategoryName(""); setMessage("Category added.");
    } catch (reason) { setError(getApiError(reason)); } finally { setSaving(false); }
  }

  async function saveCategory(event, category) {
    event.preventDefault();
    const name = (categoryDrafts[category.id] || "").trim();
    if (!name) return;
    try {
      const { data } = await http.patch(`/businesses/${businessId}/menu/categories/${category.id}`, { name, description: category.description || "", sortOrder: category.sortOrder, isActive: category.isActive });
      setCategories((items) => items.map((item) => item.id === category.id ? data.data.category : item));
      setMessage("Category saved."); setError("");
    } catch (reason) { setError(getApiError(reason)); }
  }

  async function removeCategory(category) {
    setError(""); setMessage("");
    try {
      await http.delete(`/businesses/${businessId}/menu/categories/${category.id}`);
      setCategories((items) => items.filter((item) => item.id !== category.id));
      setMessage("Category removed.");
    } catch (reason) { setError(getApiError(reason)); }
  }

  async function saveProduct(event) {
    event.preventDefault();
    setError(""); setMessage(""); setSaving(true);
    const payload = { ...productDraft, categoryId: productDraft.categoryId || categories[0]?.id, price: Number(productDraft.price), sortOrder: Number(productDraft.sortOrder || 0) };
    try {
      const endpoint = `/businesses/${businessId}/menu/products${editingProductId ? `/${editingProductId}` : ""}`;
      const { data } = editingProductId ? await http.patch(endpoint, payload) : await http.post(endpoint, payload);
      const savedProduct = data.data.product;
      setProducts((items) => editingProductId ? items.map((item) => item.id === editingProductId ? savedProduct : item) : [...items, savedProduct]);
      setProductDraft({ ...blankProduct, categoryId: categories[0]?.id || "" });
      setEditingProductId(""); setMessage(editingProductId ? "Product updated." : "Product added.");
    } catch (reason) { setError(getApiError(reason)); } finally { setSaving(false); }
  }

  function editProduct(product) {
    setEditingProductId(product.id);
    setProductDraft({ ...product, price: String(product.price), sortOrder: product.sortOrder || 0 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleAvailability(product) {
    const payload = { categoryId: product.categoryId, name: product.name, description: product.description || "", imageUrl: product.imageUrl || "", price: product.price, isVegetarian: product.isVegetarian, isAvailable: !product.isAvailable, sortOrder: product.sortOrder || 0 };
    try {
      const { data } = await http.patch(`/businesses/${businessId}/menu/products/${product.id}`, payload);
      setProducts((items) => items.map((item) => item.id === product.id ? data.data.product : item));
    } catch (reason) { setError(getApiError(reason)); }
  }

  async function removeProduct(product) {
    try {
      await http.delete(`/businesses/${businessId}/menu/products/${product.id}`);
      setProducts((items) => items.filter((item) => item.id !== product.id));
      setMessage("Product removed."); setError("");
      if (editingProductId === product.id) { setEditingProductId(""); setProductDraft(blankProduct); }
    } catch (reason) { setError(getApiError(reason)); }
  }

  if (loading) return <div className="screen-loader"><span className="loader-dot" />Loading your businesses…</div>;

  return <DashboardFrame user={user} title="Menu" onLogout={logout}>
    <div className="dashboard-content management-content">
      <div className="dashboard-heading-row"><div><span className="page-kicker">MENU MANAGEMENT</span><h1>Make the menu yours.</h1><p>Add the dishes customers can browse and order from their phone.</p></div>{businesses.length > 1 && <label className="business-inline"><span>Business</span><select className="text-input" value={businessId} onChange={(event) => setBusinessId(event.target.value)}>{businesses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</div>
      {(error || workspaceError) && <div className="form-alert dashboard-alert" role="alert">{error || workspaceError}</div>}
      {message && <div className="save-success management-message"><Check size={16} /> {message}</div>}
      {!business ? <section className="empty-panel"><span className="empty-icon">01</span><h2>Start with your business profile</h2><p>Add a business before building its menu.</p><Link className="button button-dark" to="/dashboard">Set up your business <ArrowRight size={15} /></Link></section> : <>
        <section className="management-card product-editor">
          <div className="management-card-head"><div><span className="panel-number">{editingProductId ? "✎" : "02"}</span><div><h2>{editingProductId ? "Edit product" : "Add a product"}</h2><p>Prices are shown in {business.settings?.currency || "INR"}.</p></div></div>{editingProductId && <button className="icon-button" aria-label="Cancel editing" onClick={() => { setEditingProductId(""); setProductDraft({ ...blankProduct, categoryId: categories[0]?.id || "" }); }}><X size={16} /></button>}</div>
          {categories.length === 0 ? <div className="inline-empty">Add a category first, then you can add products.</div> : <form className="product-form" onSubmit={saveProduct}>
            <div className="product-form-grid">
              <FormField label="Product name"><TextInput required maxLength={80} placeholder="e.g. Steamed momos" value={productDraft.name} onChange={(event) => setProductDraft({ ...productDraft, name: event.target.value })} /></FormField>
              <FormField label="Category"><select className="text-input" required value={productDraft.categoryId || categories[0]?.id || ""} onChange={(event) => setProductDraft({ ...productDraft, categoryId: event.target.value })}>{categories.filter((item) => item.isActive).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
              <FormField label={`Price (${business.settings?.currency || "INR"})`}><TextInput required type="number" min="0" max="100000" step="0.01" placeholder="80" value={productDraft.price} onChange={(event) => setProductDraft({ ...productDraft, price: event.target.value })} /></FormField>
              <FormField label="Image URL" hint="Optional. Use a publicly accessible image URL."><span className="input-icon"><ImagePlus size={16} /><TextInput type="url" placeholder="https://…" value={productDraft.imageUrl} onChange={(event) => setProductDraft({ ...productDraft, imageUrl: event.target.value })} /></span></FormField>
            </div>
            <FormField label="Short description"><textarea className="text-input text-area" rows="2" maxLength="240" placeholder="Fresh, soft momos with a house chutney." value={productDraft.description} onChange={(event) => setProductDraft({ ...productDraft, description: event.target.value })} /></FormField>
            <div className="product-form-footer"><label className="check-field"><input type="checkbox" checked={productDraft.isVegetarian} onChange={(event) => setProductDraft({ ...productDraft, isVegetarian: event.target.checked })} /><Leaf size={14} /> Vegetarian</label><label className="check-field"><input type="checkbox" checked={productDraft.isAvailable} onChange={(event) => setProductDraft({ ...productDraft, isAvailable: event.target.checked })} /> Available to order</label><button className="button button-dark" type="submit" disabled={saving}><Save size={15} /> {saving ? "Saving…" : editingProductId ? "Save product" : "Add product"}</button></div>
          </form>}
        </section>

        <section className="management-card category-manager">
          <div className="management-card-head"><div><span className="panel-number">02a</span><div><h2>Categories</h2><p>Keep the menu easy to scan.</p></div></div><span className="count-pill">{categories.length} {categories.length === 1 ? "category" : "categories"}</span></div>
          <form className="add-category-form" onSubmit={addCategory}><TextInput maxLength={50} placeholder="New category, e.g. Snacks" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /><button className="button button-outline" type="submit" disabled={saving || !categoryName.trim()}><Plus size={15} /> Add category</button></form>
          {categories.length > 0 && <div className="category-list">{categories.map((category) => <form key={category.id} className="category-row" onSubmit={(event) => saveCategory(event, category)}><span className="category-handle">⋮⋮</span><TextInput aria-label="Category name" value={categoryDrafts[category.id] ?? category.name} onChange={(event) => setCategoryDrafts((items) => ({ ...items, [category.id]: event.target.value }))} /><span className="category-product-count">{products.filter((product) => product.categoryId === category.id).length} items</span><button type="submit" className="icon-button" aria-label={`Save ${category.name}`}><Save size={15} /></button><button type="button" className="icon-button danger" aria-label={`Delete ${category.name}`} onClick={() => removeCategory(category)}><Trash2 size={15} /></button></form>)}</div>}
        </section>

        <section className="product-library">
          <div className="business-list-title"><div><span className="page-kicker">CUSTOMER MENU</span><h2>Your products</h2></div><span>{loadingMenu ? "Refreshing…" : `${products.length} items`}</span></div>
          {products.length === 0 ? <div className="empty-panel slim"><span className="empty-icon">🥡</span><h2>Your menu is ready for its first dish.</h2><p>Add a product above and customers will see it here.</p></div> : <div className="product-grid">{products.map((product) => <article className={`product-admin-card ${product.isAvailable ? "" : "unavailable"}`} key={product.id}>
            <div className="product-admin-image">{product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" /> : <span>{product.isVegetarian ? "🥗" : "🍽️"}</span>}<button className={`availability-toggle ${product.isAvailable ? "on" : ""}`} onClick={() => toggleAvailability(product)} aria-label={`${product.isAvailable ? "Mark unavailable" : "Make available"}: ${product.name}`}><i /></button></div>
            <div className="product-admin-body"><span className={`diet-dot ${product.isVegetarian ? "veg" : "nonveg"}`} /><span className="product-category-label">{categories.find((item) => item.id === product.categoryId)?.name || "Uncategorized"}</span><h3>{product.name}</h3><p>{product.description || "No description yet."}</p><div className="product-admin-bottom"><b>{new Intl.NumberFormat("en-IN", { style: "currency", currency: business.settings?.currency || "INR", maximumFractionDigits: 0 }).format(product.price)}</b><div><button className="text-action" onClick={() => editProduct(product)}>Edit</button><button className="icon-button danger" aria-label={`Delete ${product.name}`} onClick={() => removeProduct(product)}><Trash2 size={14} /></button></div></div></div>
          </article>)}</div>}
        </section>
      </>}
    </div>
  </DashboardFrame>;
}
