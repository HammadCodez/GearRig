export default function CartItemInfo({name, desc}){
    return(
        <>
            <h2 className="cart-item-name">{name}</h2>
            <span className="cart-item-spec">{desc}</span>
        </>
    );
}