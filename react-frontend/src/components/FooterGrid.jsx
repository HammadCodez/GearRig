import { Link } from 'react-router-dom';
import FooterLocation from "./FooterLocation.jsx"

export default function FooterGrid({hasLocation}){
    return( 
        <>
        <div id="footer-wrapper">
                <div className="footer-grid">
                    <div className="footer-grid-cell"> 
                        <div className="footer-heading">ABOUT</div>
                        <div className="footer-links">
                            <a href="/#process-wrapper">Process Walkthrough</a>
                            <Link to="/catalogue">Browse Catalogue</Link>
                        </div>
                    </div>

                    <div className="footer-grid-cell"> 
                        <div className="footer-heading" id="contact">REACH OUT</div>
                        <div className="footer-links">
                            <a href="mailto:gear.rig@email.com">Mail: gear.rig@email.com</a>
                            <Link to="/">Official Website</Link>
                            <a href="https://maps.app.goo.gl/MR4v8sxm2oeKmf226" target="_blank" rel="noreferrer">Pickup point: Lobby, SEECS UG Block, NUST H12</a>
                        </div>
                    </div>

                    {/* render footer with location if prop says so */}
                    {hasLocation?
                        <FooterLocation/> : null 
                    }

                </div>
            <div id="footer-copy">&copy; 2026 All Rights Reserved</div>
        </div>
    </>
    );
}