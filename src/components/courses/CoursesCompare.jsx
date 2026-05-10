'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const formatPrice = (rub) => new Intl.NumberFormat('ru-RU').format(rub) + ' ₽';

export default function CoursesCompare({ courses }) {
    const ref = useRef(null);
    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        gsap.set(ref.current, { opacity: 0, y: 24 });
        const tw = gsap.to(ref.current, {
            opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
            scrollTrigger: { trigger: ref.current, start: 'top 85%', toggleActions: 'play none none none' },
        });
        return () => { tw.scrollTrigger?.kill(); tw.kill(); };
    }, []);

    return (
        <section ref={ref} className="cc">
            <div className="cc__inner">
                <header className="cc__head">
                    <span className="cc__overline">Сравнение программ</span>
                    <h2 className="cc__title">Какая программа <em>ваша</em></h2>
                </header>
                <div className="cc__table-wrap">
                    <table className="cc__table">
                        <thead>
                            <tr>
                                <th></th>
                                {courses.map((c) => (
                                    <th key={c.id}>{c.title}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">Длительность</th>
                                {courses.map((c) => (
                                    <td key={c.id}>{Math.round(c.durationDays / 30)} мес.</td>
                                ))}
                            </tr>
                            <tr>
                                <th scope="row">Уроков</th>
                                {courses.map((c) => (
                                    <td key={c.id}>{c.lessonsCount ?? '—'}</td>
                                ))}
                            </tr>
                            <tr>
                                <th scope="row">Домашки</th>
                                {courses.map((c) => (
                                    <td key={c.id}>{c.homeworkCount ?? '—'}</td>
                                ))}
                            </tr>
                            <tr>
                                <th scope="row">Менторинг 1-на-1</th>
                                {courses.map((c) => (
                                    <td key={c.id}>{c.slug === 'mentoring-1-na-1' ? '✓' : '—'}</td>
                                ))}
                            </tr>
                            <tr>
                                <th scope="row">Сертификат</th>
                                {courses.map((c) => <td key={c.id}>✓</td>)}
                            </tr>
                            <tr className="cc__price-row">
                                <th scope="row">Стоимость</th>
                                {courses.map((c) => (
                                    <td key={c.id}>{formatPrice(c.priceRub)}</td>
                                ))}
                            </tr>
                            <tr>
                                <th></th>
                                {courses.map((c) => (
                                    <td key={c.id}>
                                        <Link href={`/courses/${c.slug}`} className="cc__cta">К курсу →</Link>
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
