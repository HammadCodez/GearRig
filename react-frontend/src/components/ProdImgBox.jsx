
export default function ProdImgBox({src, alt}){
    return (        
        <div className="prod-img-box">
            <img src={src} alt={alt} />
        </div>
    );
}