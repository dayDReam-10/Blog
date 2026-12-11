(() => {
    'use strict';
    const background = document.querySelector('.landing-background');
    if (!background) return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
    let x = 0, y = 0, targetX = 0, targetY = 0, frame = null;
    const draw = () => {
        x += (targetX - x) * .08;
        y += (targetY - y) * .08;
        background.style.setProperty('--background-x', x + 'px');
        background.style.setProperty('--background-y', y + 'px');
        frame = Math.abs(targetX - x) + Math.abs(targetY - y) > .05
            ? requestAnimationFrame(draw) : null;
    };
    const move = (nextX, nextY) => {
        targetX = nextX;
        targetY = nextY;
        if (frame === null) frame = requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', (event) => {
        if (!motion.matches) return;
        move((event.clientX / window.innerWidth - .5) * -40,
            (event.clientY / window.innerHeight - .5) * -40);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => move(0, 0));
    motion.addEventListener('change', () => move(0, 0));
    const controls = document.querySelector('.tilt-controls');
    const toggle = document.getElementById('tilt-toggle');
    const toggleLabel = toggle.querySelector('.tilt-button-label');
    const calibrate = document.getElementById('tilt-calibrate');
    const status = document.getElementById('tilt-status');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = matchMedia('(pointer: coarse)');
    const compact = matchMedia('(max-width: 760px)');
    let enabled = false, requesting = false, baseline = null, sensorTimer = null;
    const delta = (angle, origin) => ((angle - origin + 540) % 360) - 180;
    const clamp = value => Math.max(-14, Math.min(14, value));
    const stopTilt = (message = '') => {
        enabled = false;
        clearTimeout(sensorTimer);
        window.removeEventListener('deviceorientation', orient);
        delete document.body.dataset.tiltActive;
        baseline = null;
        toggle.setAttribute('aria-pressed', 'false');
        toggleLabel.textContent = '开启倾斜视差';
        calibrate.hidden = true;
        status.textContent = message;
        move(0, 0);
    };
    const orient = event => {
        if (!enabled || document.hidden || reduced.matches ||
            !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
        clearTimeout(sensorTimer);
        if (!baseline) {
            baseline = { beta: event.beta, gamma: event.gamma };
            status.textContent = '已校准，轻轻倾斜手机';
        }
        const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
        const horizontal = delta(event.gamma, baseline.gamma);
        const vertical = delta(event.beta, baseline.beta);
        move(clamp(-(horizontal * Math.cos(angle) + vertical * Math.sin(angle)) * .6),
            clamp(-(vertical * Math.cos(angle) - horizontal * Math.sin(angle)) * .6));
    };
    const armTimeout = () => {
        clearTimeout(sensorTimer);
        sensorTimer = setTimeout(() => stopTilt('未收到传感器数据，请检查浏览器权限'), 7000);
    };
    const refreshControls = () => {
        // Some mobile webviews report a fine/no pointer or hide the sensor API
        // until a user gesture. Keep the discoverable control visible by viewport.
        controls.hidden = reduced.matches;
        if (controls.hidden && enabled) stopTilt();
    };
    toggle.addEventListener('click', async () => {
        if (enabled) { stopTilt(); return; }
        if (requesting || reduced.matches) return;
        if (!('DeviceOrientationEvent' in window)) {
            status.textContent = '此浏览器不支持方向传感器，请用手机系统浏览器打开';
            return;
        }
        if (!window.isSecureContext) {
            status.textContent = '请使用 HTTPS 网站开启倾斜视差';
            return;
        }
        requesting = true;
        toggle.disabled = true;
        try {
            if (typeof DeviceOrientationEvent.requestPermission === 'function' &&
                await DeviceOrientationEvent.requestPermission() !== 'granted') {
                status.textContent = '未获得权限，背景保持静止';
                return;
            }
            if (reduced.matches || (!touch.matches && !compact.matches)) return;
            enabled = true;
            baseline = null;
            document.body.dataset.tiltActive = '';
            toggle.setAttribute('aria-pressed', 'true');
            toggleLabel.textContent = '关闭倾斜视差';
            calibrate.hidden = false;
            status.textContent = '保持自然握姿，正在校准…';
            window.addEventListener('deviceorientation', orient, { passive: true });
            armTimeout();
        } catch {
            stopTilt('无法开启传感器，请检查浏览器权限');
        } finally {
            requesting = false;
            toggle.disabled = false;
        }
    });
    calibrate.addEventListener('click', () => {
        baseline = null;
        move(0, 0);
        status.textContent = '保持自然握姿，正在校准…';
        armTimeout();
    });
    screen.orientation?.addEventListener('change', () => { baseline = null; move(0, 0); });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            clearTimeout(sensorTimer);
            cancelAnimationFrame(frame);
            frame = null;
        } else if (enabled) {
            baseline = null;
            move(0, 0);
            armTimeout();
        }
    });
    window.addEventListener('pagehide', () => stopTilt());
    reduced.addEventListener('change', refreshControls);
    touch.addEventListener('change', refreshControls);
    refreshControls();
})();
