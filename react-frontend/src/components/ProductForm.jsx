import { useState } from "react";

const toList = (text) => text.split(",").map((part) => part.trim()).filter(Boolean);

// Adds new equipment, or edits the details of `product`. Counts change through stock corrections.
export default function ProductForm({ product = null, busy, onSubmit, onClose }) {
    const [form, setForm] = useState({
        name: product?.name ?? "",
        description: product?.description ?? "",
        categories: product?.categories.join(", ") ?? "",
        colours: product?.colours.join(", ") ?? "",
        quantity: "1",
        is_active: product?.is_active ?? true,
    });
    const update = (e) => setForm((prev) => ({
        ...prev, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

    function handleSubmit(e) {
        e.preventDefault();
        const details = {
            name: form.name, description: form.description,
            categories: toList(form.categories), colours: toList(form.colours),
        };
        onSubmit(product ? { ...details, is_active: form.is_active } : { ...details, quantity: Number(form.quantity) });
    }

    return (
        <form className="staff-panel" onSubmit={handleSubmit} aria-labelledby="product-title">
            <h2 id="product-title">{product ? `Edit ${product.name}` : "Add equipment"}</h2>
            <div className="work-row">
                <div className="field field--wide">
                    <label htmlFor="product-name">Name</label>
                    <input id="product-name" name="name" autoFocus required minLength={2} maxLength={80} value={form.name} onChange={update} />
                </div>
                <div className="field field--wide">
                    <label htmlFor="product-description">Description</label>
                    <input id="product-description" name="description" required minLength={3} maxLength={300} value={form.description} onChange={update} />
                </div>
                <div className="field field--wide">
                    <label htmlFor="product-categories">Categories, separated by commas</label>
                    <input id="product-categories" name="categories" value={form.categories} onChange={update} />
                </div>
                <div className="field field--wide">
                    <label htmlFor="product-colours">Colours, separated by commas</label>
                    <input id="product-colours" name="colours" value={form.colours} onChange={update} />
                </div>
                {product ? (
                    <label className="check">
                        <input name="is_active" type="checkbox" checked={form.is_active} onChange={update} />
                        Shown to borrowers
                    </label>
                ) : (
                    <div className="field">
                        <label htmlFor="product-quantity">Units owned</label>
                        <input id="product-quantity" name="quantity" type="number" min="1" max="10000" step="1" required
                            value={form.quantity} onChange={update} />
                    </div>
                )}
            </div>
            <div className="btn-row">
                <button type="submit" className="btn" disabled={busy}>{busy ? "Saving..." : "Save equipment"}</button>
                <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>Close</button>
            </div>
        </form>
    );
}
