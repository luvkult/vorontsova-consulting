import SvgSymbols from "@/components/layout/SvgSymbols";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SmoothScroll from "@/components/motion/SmoothScroll";
import CursorBubble from "@/components/motion/CursorBubble";
import AuthPill from "@/components/auth/AuthPill";

// Single wrapper for inner pages (everything except home).
// Provides navbar / footer / global motion infra; route content goes between them.
export default function PageShell({ children }) {
    return (
        <>
            <SvgSymbols />
            <SmoothScroll />
            <CursorBubble />
            <AuthPill />
            <Navbar />
            <main className="page-main">{children}</main>
            <footer className="main-footer">
                <Footer />
            </footer>
        </>
    );
}
