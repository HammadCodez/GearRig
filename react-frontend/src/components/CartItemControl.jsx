export default function CartItemControl({ dataId, name, quantity = 1, max, onIncrement, onDecrement }) {
    return (
        <div className="cart-item-controls">
            <button type="button" className="qty-btn qty-dec" aria-label={`One less ${name}`}
                onClick={() => onDecrement?.(dataId)}>-</button>
            <span className="qty-display" aria-live="polite">{quantity}</span>
            <button type="button" className="qty-btn qty-inc" aria-label={`One more ${name}`}
                disabled={quantity >= max} onClick={() => onIncrement?.(dataId)}>+</button>
        </div>
    );
}
