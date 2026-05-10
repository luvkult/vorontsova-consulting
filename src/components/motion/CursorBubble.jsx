'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';

// Bubble fires only where the action is non-obvious. Popups (Menu / Telegram)
// open on hover and need no extra hint; footer text-links are self-explanatory.
const LEGACY_LABEL = {
    '.logo-truus': 'На главную',
};
const LEGACY_SELECTOR = Object.keys(LEGACY_LABEL).join(', ');

export default function CursorBubble() {
    useEffect(() => {
        const cursorBubble = document.querySelector('.cursor-bubble');
        if (!cursorBubble) return;

        const xTo = gsap.quickTo(cursorBubble, 'x', { duration: 0.5, ease: 'power3' });
        const yTo = gsap.quickTo(cursorBubble, 'y', { duration: 0.5, ease: 'power3' });

        let active = null;
        gsap.set(cursorBubble, { rotation: -30 });

        const onMouseMove = (e) => {
            xTo(e.clientX + 13);
            yTo(e.clientY - 43);
        };

        const labelFor = (target) => {
            const labelled = target.closest('[data-cursor-bubble]');
            if (labelled) return labelled.getAttribute('data-cursor-bubble') || '';
            const legacy = target.closest(LEGACY_SELECTOR);
            if (legacy) {
                for (const sel of Object.keys(LEGACY_LABEL)) {
                    if (legacy.matches(sel)) return LEGACY_LABEL[sel];
                }
            }
            return null;
        };

        const onMouseOver = (e) => {
            const label = labelFor(e.target);
            if (label && active !== label) {
                active = label;
                cursorBubble.textContent = label;
                gsap.killTweensOf(cursorBubble, 'opacity,scale,rotation');
                gsap.to(cursorBubble, { opacity: 1, scale: 1, rotation: 0, duration: 1.2, delay: 0.05, ease: 'elastic.out(1, 0.45)' });
            } else if (!label && active) {
                active = null;
                gsap.killTweensOf(cursorBubble, 'opacity,scale,rotation');
                gsap.to(cursorBubble, { opacity: 1, scale: 0, rotation: -30, duration: 0.25, ease: 'sine.inOut' });
            }
        };

        const onMouseLeave = () => {
            if (active) {
                active = null;
                gsap.killTweensOf(cursorBubble, 'opacity,scale,rotation');
                gsap.to(cursorBubble, { opacity: 1, scale: 0, rotation: -30, duration: 0.25, ease: 'sine.inOut' });
            }
        };

        window.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseover', onMouseOver);
        document.addEventListener('mouseleave', onMouseLeave);

        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseover', onMouseOver);
            document.removeEventListener('mouseleave', onMouseLeave);
        };
    }, []);

    return <div className="cursor-bubble">click</div>;
}
