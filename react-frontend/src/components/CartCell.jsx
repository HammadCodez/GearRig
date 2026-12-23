import CartItemImgBox from "./CartItemImgBox.jsx";
import CartItemInfo from "./CartItemInfo.jsx";
import CartItemControl from "./CartItemControl.jsx";
import CartItemRemoveBtn from "./CartItemRemoveBtn.jsx";

export default function CartCell({ item, quantity, imageSource,
    onIncrement, onDecrement, onRemove }) {
    return (
        <div className="cart-cell-item">
            <CartItemImgBox imageSrc={imageSource} alt="" />
            <div className="cart-item-info">
                <CartItemInfo name={item.name} desc={item.description} />
                {quantity > item.amount_stock && (
                    <span className="alert-label">Only {item.amount_stock} available</span>
                )}
            </div>
            <CartItemControl dataId={item.prod_id} name={item.name} quantity={quantity} max={item.amount_stock}
                onIncrement={onIncrement} onDecrement={onDecrement} />
            <CartItemRemoveBtn dataId={item.prod_id} name={item.name} onRemove={onRemove} />
        </div>
    );
}
