import Title from '../components/Title.jsx'
import Navbar from '../components/Navbar.jsx'
import Hero from '../components/Hero.jsx'
import Process from '../components/Process.jsx'
import FooterDetailed from '../components/FooterDetailed.jsx'
import FooterGrid from '../components/FooterGrid.jsx'

import processStages from '../data/process.json'

export default function Home({isStaff}) {
    return(
        <>
        <Title title={'GearRig - Home'}/>
        <Navbar isStaff={isStaff}/>
        <Hero/>
        <Process processList={processStages}/>
        <FooterDetailed/>
        <FooterGrid hasLocation={true}/>
        </>
    );
}