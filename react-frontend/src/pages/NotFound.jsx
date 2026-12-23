import { Link } from 'react-router-dom';
import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import FooterGrid from '../components/FooterGrid.jsx';

export default function NotFound(props) {
    return (
        <>
            <Title title="GearRig - Page not found" />
            <Navbar {...props} />
            <main className="staff-dashboard">
                <header className="staff-dashboard__header"><h1>Page not found</h1></header>
                <p>This address does not exist. <Link to="/catalogue">Browse the catalogue</Link></p>
            </main>
            <FooterGrid hasLocation={false} />
        </>
    );
}
