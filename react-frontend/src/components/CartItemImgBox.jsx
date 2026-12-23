export default function CartItemImgBox({imageSrc, alt}){
    return(
        <>
        <div className="cart-item-img-box">
            <img src={imageSrc} alt={alt}></img>
        </div>
        </>
    );
}