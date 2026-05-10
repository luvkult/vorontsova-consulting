'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { TESTIMONIALS } from '@/lib/testimonials';

const ROW_A = TESTIMONIALS.slice(0, 4);
const ROW_B = TESTIMONIALS.slice(4);

function Card({ t, eager }) {
    return (
        <article className="testi-card">
            <div className="testi-card__head">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={t.photo}
                    alt=""
                    className="testi-card__photo"
                    width={56}
                    height={56}
                    loading={eager ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={eager ? 'high' : 'auto'}
                />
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
        // up to ~3200px.
        const tweens = [];
        const cleanups = [];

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

            const row = el.parentElement;
            if (!row) return;

            const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

            if (isFinePointer) {
                // Desktop: gentle slow-down on hover, full speed on leave.
                const onEnter = () => tw.timeScale(0.15);
                const onLeave = () => tw.timeScale(1);
                row.addEventListener('mouseenter', onEnter);
                row.addEventListener('mouseleave', onLeave);
                cleanups.push(() => {
                    row.removeEventListener('mouseenter', onEnter);
                    row.removeEventListener('mouseleave', onLeave);
                });
            } else {
                // Touch: tap toggles pause/resume on the same row. Mouseenter
                // fires synthetically on tap and never gets a leave event,
                // so the previous behaviour stuck the marquee until the user
                // tapped outside.
                const onTap = () => {
                    tw.paused(!tw.paused());
                };
                row.addEventListener('click', onTap);
                cleanups.push(() => row.removeEventListener('click', onTap));
            }
        });

        return () => {
            cleanups.forEach((fn) => fn());
            tweens.forEach((t) => t.kill());
        };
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
                    {[...ROW_A, ...ROW_A, ...ROW_A].map((t, i) => (
                        // First copy of each row loads eagerly — they're visible
                        // immediately as the marquee starts.
                        <Card key={`a-${i}`} t={t} eager={i < ROW_A.length} />
                    ))}
                </div>
            </div>
            <div className="testi-row testi-row--reverse">
                <div ref={rowBRef} className="testi-track">
                    {[...ROW_B, ...ROW_B, ...ROW_B].map((t, i) => (
                        <Card key={`b-${i}`} t={t} eager={i < ROW_B.length} />
                    ))}
                </div>
            </div>
        </section>
    );
}
