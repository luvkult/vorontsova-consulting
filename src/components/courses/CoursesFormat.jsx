'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ITEMS = [
    { icon: '🎥', title: 'Видео-уроки', text: 'Доступ навсегда, можно смотреть в своём темпе на любом устройстве.' },
    { icon: '✍️', title: 'Домашние задания', text: 'Куратор проверяет каждую работу и даёт развёрнутый комментарий.' },
    { icon: '💬', title: 'Закрытый чат', text: 'Поддержка от наставников и одногруппниц 24/7 в Telegram.' },
    { icon: '🎤', title: 'Живые встречи', text: 'Раз в две недели — разбор кейсов с Марией Воронцовой и приглашёнными экспертами.' },
    { icon: '🎓', title: 'Сертификат', text: 'Электронный диплом школы с уникальным номером — для портфолио и LinkedIn.' },
];

export default function CoursesFormat() {
    const ref = useRef(null);
    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = ref.current?.querySelectorAll('.cf-card');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 28 });
        const tw = gsap.to(items, {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: ref.current, start: 'top 80%', toggleActions: 'play none none none' },
        });
        return () => { tw.scrollTrigger?.kill(); tw.kill(); };
    }, []);

    return (
        <section ref={ref} className="cf">
            <div className="cf__inner">
                <header className="cf__head">
                    <span className="cf__overline">Формат обучения</span>
                    <h2 className="cf__title">Как проходит <em>обучение</em></h2>
                </header>
                <div className="cf__grid">
                    {ITEMS.map((it) => (
                        <article key={it.title} className="cf-card">
                            <span className="cf-card__icon" aria-hidden="true">{it.icon}</span>
                            <h3 className="cf-card__title">{it.title}</h3>
                            <p className="cf-card__text">{it.text}</p>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
