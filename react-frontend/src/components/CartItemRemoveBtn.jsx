export default function CartItemRemoveBtn({ dataId, name, onRemove }) {
    return (
        <button type="button" className="cart-remove-btn" aria-label={`Remove ${name}`}
        onClick={() => onRemove?.(dataId)} >
            ×
        </button>
    );
}