'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ITEMS = [
    {
        q: 'У меня нет времени',
        a: '3-5 часов в неделю — достаточно. Уроки разбиты на короткие модули, можно учиться в дороге, между делами и на выходных. Все записи сохраняются на год.',
    },
    {
        q: 'Я ничего не понимаю в маркетинге',
        a: 'Все термины разбираем с нуля. Программа рассчитана на тех, кто никогда не запускал бизнес — ни единого «инфобиз-волшебства», только конкретные шаги.',
    },
    {
        q: 'А вдруг не подойдёт',
        a: '14 дней на возврат полной стоимости — по ст. 32 Закона «О защите прав потребителей». Без объяснений причин, без скандалов: написали в поддержку — вернули деньги.',
    },
    {
        q: 'Мне 40+, поздно начинать?',
        a: 'Средний возраст наших выпускниц — 38. Зрелый опыт, чёткие границы, понимание чего хочется — это преимущество, а не препятствие. На любом курсе у нас есть участницы 45+.',
    },
    {
        q: 'Не хочу публичности и блогерства',
        a: 'Личный бренд ≠ блогер. Можно строить устойчивое дело без сторис и публичных выступлений. Покажем десятки моделей: офлайн-услуги, B2B, продукты, партнёрства.',
    },
];

export default function Faq() {
    const sectionRef = useRef(null);
    const [openIdx, setOpenIdx] = useState(0);

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = sectionRef.current?.querySelectorAll('.faq__item');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 20 });
        const tw = gsap.to(items, {
            opacity: 1,
            y: 0,
            stagger: 0.07,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 85%', toggleActions: 'play none none none' },
        });
        return () => {
            tw.scrollTrigger?.kill();
            tw.kill();
        };
    }, []);

    return (
        <section ref={sectionRef} className="faq">
            <div className="faq__inner">
                <header className="faq__head">
                    <span className="faq__overline">Частые вопросы</span>
                    <h2 className="faq__title">
                        Что обычно <em>спрашивают</em>
                    </h2>
                </header>
                <ul className="faq__list">
                    {ITEMS.map((it, i) => {
                        const isOpen = openIdx === i;
                        return (
                            <li key={it.q} className={`faq__item ${isOpen ? 'is-open' : ''}`}>
                                <button
                                    type="button"
                                    className="faq__q"
                                    aria-expanded={isOpen}
                                    onClick={() => setOpenIdx(isOpen ? -1 : i)}
                                >
                                    <span>{it.q}</span>
                                    <span className="faq__chevron" aria-hidden="true">
                                        <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="1,1 7,7 13,1" />
                                        </svg>
                                    </span>
                                </button>
                                <div className="faq__a-wrap">
                                    <p className="faq__a">{it.a}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
