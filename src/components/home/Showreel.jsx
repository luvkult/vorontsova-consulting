'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { TESTIMONIALS } from '@/lib/testimonials';

const ROW_A = TESTIMONIALS.slice(0, 4);
const ROW_B = TESTIMONIALS.slice(4);

function Card({ t }) {
    return (
        <article className="testi-card">
            <div className="testi-card__head">
                <img src={t.photo} alt="" className="testi-card__photo" loading="lazy" />
                <div className="testi-card__id">
                    <h3 className="testi-card__name">{t.name}</h3>
                    <p className="testi-card__meta">{t.city} · {t.niche}</p>
                </div>
            </div>
            <p className="testi-card__quote">
                <span className="testi-card__qmark" aria-hidden="true">«</span>
                {t.quote}
                <span className="testi-card__qmark testi-card__qmark--end" aria-hidden="true">»</span>
            </p>
        </article>
    );
}

export default function Showreel() {
    const rowARef = useRef(null);
    const rowBRef = useRef(null);

    useEffect(() => {
        // Triple-duplicate + wrap at 1/3 keeps the marquee seamless on viewports
        // up to ~3200px. The earlier `[A,A]` half-shift left empty space on 4K.
        const tweens = [];
        [
            { el: rowARef.current, dir: -1, duration: 75 },
            { el: rowBRef.current, dir: 1, duration: 90 },
        ].forEach(({ el, dir, duration }) => {
            if (!el) return;
            const start = dir === 1 ? -100 / 3 : 0;
            const end = dir === 1 ? 0 : -100 / 3;
            gsap.set(el, { xPercent: start });
            const tw = gsap.to(el, { xPercent: end, duration, ease: 'none', repeat: -1 });
            tweens.push(tw);

            const onEnter = () => tw.timeScale(0.15);
            const onLeave = () => tw.timeScale(1);
            el.parentElement?.addEventListener('mouseenter', onEnter);
            el.parentElement?.addEventListener('mouseleave', onLeave);
        });
        return () => tweens.forEach((t) => t.kill());
    }, []);

    return (
        <section className="showreel-section" id="showreel-section">
            <div className="showreel__heading">
                <span className="showreel__overline">Истории учениц</span>
                <h2 className="showreel__title">
                    Что говорят <em>выпускницы</em>
                </h2>
            </div>

            <div className="testi-row">
                <div ref={rowARef} className="testi-track">
                    {[...ROW_A, ...ROW_A, ...ROW_A].map((t, i) => <Card key={`a-${i}`} t={t} />)}
                </div>
            </div>
            <div className="testi-row testi-row--reverse">
                <div ref={rowBRef} className="testi-track">
                    {[...ROW_B, ...ROW_B, ...ROW_B].map((t, i) => <Card key={`b-${i}`} t={t} />)}
                </div>
            </div>
        </section>
    );
}
