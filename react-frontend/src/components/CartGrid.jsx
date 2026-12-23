import CartCell from "./CartCell.jsx";
import fallbackImg from "../assets/img/fallback.jpg";

export default function CartGrid({ products = [], cartItemList = [], srcList = {},
    onIncrement, onDecrement, onRemove }) {
    return (
        <div className="cart-grid">
            {cartItemList.map(({ id, quantity }) => {
                // Retired since it was added: still shown, so the borrower can remove it
                const product = products.find((entry) => entry.prod_id === id)
                    ?? { prod_id: id, name: "No longer available", description: "Remove this item to continue", amount_stock: 0 };
                return (
                    <CartCell key={id} item={product} quantity={quantity} imageSource={srcList[id] ?? fallbackImg}
                        onIncrement={onIncrement} onDecrement={onDecrement} onRemove={onRemove} />
                );
            })}
        </div>
    );
}
