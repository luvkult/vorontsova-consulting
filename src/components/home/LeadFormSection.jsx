'use client';

import { useActionState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { createLeadInquiryAction } from '@/lib/actions/lead-inquiry';

const initial = {};

export default function LeadFormSection() {
    const sectionRef = useRef(null);
    const [state, action, pending] = useActionState(createLeadInquiryAction, initial);

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);
        const els = sectionRef.current?.querySelectorAll('[data-reveal]');
        if (!els) return;
        gsap.set(els, { opacity: 0, y: 28 });
        const tw = gsap.to(els, {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 80%', toggleActions: 'play none none none' },
        });
        return () => {
            tw.scrollTrigger?.kill();
            tw.kill();
        };
    }, []);

    return (
        <section ref={sectionRef} className="lead-cta">
            <div className="lead-cta__halo" aria-hidden="true" />
            <div className="lead-cta__inner">
                <div className="lead-cta__copy" data-reveal>
                    <span className="lead-cta__overline">Личная консультация</span>
                    <h2 className="lead-cta__title">
                        Не уверены, какая программа <em>ваша</em>?
                    </h2>
                    <p className="lead-cta__lead">
                        Свяжитесь с&nbsp;нами — и&nbsp;мы&nbsp;поможем.
                    </p>
                </div>

                <form action={action} className="lead-cta__form" data-reveal noValidate>
                    {state?.ok ? (
                        <div className="lead-cta__success">
                            <h3>Получили вашу заявку!</h3>
                            <p>Свяжемся в течение часа в рабочее время. Если срочно — пишите в&nbsp;
                                <a href="https://t.me/vorontsovadvij" target="_blank" rel="noopener noreferrer">Telegram</a>.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="lead-cta__group">
                                <label className="lead-cta__label" htmlFor="lead-name">Как к вам обращаться</label>
                                <input
                                    id="lead-name"
                                    name="name"
                                    autoComplete="given-name"
                                    defaultValue={state?.values?.name ?? ''}
                                    className="lead-cta__input"
                                    required
                                />
                                {state?.fieldErrors?.name ? <small className="lead-cta__err">{state.fieldErrors.name}</small> : null}
                            </div>
                            <div className="lead-cta__group">
                                <label className="lead-cta__label" htmlFor="lead-contact">Email или телефон</label>
                                <input
                                    id="lead-contact"
                                    name="contact"
                                    autoComplete="email"
                                    defaultValue={state?.values?.contact ?? ''}
                                    className="lead-cta__input"
                                    placeholder="@ или +7"
                                    required
                                />
                                {state?.fieldErrors?.contact ? <small className="lead-cta__err">{state.fieldErrors.contact}</small> : null}
                            </div>
                            <div className="lead-cta__group">
                                <label className="lead-cta__label" htmlFor="lead-topic">Что хочется обсудить <span className="lead-cta__opt">(опционально)</span></label>
                                <textarea
                                    id="lead-topic"
                                    name="topic"
                                    rows={3}
                                    defaultValue={state?.values?.topic ?? ''}
                                    placeholder="Коротко: где сейчас и что хочется через 6 месяцев"
                                    className="lead-cta__input lead-cta__input--area"
                                />
                            </div>
                            <label className="lead-cta__consent">
                                <input type="checkbox" name="consent" required />
                                <span>
                                    Согласна на обработку персональных данных по{' '}
                                    <Link href="/legal/privacy" className="lead-cta__link" target="_blank">политике</Link>{' '}
                                    (ФЗ-152).
                                </span>
                            </label>
                            {state?.fieldErrors?.consent ? <small className="lead-cta__err">{state.fieldErrors.consent}</small> : null}
                            {state?.error ? <div className="lead-cta__error">{state.error}</div> : null}
                            <button type="submit" disabled={pending} className="lead-cta__submit">
                                {pending ? 'Отправляем…' : 'Отправить заявку'}
                            </button>
                            <p className="lead-cta__hint">
                                Ответим в&nbsp;течение часа в&nbsp;рабочее время. В&nbsp;выходные — в&nbsp;понедельник.
                            </p>
                        </>
                    )}
                </form>
            </div>
        </section>
    );
}
