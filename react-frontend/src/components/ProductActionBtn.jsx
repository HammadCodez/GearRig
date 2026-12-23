export default function ProductActionBtn({ product, inCart = 0, onAdd }) {
    const soldOut = product.amount_stock <= 0;
    const allInCart = !soldOut && inCart >= product.amount_stock;

    let text = inCart > 0 ? `Add to Cart (${inCart})` : "Add to Cart";
    if (soldOut) text = "Out of stock";
    if (allInCart) text = "All in cart";

    return (
        <button type="button" className="prod-action-btn" disabled={soldOut || allInCart}
            aria-label={`${text}: ${product.name}`} onClick={() => onAdd(product.prod_id)}>
            {text}
        </button>
    );
}
