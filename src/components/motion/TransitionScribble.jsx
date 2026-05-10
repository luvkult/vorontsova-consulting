'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ANIMATION_CONFIG } from '@/lib/animation';

export default function TransitionScribble() {
    const router = useRouter();

    useEffect(() => {
        const transitionScribblePath = document.querySelector('.transition-scribble path');
        const transitionScribbleSvg = document.querySelector('.transition-scribble');
        if (!transitionScribblePath || !transitionScribbleSvg) return;

        // Restrict scribble to the three brand identity colors only.
        const transitionColors = [
            'var(--brand-pink-light)',
            'var(--brand-blue-light)',
            'var(--brand-cyan-solid)',
        ];

        // opts: { initial?: boolean; onPeak?: () => void }
        const runScribbleAnimation = (e, opts = {}) => {
            if (e) e.preventDefault?.();
            if (gsap.isTweening(transitionScribblePath) || gsap.isTweening(transitionScribbleSvg) || document.body.classList.contains('is-transitioning')) return;

            const isInitial = !!opts.initial;
            const splashCover = isInitial ? document.getElementById('splash-cover') : null;

            const config = ANIMATION_CONFIG.transitionScribble;
            const durIn = config.durationIn || 0.8;
            const durOut = config.durationOut || 1.5;

            gsap.set(transitionScribbleSvg, { scale: config.scale });

            const pathLength = transitionScribblePath.getTotalLength();
            const l = pathLength + 5;

            const randomColor = transitionColors[Math.floor(Math.random() * transitionColors.length)];
            transitionScribbleSvg.style.color = randomColor;

            // Cyan is the only "light" of the three — black logo against it, white otherwise.
            const lightColors = ['var(--brand-cyan-solid)'];
            const logoColor = lightColors.includes(randomColor) ? '#000' : '#fff';

            // Cloned-logo overlay shown during the transition (skipped on initial paint
            // since the splash cover already shows it).
            let transitionLogo = null;
            if (!isInitial) {
                transitionLogo = document.querySelector('.transition-logo');
                if (!transitionLogo) {
                    transitionLogo = document.createElement('div');
                    transitionLogo.className = 'transition-logo';
                    // Cover full viewport, center child via flex — guarantees the logo
                    // sits at the optical center regardless of its intrinsic ratio.
                    transitionLogo.style.cssText = [
                        'position:fixed',
                        'inset:0',
                        'display:flex',
                        'justify-content:center',
                        'align-items:center',
                        'z-index:10000',
                        'pointer-events:none',
                        'opacity:0',
                    ].join(';');
                    const img = document.createElement('img');
                    // Header logo (lighter, with brand symbol) reads better on light
                    // scribble colors (cyan) than the splash wordmark.
                    img.src = '/logos/transition.png';
                    img.alt = '';
                    img.style.cssText = 'width: min(420px, 60vw); height: auto; display: block;';
                    transitionLogo.appendChild(img);
                    document.body.appendChild(transitionLogo);
                }
            }

            gsap.set(transitionScribblePath, { strokeDasharray: l, strokeDashoffset: l, strokeWidth: config.strokeWidthStart, opacity: 1 });
            gsap.set(transitionScribbleSvg, { opacity: 1, x: 0, y: 0, rotation: 0 });
            if (transitionLogo) gsap.set(transitionLogo, { opacity: 0, scale: 1 });

            document.body.classList.add('is-transitioning');
            const cursorBubble = document.querySelector('.cursor-bubble');
            if (cursorBubble) gsap.to(cursorBubble, { opacity: 0, duration: 0.2 });

            const drawTl = gsap.timeline({
                onComplete: () => {
                    document.body.classList.remove('is-transitioning');
                    gsap.set(transitionScribblePath, { strokeWidth: '0%' });
                    if (transitionLogo) gsap.set(transitionLogo, { opacity: 0 });
                    // NEVER call splashCover.remove() — that node is owned by RootLayout,
                    // mutating it externally breaks React reconciliation on next navigation
                    // (NotFoundError: insertBefore/removeChild). Hide via CSS instead.
                    if (splashCover) {
                        splashCover.style.visibility = 'hidden';
                        splashCover.style.pointerEvents = 'none';
                        splashCover.style.opacity = '0';
                    }
                    // Re-enable scrolling once the intro splash is gone.
                    document.documentElement.classList.remove('is-splashing');
                    document.body.classList.remove('is-splashing');
                }
            });

            drawTl.to(transitionScribblePath, { strokeDashoffset: 0, duration: durIn, ease: 'power1.inOut' }, 0);
            drawTl.to(transitionScribblePath, { strokeWidth: config.strokeWidthMax, duration: durIn, ease: 'power2.inOut' }, 0);

            // Peak — scroll-to-top + caller's navigation hook.
            drawTl.call(() => {
                const lenis = window.__lenis;
                if (lenis) lenis.scrollTo(0, { immediate: true });
                else window.scrollTo(0, 0);
                if (typeof opts.onPeak === 'function') {
                    try { opts.onPeak(); } catch (err) { console.error('[transition] onPeak failed', err); }
                }
            }, null, durIn);

            drawTl.to(transitionScribblePath, { strokeDashoffset: -l, duration: durOut, ease: 'power2.inOut' }, durIn);
            drawTl.to(transitionScribblePath, { strokeWidth: config.strokeWidthStart, duration: durOut, ease: 'power2.inOut' }, durIn);

            if (transitionLogo) {
                drawTl.set(transitionLogo, { autoAlpha: 0 }, 0);
                drawTl.to(transitionLogo, {
                    autoAlpha: 1, duration: durIn * 0.5, ease: 'power2.out',
                    onStart: () => {
                        gsap.to(transitionLogo.querySelector('img'), { rotation: 5, duration: 0.15, repeat: -1, yoyo: true, ease: 'steps(1)', overwrite: 'auto' });
                    }
                }, durIn * 0.5);

                drawTl.set(transitionLogo, {
                    autoAlpha: 0,
                    onComplete: () => {
                        gsap.killTweensOf(transitionLogo.querySelector('img'));
                        gsap.set(transitionLogo.querySelector('img'), { rotation: 0 });
                    }
                }, durIn + (durOut * 0.48));
            }

            // Initial-load only: fade splash overlay just past peak scribble coverage.
            if (splashCover) {
                drawTl.to(splashCover, {
                    opacity: 0,
                    duration: 0.55,
                    ease: 'power2.inOut',
                    onComplete: () => { splashCover.style.pointerEvents = 'none'; }
                }, durIn);
            }
        };

        // Logo click → replay scribble (signature gesture from perfect_project).
        const logoEl = document.querySelector('.logo-truus');
        if (logoEl) logoEl.addEventListener('click', runScribbleAnimation);

        // Global delegation: intercept same-origin link clicks → scribble + SPA navigation.
        const onAnchorClick = (e) => {
            // Modifiers, middle-click, target=_blank, opt-out attribute → let browser handle.
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest('a');
            if (!a) return;
            if (a.target && a.target !== '_self') return;
            if (a.dataset.noTransition === 'true') return;
            const href = a.getAttribute('href');
            if (!href) return;
            // External / non-navigational
            if (!href.startsWith('/') || href.startsWith('//')) return;
            if (href.startsWith('/api/')) return;
            // Same path = no-op
            const targetPath = href.split('?')[0].split('#')[0];
            if (targetPath === window.location.pathname) return;
            // Scribble already running — ignore double-click.
            if (document.body.classList.contains('is-transitioning')) {
                e.preventDefault();
                return;
            }
            // preventDefault — disable native browser navigation.
            // stopPropagation — keep next/link's own onClick from running before our
            // scribble plays (it would synchronously router.push and skip the animation).
            e.preventDefault();
            e.stopPropagation();
            runScribbleAnimation(null, {
                onPeak: () => {
                    try {
                        ScrollTrigger.getAll().forEach((t) => t.kill(true));
                    } catch (err) {
                        console.error('[transition] ScrollTrigger cleanup failed', err);
                    }
                    router.push(href);
                },
            });
        };
        // Capture phase — fires BEFORE next/link's own onClick handler. Without
        // capture:true the Link navigates immediately and the scribble never plays.
        document.addEventListener('click', onAnchorClick, true);

        // Auto-run on first paint as preloader scribble — fades splash cover when complete.
        const timer = setTimeout(() => runScribbleAnimation(null, { initial: true }), 50);

        // Failsafe: even if the scribble timeline never reaches onComplete
        // (extension blocks GSAP, low-perf device, route remount during
        // animation), unlock scroll after a generous timeout so the page
        // is never permanently frozen behind an invisible loader.
        const scrollSafetyTimer = setTimeout(() => {
            document.documentElement.classList.remove('is-splashing');
            document.body.classList.remove('is-splashing');
        }, 6000);

        return () => {
            if (logoEl) logoEl.removeEventListener('click', runScribbleAnimation);
            document.removeEventListener('click', onAnchorClick, true);
            clearTimeout(timer);
            clearTimeout(scrollSafetyTimer);
        };
    }, [router]);

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="100%"
            viewBox="0 0 3222 3114"
            fill="none"
            preserveAspectRatio="none"
            className="transition-scribble"
        >
            <path
                d="M299.654 453.865C505.574 319.225 711.494 184.585 836.054 109.945C960.614 35.3048 997.574 24.7448 944.014 110.385C890.454 196.025 745.254 378.185 571.454 634.385C397.654 890.585 199.654 1215.3 110.854 1382.58C22.0544 1549.86 48.4544 1549.86 77.8944 1540.62C107.334 1531.38 139.014 1512.9 367.854 1319.9C596.694 1126.9 1021.73 759.945 1255.21 555.065C1488.69 350.185 1517.73 318.505 1527.41 306.145C1537.09 293.785 1526.53 301.705 1346.85 618.625C1167.17 935.545 818.694 1561.22 635.214 1896.74C451.734 2232.26 443.814 2258.66 447.654 2268.3C451.494 2277.94 467.334 2270.02 511.134 2236.9C554.934 2203.78 626.214 2145.7 966.534 1817.46C1306.85 1489.22 1914.05 892.585 2263.81 557.505C2613.57 222.425 2687.49 166.985 2741.41 129.185C2795.33 91.3848 2827.01 72.9048 2843.33 67.3448C2859.65 61.7848 2859.65 69.7048 2849.09 96.2248C2838.53 122.745 2817.41 167.625 2584.77 544.505C2352.13 921.385 1370.37 2165.43 1139.25 2537.83C908.134 2910.23 902.854 2926.07 902.774 2939.51C902.694 2952.95 907.974 2963.51 1255.21 2613.87C1602.45 2264.23 2829.73 1017.54 2903.53 1071.46C2977.33 1125.38 2176.12 2817.04 2128 3037C2079.88 3256.96 2911.24 2018.56 3172 1793"
                stroke="currentColor"
                strokeLinecap="round"
                style={{ strokeWidth: '0%', strokeDashoffset: '0.001', strokeDasharray: '0px, 999999px' }}
            />
        </svg>
    );
}
