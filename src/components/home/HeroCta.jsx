'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function HeroCta() {
    const ref = useRef(null);

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = ref.current?.querySelectorAll('[data-reveal]');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 24 });
        const tw = gsap.to(items, {
            opacity: 1,
            y: 0,
            stagger: 0.1,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: ref.current, start: 'top 90%', toggleActions: 'play none none none' },
        });
        return () => {
            tw.scrollTrigger?.kill();
            tw.kill();
        };
    }, []);

    return (
        <section ref={ref} className="hero-cta">
            <div className="hero-cta__inner">
                <p className="hero-cta__lead" data-reveal>
                    От&nbsp;идеи до&nbsp;первой выручки за&nbsp;6&nbsp;месяцев — вместе с&nbsp;командой школы.
                </p>
                <Link href="/courses" className="hero-cta__btn" data-reveal>
                    Начать зарабатывать
                </Link>
            </div>
        </section>
    );
}
