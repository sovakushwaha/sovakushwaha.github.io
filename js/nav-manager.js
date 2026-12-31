// Section navigation bar with a sliding marker for the section in view
export class NavManager {
    constructor() {
        this.entries = [];
        this.active = null;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    }

    init(config) {
        const items = Array.isArray(config.navigation) ? config.navigation : [];
        this.entries = items
            .map(item => ({ label: item?.label, section: document.getElementById(item?.target || '') }))
            .filter(entry => entry.label && entry.section && !entry.section.hidden);
        if (!this.entries.length) return;

        this.nav = document.createElement('nav');
        this.nav.className = 'site-nav';
        this.nav.setAttribute('aria-label', 'Page sections');

        this.marker = document.createElement('span');
        this.marker.className = 'site-nav-marker';
        this.marker.setAttribute('aria-hidden', 'true');
        this.nav.appendChild(this.marker);

        this.entries.forEach(entry => {
            const link = document.createElement('a');
            link.href = `#${entry.section.id}`;
            link.textContent = entry.label;
            link.addEventListener('click', event => {
                event.preventDefault();
                this.goTo(entry);
            });
            entry.link = link;
            this.nav.appendChild(link);
        });

        document.getElementById('main-content').before(this.nav);

        let queued = false;
        const queueUpdate = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                this.update();
            });
        };
        window.addEventListener('scroll', queueUpdate, { passive: true });
        window.addEventListener('resize', () => {
            this.moveMarker();
            queueUpdate();
        });
        document.fonts?.ready.then(() => this.moveMarker());

        this.update();
        const linked = this.entries.find(entry => `#${entry.section.id}` === window.location.hash);
        if (linked) setTimeout(() => linked.section.scrollIntoView(), 600);
    }

    goTo(entry) {
        entry.section.scrollIntoView({ behavior: this.reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
        window.history.replaceState(null, '', `#${entry.section.id}`);
        entry.section.tabIndex = -1;
        entry.section.focus({ preventScroll: true });
    }

    update() {
        const line = window.innerHeight * 0.35;
        const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        const current = atEnd
            ? this.entries[this.entries.length - 1]
            : this.entries.filter(entry => entry.section.getBoundingClientRect().top <= line).pop() || null;
        if (current === this.active) return;

        this.active?.link.removeAttribute('aria-current');
        this.active = current;
        current?.link.setAttribute('aria-current', 'location');
        this.moveMarker();
        document.dispatchEvent(new CustomEvent('sectionchange', { detail: current?.section.id || null }));
    }

    moveMarker() {
        const link = this.active?.link;
        this.marker.classList.toggle('visible', Boolean(link));
        if (!link) return;

        this.marker.style.width = `${link.offsetWidth}px`;
        this.marker.style.transform = `translateX(${link.offsetLeft}px)`;
        this.nav.scrollTo({
            left: link.offsetLeft - (this.nav.clientWidth - link.offsetWidth) / 2,
            behavior: this.reducedMotion.matches ? 'auto' : 'smooth'
        });
    }
}
