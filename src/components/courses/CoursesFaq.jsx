'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ITEMS = [
    { q: 'Когда открывается доступ к курсу?',
      a: 'Сразу после оплаты — вам приходит письмо со ссылкой и логином. Уроки разблокируются по расписанию (drip-content), чтобы вы не выгорели на первой неделе.' },
    { q: 'Можно ли учиться в своём темпе?',
      a: 'Да. Все материалы остаются у вас на год после старта. Можно ставить на паузу, возвращаться, пересматривать.' },
    { q: 'Как происходит оплата?',
      a: 'Картой любого банка через ЮKassa — российский платёжный шлюз. Сразу после оплаты приходит электронный чек по 54-ФЗ и ссылка на курс. Без подписок, без автоматических списаний.' },
    { q: 'Что если курс не подойдёт?',
      a: '14 дней на возврат полной стоимости — по ст. 32 «О защите прав потребителей». Без объяснений: написали в поддержку — вернули деньги.' },
    { q: 'Дадут чек для налогового вычета?',
      a: 'Да. Электронный чек по 54-ФЗ приходит сразу после оплаты. По нему можно получить социальный налоговый вычет 13% (ст. 219 НК РФ).' },
    { q: 'Я в найме / в декрете / нет опыта — справлюсь?',
      a: 'Программа рассчитана на полный ноль. Достаточно 3-5 часов в неделю. Большинство выпускниц совмещали учёбу с работой или детьми.' },
];

export default function CoursesFaq() {
    const ref = useRef(null);
    const [openIdx, setOpenIdx] = useState(0);

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const items = ref.current?.querySelectorAll('.cfaq__item');
        if (!items) return;
        gsap.set(items, { opacity: 0, y: 18 });
        const tw = gsap.to(items, {
            opacity: 1, y: 0,
            stagger: 0.06, duration: 0.5, ease: 'power3.out',
            scrollTrigger: { trigger: ref.current, start: 'top 85%', toggleActions: 'play none none none' },
        });
        return () => { tw.scrollTrigger?.kill(); tw.kill(); };
    }, []);

    return (
        <section ref={ref} className="cfaq">
            <div className="cfaq__inner">
                <header className="cfaq__head">
                    <span className="cfaq__overline">Частые вопросы</span>
                    <h2 className="cfaq__title">Про <em>оплату</em> и формат</h2>
                </header>
                <ul className="cfaq__list">
                    {ITEMS.map((it, i) => {
                        const isOpen = openIdx === i;
                        return (
                            <li key={it.q} className={`cfaq__item ${isOpen ? 'is-open' : ''}`}>
                                <button
                                    type="button"
                                    className="cfaq__q"
                                    aria-expanded={isOpen}
                                    onClick={() => setOpenIdx(isOpen ? -1 : i)}
                                >
                                    <span>{it.q}</span>
                                    <span className="cfaq__chevron" aria-hidden="true">
                                        <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="1,1 7,7 13,1" />
                                        </svg>
                                    </span>
                                </button>
                                <div className="cfaq__a-wrap">
                                    <p className="cfaq__a">{it.a}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
