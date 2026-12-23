import { Link } from 'react-router-dom';

export default function Hero(){
    return(
        <>
        <div id="hero-wrapper">
            <div id="hero-content">
                <div className="hero-badge">
                    Production-ready <br/> Inventory
                </div>

                <p id="hero-subtitle">
                    Fast, reliable gear management for urgent student production needs 
                </p>
                <div id="hero-cta">
                    <Link to="/catalogue" className="cta-btn">Browse Catalogue</Link>
                    <a href="#process-section-title" className="cta-btn">Learn More</a>
                </div>
            </div>
        </div>
        </>
    );
}