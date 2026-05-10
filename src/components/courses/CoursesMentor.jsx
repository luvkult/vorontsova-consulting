'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const STATS = [
    { num: '15', label: 'лет в&nbsp;бизнесе' },
    { num: '120+', label: 'выпускниц' },
    { num: '50+', label: 'живых эфиров' },
    { num: '4.9', label: 'средняя оценка' },
];

export default function CoursesMentor() {
    const ref = useRef(null);
    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = ref.current?.querySelectorAll('[data-reveal]');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 24 });
        const tw = gsap.to(items, {
            opacity: 1, y: 0,
            stagger: 0.1, duration: 0.7, ease: 'power3.out',
            scrollTrigger: { trigger: ref.current, start: 'top 80%', toggleActions: 'play none none none' },
        });
        return () => { tw.scrollTrigger?.kill(); tw.kill(); };
    }, []);

    return (
        <section ref={ref} className="cm">
            <div className="cm__inner">
                <div className="cm__photo" data-reveal>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/mentor/maria-vorontsova.jpg" alt="Мария Воронцова" loading="lazy" decoding="async" />
                </div>
                <div className="cm__content">
                    <span className="cm__overline" data-reveal>Кто учит</span>
                    <h2 className="cm__title" data-reveal>
                        Мария <em>Воронцова</em>
                    </h2>
                    <p className="cm__role" data-reveal>Основатель школы · ментор · эксперт по запуску</p>
                    <blockquote className="cm__quote" data-reveal>
                        «Я начинала с нуля во Владивостоке — без бюджета, без связей, с одной идеей.
                        Сегодня помогаю женщинам пройти этот путь быстрее, не повторяя моих ошибок.»
                    </blockquote>
                    <ul className="cm__stats" data-reveal>
                        {STATS.map((s) => (
                            <li key={s.label} className="cm__stat">
                                <span className="cm__stat-num">{s.num}</span>
                                <span className="cm__stat-label" dangerouslySetInnerHTML={{ __html: s.label }} />
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}
