import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import CartContainer from '../components/CartContainer.jsx';
import FooterGrid from '../components/FooterGrid.jsx';

import { MOCK_IMG_LIST } from '../data/mockImg.jsx'; 

export default function Cart({ isStaff, products=[], cartItems=[], onIncrement, onDecrement, onRemove, handleSubmitCheckout }) {
    return(
        <>
        {console.log(`Cart Items: ${cartItems}`)}
        <Title title={'Cart'}/>
        <Navbar isStaff={isStaff}/>
        <CartContainer
            products={products}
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