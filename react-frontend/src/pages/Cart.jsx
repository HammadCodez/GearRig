import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import CartContainer from '../components/CartContainer.jsx';
import FooterGrid from '../components/FooterGrid.jsx';

import { MOCK_IMG_LIST } from '../data/mockImg.jsx'; 

export default function Cart({ products=[], loading, error, cartItems=[], onIncrement, onDecrement, onRemove, handleSubmitCheckout, ...shared }) {
    return(
        <>
        <Title title={'Cart'}/>
        <Navbar {...shared}/>
        <CartContainer
            products={products}
            loading={loading}
            error={error}
            authUser={shared.authUser}
            cartItemList={cartItems}
            srcList={MOCK_IMG_LIST}
            onIncrement={onIncrement}
            onDecrement={onDecrement}
            onRemove={onRemove}
            handleSubmitCheckout={handleSubmitCheckout}
        />
        <FooterGrid hasLocation={false}/>
        </>
    );
}