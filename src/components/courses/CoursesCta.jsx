import Link from 'next/link';

export default function CoursesCta() {
    return (
        <section className="cc-cta">
            <div className="cc-cta__inner">
                <div className="cc-cta__halo" aria-hidden="true" />
                <h2 className="cc-cta__title">
                    Не нашли <em>свою</em>?
                </h2>
                <p className="cc-cta__lead">
                    Оставьте контакт — Мария свяжется в&nbsp;течение часа и&nbsp;подберёт программу под вашу задачу.
                </p>
                <div className="cc-cta__btns">
                    <Link href="/contacts" className="cc-cta__btn cc-cta__btn--primary">
                        Подобрать программу
                    </Link>
                    <a
                        href="https://t.me/vorontsovadvij"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cc-cta__btn cc-cta__btn--secondary"
                    >
                        Написать в&nbsp;Telegram
                    </a>
                </div>
            </div>
        </section>
    );
}
