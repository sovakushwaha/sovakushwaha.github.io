// A small animated robot guide that watches the cursor, naps, and comments on each section
export class CompanionManager {
    constructor() {
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        this.smallScreen = window.matchMedia('(max-width: 768px)');
        this.seen = new Set();
        this.quipIndex = 0;
        this.asleep = false;
    }

    init(config) {
        const companion = config.companion;
        if (!companion?.enabled || sessionStorage.getItem('companion') === 'hidden') return;
        this.lines = companion;

        this.root = document.createElement('div');
        this.root.className = 'companion';
        this.root.innerHTML = `
            <div class="companion-bubble">
                <span class="companion-text"></span>
                <button class="companion-hide" type="button" aria-label="Hide the robot guide" title="Hide">&times;</button>
            </div>
            <button class="companion-body" type="button" aria-label="Say hello to the robot guide">
                <svg viewBox="0 0 96 112" aria-hidden="true">
                    <ellipse class="companion-shadow" cx="48" cy="106" rx="22" ry="4"></ellipse>
                    <g class="companion-float">
                        <g class="companion-antenna">
                            <path d="M48 24V13" stroke-width="3" stroke-linecap="round"></path>
                            <circle cx="48" cy="9" r="5"></circle>
                        </g>
                        <path class="companion-arm companion-arm-left" d="M17 68q-9 4-9 13"></path>
                        <path class="companion-arm companion-arm-right" d="M79 68q9 4 9 13"></path>
                        <rect class="companion-shell" x="14" y="24" width="68" height="66" rx="28"></rect>
                        <rect class="companion-screen" x="22" y="36" width="52" height="36" rx="16"></rect>
                        <g class="companion-eyes">
                            <rect x="33" y="45" width="8" height="14" rx="4"></rect>
                            <rect x="55" y="45" width="8" height="14" rx="4"></rect>
                        </g>
                        <g class="companion-happy">
                            <path d="M31 55q6-9 12 0"></path>
                            <path d="M53 55q6-9 12 0"></path>
                        </g>
                        <path class="companion-smile" d="M44 64q4 3.5 8 0"></path>
                        <circle class="companion-heart" cx="48" cy="81" r="3.5"></circle>
                    </g>
                    <g class="companion-zzz"><text x="74" y="26">z</text><text x="82" y="15">z</text></g>
                </svg>
            </button>
        `;
        document.body.appendChild(this.root);

        this.text = this.root.querySelector('.companion-text');
        this.body = this.root.querySelector('.companion-body');
        this.body.addEventListener('click', () => this.poke());
        this.root.querySelector('.companion-hide').addEventListener('click', () => this.hide());

        if (this.reducedMotion.matches) return;

        this.watchPointer();
        this.watchScroll();
        this.scheduleBlink();
        this.stayAwake();
        ['pointermove', 'pointerdown', 'scroll', 'keydown'].forEach(type => {
            window.addEventListener(type, () => this.stayAwake(), { passive: true });
        });

        document.addEventListener('sectionchange', event => this.introduce(event.detail));
        this.themeObserver = new MutationObserver(() => {
            const dark = document.documentElement.dataset.theme === 'dark';
            this.say(dark ? this.lines.dark : this.lines.light);
        });
        this.themeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] });

        setTimeout(() => {
            this.play('wave', 1800);
            const greeting = this.smallScreen.matches ? this.lines.greeting_small : this.lines.greeting;
            if (!this.seen.size) this.say(greeting, 6000);
        }, 1400);
    }

    say(line, duration = 4800) {
        if (!line || !this.root) return;
        clearTimeout(this.quietTimer);
        this.text.textContent = line;
        this.root.classList.add('talking');
        this.quietTimer = setTimeout(() => this.root.classList.remove('talking'), duration);
    }

    play(name, duration) {
        this.root.classList.remove(name);
        void this.root.offsetWidth;
        this.root.classList.add(name);
        setTimeout(() => this.root.classList.remove(name), duration);
    }

    // Waits until the visitor settles on a section, and introduces each one only once.
    // On small screens it stays quiet until tapped, so the bubble never covers content.
    introduce(sectionId) {
        clearTimeout(this.introTimer);
        this.section = sectionId;
        const line = this.lines.sections?.[sectionId];
        if (!line || this.seen.has(sectionId) || this.smallScreen.matches) return;
        this.introTimer = setTimeout(() => {
            this.seen.add(sectionId);
            this.say(line);
        }, 700);
    }

    poke() {
        const quips = this.lines.quips || [];
        this.play('hop', 700);
        this.play('happy', 1600);

        const line = this.lines.sections?.[this.section];
        if (line && !this.seen.has(this.section)) {
            this.seen.add(this.section);
            this.say(line);
            return;
        }
        if (quips.length) this.say(quips[this.quipIndex++ % quips.length]);
    }

    watchPointer() {
        let queued = false;
        window.addEventListener('pointermove', event => {
            if (queued) return;
            queued = true;
            const { clientX, clientY } = event;
            requestAnimationFrame(() => {
                queued = false;
                const box = this.body.getBoundingClientRect();
                const dx = clientX - (box.left + box.width / 2);
                const dy = clientY - (box.top + box.height / 2);
                const distance = Math.hypot(dx, dy) || 1;
                const reach = Math.min(distance / 60, 1);
                this.look((dx / distance) * 7 * reach, (dy / distance) * 5 * reach);
            });
        }, { passive: true });
    }

    look(x, y) {
        this.root.style.setProperty('--look-x', `${x.toFixed(1)}px`);
        this.root.style.setProperty('--look-y', `${y.toFixed(1)}px`);
    }

    // Leans into the scroll, then settles upright.
    watchScroll() {
        let last = window.scrollY;
        window.addEventListener('scroll', () => {
            const speed = window.scrollY - last;
            last = window.scrollY;
            const lean = Math.max(-14, Math.min(14, speed * 0.25));
            this.root.style.setProperty('--lean', `${lean.toFixed(1)}deg`);
            clearTimeout(this.leanTimer);
            this.leanTimer = setTimeout(() => this.root.style.setProperty('--lean', '0deg'), 90);
        }, { passive: true });
    }

    scheduleBlink() {
        this.blinkTimer = setTimeout(() => {
            if (!this.asleep) this.play('blink', 160);
            this.scheduleBlink();
        }, 2200 + Math.random() * 3600);
    }

    stayAwake() {
        clearTimeout(this.sleepTimer);
        if (this.asleep) {
            this.asleep = false;
            this.root.classList.remove('asleep');
            this.play('hop', 700);
            this.say(this.lines.wake, 2600);
        }
        this.sleepTimer = setTimeout(() => {
            this.asleep = true;
            this.look(0, 0);
            this.root.classList.remove('talking');
            this.root.classList.add('asleep');
        }, 30000);
    }

    hide() {
        sessionStorage.setItem('companion', 'hidden');
        [this.quietTimer, this.introTimer, this.leanTimer, this.blinkTimer, this.sleepTimer].forEach(clearTimeout);
        this.themeObserver?.disconnect();
        this.root.style.display = 'none';
    }
}
