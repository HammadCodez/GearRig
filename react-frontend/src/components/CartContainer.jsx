import { Link } from "react-router-dom";
import CartGrid from "./CartGrid.jsx";
import CheckoutForm from "./CheckoutForm.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";

export default function CartContainer({ products = [], loading, error, cartItemList = [], srcList = {},
    authUser, onIncrement, onDecrement, onRemove, handleSubmitCheckout }) {
    const isEmpty = cartItemList.length === 0;

    return (
        <main className="cart-page-container">
            <h1 className="cart-page-title">Cart</h1>
            {error && <p className="notice notice--error" role="alert">{error}</p>}
            <div className="cart-wrapper">
                {isEmpty && <p className="empty-cart">Your cart is empty. <Link to="/catalogue">Browse the catalogue</Link></p>}
                {!isEmpty && loading && <LoadingSpinner />}
                {!isEmpty && !loading && (
                    <CartGrid products={products} cartItemList={cartItemList} srcList={srcList}
                        onIncrement={onIncrement} onDecrement={onDecrement} onRemove={onRemove} />
                )}
                <CheckoutForm authUser={authUser} cartEmpty={isEmpty} handleSubmitCheckout={handleSubmitCheckout} />
            </div>
        </main>
    );
}
