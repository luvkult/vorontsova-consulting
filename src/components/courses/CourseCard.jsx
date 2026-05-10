'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { COURSE_META } from '@/lib/course-meta';

// NBSP between number and currency keeps "14 900 ₽" on one line
const formatPrice = (rub) => new Intl.NumberFormat('ru-RU').format(rub) + ' ₽';

export default function CourseCard({ course }) {
    const meta = COURSE_META[course.slug] ?? {};
    const accent = meta.accent ?? 'pink';
    const cardRef = useRef(null);
    const blobRef = useRef(null);

    useEffect(() => {
        const card = cardRef.current;
        const blob = blobRef.current;
        if (!card || !blob) return;

        // Slow ambient breathing — base motion, never stops
        const idle = gsap.to(blob, {
            keyframes: [
                { x: '-6%', y: '4%', scale: 1.05, rotation: 8 },
                { x: '5%', y: '-5%', scale: 0.95, rotation: -6 },
                { x: '0%', y: '0%', scale: 1, rotation: 0 },
            ],
            duration: 14,
            repeat: -1,
            ease: 'sine.inOut',
        });

        // Cursor follow — only on devices with hover
        const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
        if (!mq.matches) return () => idle.kill();

        const onMove = (e) => {
            const r = card.getBoundingClientRect();
            const dx = ((e.clientX - r.left) / r.width - 0.5) * 40;
            const dy = ((e.clientY - r.top) / r.height - 0.5) * 40;
            gsap.to(blob, { x: dx + '%', y: dy + '%', scale: 1.18, duration: 1.1, ease: 'power3.out', overwrite: 'auto' });
        };
        const onLeave = () => {
            gsap.to(blob, { x: 0, y: 0, scale: 1, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
        };
        card.addEventListener('mousemove', onMove);
        card.addEventListener('mouseleave', onLeave);
        return () => {
            card.removeEventListener('mousemove', onMove);
            card.removeEventListener('mouseleave', onLeave);
            idle.kill();
        };
    }, []);

    return (
        <Link
            ref={cardRef}
            href={`/courses/${course.slug}`}
            className={`vc-card vc-card--${accent}`}
        >
            <span className="vc-card__bg" aria-hidden="true">
                <span ref={blobRef} className={`vc-card__blob vc-card__blob--${accent}`} />
                <span className="vc-card__noise" />
            </span>

            <div className="vc-card__head">
                <span className="vc-card__kicker">{meta.kicker}</span>
                {meta.ribbon ? (
                    <span className="vc-card__ribbon" aria-hidden="true">{meta.ribbon}</span>
                ) : null}
            </div>

            <h2 className="vc-card__title">{meta.titleOverride ?? course.title}</h2>

            <p className="vc-card__editorial">{meta.editorial ?? course.summary}</p>

            <div className="vc-card__foot">
                <div className="vc-card__price-line">
                    <span className="vc-card__price">{formatPrice(course.priceRub)}</span>
                    {meta.priceNote ? (
                        <svg className="vc-card__price-arrow" width="64" height="32" viewBox="0 0 64 32" fill="none" aria-hidden="true">
                            <path d="M2 28 C 12 8, 32 6, 60 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                            <path d="M52 2 L60 6 L54 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                    ) : null}
                    {meta.priceNote ? (
                        <span className="vc-card__price-note">{meta.priceNote}</span>
                    ) : null}
                </div>
                <span className="vc-card__cta">
                    <span>К программе</span>
                    <svg width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
                        <path d="M1 7 H 20 M 14 1 L 20 7 L 14 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </span>
            </div>
        </Link>
    );
}
