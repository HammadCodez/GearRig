import locationPin from '../assets/img/location.png';

export default function FooterLocation(){
    return (
        <>
        <div className="footer-grid-cell" id="footer-links-location">
            <div className="location-img"> 
                <img src={locationPin} alt="Pickup Location" />
            </div>
        </div> 
        </>
    );
}