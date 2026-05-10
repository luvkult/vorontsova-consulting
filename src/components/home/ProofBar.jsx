'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ITEMS = [
    { num: '120', accent: '+', label: 'выпускниц' },
    { num: '4.9', accent: '/5', label: 'средняя оценка' },
    { num: '6', accent: ' мес.', label: 'до первой выручки' },
];

export default function ProofBar() {
    const sectionRef = useRef(null);

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = sectionRef.current?.querySelectorAll('.proof-bar__item');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 24 });
        const tw = gsap.to(items, {
            opacity: 1,
            y: 0,
            stagger: 0.12,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top 85%',
                toggleActions: 'play none none none',
            },
        });
        return () => {
            tw.scrollTrigger?.kill();
            tw.kill();
        };
    }, []);

    return (
        <section ref={sectionRef} className="proof-bar">
            <div className="proof-bar__inner">
                {ITEMS.map((it) => (
                    <div key={it.label} className="proof-bar__item">
                        <span className="proof-bar__num">
                            {it.num}
                            <em className="proof-bar__accent">{it.accent}</em>
                        </span>
                        <span className="proof-bar__label">{it.label}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}
