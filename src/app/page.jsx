import SvgSymbols from '@/components/layout/SvgSymbols';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SmoothScroll from '@/components/motion/SmoothScroll';
import CursorBubble from '@/components/motion/CursorBubble';
import Hero from '@/components/home/Hero';
import HeroCta from '@/components/home/HeroCta';
import ProofBar from '@/components/home/ProofBar';
import HorizontalWords from '@/components/home/HorizontalWords';
import MotionCards from '@/components/home/MotionCards';
import Showreel from '@/components/home/Showreel';
import LeadFormSection from '@/components/home/LeadFormSection';
import ServiceCards from '@/components/home/ServiceCards';
import Marquee from '@/components/home/Marquee';
import Faq from '@/components/home/Faq';
import AuthPill from '@/components/auth/AuthPill';

export default function HomePage() {
    return (
        <>
            <SvgSymbols />
            <SmoothScroll />
            <CursorBubble />
            <AuthPill />
            <header className="main-header">
                <Navbar />
                <Hero />
            </header>
            <HeroCta />
            <ProofBar />
            <HorizontalWords />
            <main>
                <div className="content-section motion-cards-wrapper">
                    <MotionCards />
                </div>
                <Showreel />
                <LeadFormSection />
                <div className="content-section service-cards-wrapper">
                    <ServiceCards />
                </div>
            </main>
            <section className="Double-marquee">
                <Marquee />
            </section>
            <Faq />
            <footer className="main-footer">
                <Footer />
            </footer>
        </>
    );
}
