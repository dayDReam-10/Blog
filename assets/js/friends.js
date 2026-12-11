(() => {
    'use strict';
    const root = document.documentElement;
    let started = false;
    let transition = null;
    root.classList.add('friends-entry-pending');
    const start = () => {
        if (started) return;
        started = true;
        root.classList.remove('friends-entry-pending');
        root.classList.add('friends-entry-running');
        // Release filled animation layers once every entry has settled.
        setTimeout(() => root.classList.remove('friends-entry-running'), 1700);
    };
    window.addEventListener('pagereveal', event => {
        transition = event.viewTransition;
        if (transition) transition.finished.then(start, start);
    });
    document.addEventListener('DOMContentLoaded', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!transition) start();
        }));
    }, { once: true });
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            started = false;
            root.classList.remove('friends-entry-running');
            root.classList.add('friends-entry-pending');
            requestAnimationFrame(() => { if (!transition) start(); });
        }
    });
    // Keep content accessible if a browser abandons a navigation transition.
    setTimeout(start, 3000);
})();
