/* A short tour for a first visit. Each step spotlights the part of the page it describes.
   It never starts, pauses or changes a game. */
(() => {
    const key = 'random-event-dice-tour-seen';
    const root = document.documentElement;
    const app = document.querySelector('.app-container');
    const settings = document.getElementById('settings-content');
    const actionBar = document.querySelector('.action-buttons');
    const modal = document.getElementById('tour-modal');
    const spotlight = document.getElementById('tour-spotlight');
    const card = modal.querySelector('.tour-content');
    const body = modal.querySelector('.tour-body');
    const openButton = document.getElementById('tour-btn');
    const skip = document.getElementById('tour-skip');
    const back = document.getElementById('tour-back');
    const next = document.getElementById('tour-next');
    const test = document.getElementById('tour-test');
    const pauseFirst = document.getElementById('tour-pause-first');
    const testResult = document.getElementById('tour-test-result');
    const steps = Array.from(modal.querySelectorAll('.tour-step'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const GAP = 12, PAD = 6, GLIDE_MS = 350, CARD_WIDTH = 440;

    let current = 0;
    let before = null;          // Settings state and scroll position to put back
    let frame = 0;
    let spot = null;            // What is on screen now, in viewport coordinates
    let cardAt = null;
    let cardGoal = null;
    let glide = null;           // { start, spot, card, scroll, scrollGoal }
    let last = null;            // The layout at the last frame, to notice changes

    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const barIsFixed = () => getComputedStyle(actionBar).position === 'fixed';

    // The visible area. "inner" keeps clear of the screen edges and safe areas.
    function getArea() {
        const box = modal.getBoundingClientRect();
        const area = { top: box.top, left: box.left, right: box.right, bottom: box.bottom };
        const view = window.visualViewport;
        // Browser toolbars shrink the visual viewport. Ignore it while pinch-zoomed.
        if (view && Math.abs(view.scale - 1) < .01) {
            area.top = Math.max(area.top, view.offsetTop);
            area.bottom = Math.min(area.bottom, view.offsetTop + view.height);
        }
        const style = getComputedStyle(modal);
        area.inner = {
            top: area.top + parseFloat(style.paddingTop),
            left: area.left + parseFloat(style.paddingLeft),
            right: area.right - parseFloat(style.paddingRight),
            bottom: area.bottom - parseFloat(style.paddingBottom)
        };
        return area;
    }

    // One box around everything the step points at
    function getTarget() {
        const boxes = Array.from(app.querySelectorAll(steps[current].dataset.target))
            .filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect());
        return {
            top: Math.min(...boxes.map(box => box.top)) - PAD,
            left: Math.min(...boxes.map(box => box.left)) - PAD,
            right: Math.max(...boxes.map(box => box.right)) + PAD,
            bottom: Math.max(...boxes.map(box => box.bottom)) + PAD
        };
    }

    const pointsAtBar = () => steps[current].dataset.target === '.action-buttons';

    // The pinned bar on phones covers whatever scrolls under it
    function getFloor(bottom) {
        return barIsFixed() && !pointsAtBar() ? Math.min(bottom, actionBar.getBoundingClientRect().top) : bottom;
    }

    function measureCard(width) {
        const scroll = [card.scrollTop, body.scrollTop];
        card.style.width = `${width}px`;
        card.style.maxHeight = 'none';
        const height = Math.ceil(card.getBoundingClientRect().height);
        return { height, restore: () => { [card.scrollTop, body.scrollTop] = scroll; } };
    }

    // Find room for the card below, above or beside the target, scrolling as little as
    // possible. Tier 1 shows everything. In tier 2 the card scrolls inside itself.
    function findPlace(area, target, canScroll) {
        const { inner } = area;
        const floor = getFloor(inner.bottom);
        const fixed = pointsAtBar() && barIsFixed();
        const innerWidth = inner.right - inner.left, innerHeight = inner.bottom - inner.top;
        const targetHeight = target.bottom - target.top;
        const rem = parseFloat(getComputedStyle(root).fontSize);
        const y = window.scrollY;
        const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
        const highest = canScroll && !fixed ? target.top - Math.max(0, maxScroll - y) : target.top;
        const lowest = canScroll && !fixed ? target.top + y : target.top;
        // Where the target's top can go with all of it in view
        const minTop = fixed ? target.top : Math.max(inner.top, highest);
        const maxTop = fixed ? target.top : Math.min(floor - targetHeight, lowest);
        const fits = minTop <= maxTop + .5;
        const wide = Math.min(CARD_WIDTH, innerWidth);
        let best = null;

        for (const side of ['below', 'above', 'right', 'left']) {
            const stacked = side === 'below' || side === 'above';
            const width = stacked ? wide : Math.min(CARD_WIDTH,
                side === 'right' ? inner.right - target.right - GAP : target.left - GAP - inner.left);
            if (!stacked && width < Math.min(15 * rem, 320)) continue;
            const natural = measureCard(width).height;
            let height, low = minTop, high = maxTop;
            if (stacked) {
                const room = side === 'below' ? inner.bottom - minTop - targetHeight - GAP : maxTop - GAP - inner.top;
                if (!fits || room < Math.min(natural, 15 * rem, innerHeight * .55)) continue;
                height = Math.min(natural, room);
                if (side === 'below') high = Math.min(high, inner.bottom - height - GAP - targetHeight);
                else low = Math.max(low, inner.top + height + GAP);
            } else {
                height = Math.min(natural, innerHeight);
                // Too tall to show whole: get as close as the page can scroll
                if (!fits) low = high = clamp(inner.top, highest, lowest);
            }
            const tier = fits && height === natural ? 1 : 2;
            const top = clamp(target.top, low, high);
            const distance = Math.abs(top - target.top);
            // Prefer the whole card, then the most of it, then the least scrolling
            if (best && (tier - best.tier || (tier === 2 && best.height - height) || distance - best.distance) >= 0) continue;
            const middle = (target.left + target.right - width) / 2;
            best = {
                tier, distance, width, height, top,
                x: stacked ? clamp(middle, inner.left, inner.right - width) : side === 'right' ? target.right + GAP : target.left - GAP - width,
                y: side === 'below' ? top + targetHeight + GAP : side === 'above' ? top - GAP - height
                    : clamp(top + (targetHeight - height) / 2, inner.top, inner.bottom - height)
            };
        }
        if (best || !canScroll) return best;

        // No room: keep the card readable and leave the start of the target showing
        const height = Math.min(measureCard(wide).height, Math.max(innerHeight * .7, innerHeight - targetHeight - GAP));
        const onLeft = target.left + target.right < area.left + area.right;
        return {
            width: wide, height,
            top: clamp(inner.top, highest, lowest),
            x: onLeft ? inner.right - wide : inner.left,
            y: fixed ? inner.top : inner.bottom - height
        };
    }

    function place({ canScroll = true, moveSpot = false, smooth = false } = {}) {
        const area = getArea(), target = getTarget();
        const { width, maxHeight } = card.style;
        const { restore } = measureCard(card.offsetWidth);
        const found = findPlace(area, target, canScroll);
        card.style.width = found ? `${found.width}px` : width;
        card.style.maxHeight = found ? `${found.height}px` : maxHeight;
        restore();
        const same = found && cardGoal && Math.abs(found.x - cardGoal.x) < 1 && Math.abs(found.y - cardGoal.y) < 1
            && Math.abs(found.top - target.top) < 1;
        if (found && (moveSpot || !same)) {
            cardGoal = { x: found.x, y: found.y };
            const scrollGoal = window.scrollY + target.top - found.top;
            glide = {
                start: smooth && !reducedMotion.matches && cardAt ? performance.now() : -Infinity,
                spot: moveSpot ? spot : null,
                card: cardAt,
                scroll: Math.abs(target.top - found.top) < 1 ? null : window.scrollY,
                scrollGoal
            };
        }
        paint();
    }

    // Glides run from where things were to where the target is now, so they stay
    // true while the page scrolls or a running game changes size
    function paint() {
        const progress = glide ? clamp((performance.now() - glide.start) / GLIDE_MS, 0, 1) : 1;
        const eased = 1 - (1 - progress) ** 3;
        const mix = (from, to) => from + (to - from) * eased;
        if (glide && glide.scroll !== null) window.scrollTo(0, mix(glide.scroll, glide.scrollGoal));

        const area = getArea(), target = getTarget(), floor = getFloor(area.bottom);
        const goal = {
            top: clamp(target.top, area.top, floor), left: clamp(target.left, area.left, area.right),
            right: clamp(target.right, area.left, area.right), bottom: clamp(target.bottom, area.top, floor)
        };
        spot = goal;
        if (glide?.spot) {
            const from = glide.spot;
            spot = { top: mix(from.top, goal.top), left: mix(from.left, goal.left), right: mix(from.right, goal.right), bottom: mix(from.bottom, goal.bottom) };
        }
        cardAt = glide?.card ? { x: mix(glide.card.x, cardGoal.x), y: mix(glide.card.y, cardGoal.y) } : { ...cardGoal };
        // The card takes its new size at once, so keep it on screen while it moves
        cardAt.y = clamp(cardAt.y, area.inner.top, Math.max(area.inner.top, area.inner.bottom - card.offsetHeight));
        if (progress === 1) glide = null;

        const origin = modal.getBoundingClientRect();
        spotlight.style.top = `${spot.top - origin.top}px`;
        spotlight.style.left = `${spot.left - origin.left}px`;
        spotlight.style.width = `${spot.right - spot.left}px`;
        spotlight.style.height = `${spot.bottom - spot.top}px`;
        card.style.top = `${cardAt.y - origin.top}px`;
        card.style.left = `${cardAt.x - origin.left}px`;
        last = { target, layout: layoutKey(area), scrollY: window.scrollY, pageHeight: root.scrollHeight };
    }

    const layoutKey = area => [area.top, area.left, area.right, area.bottom, area.inner.top, area.inner.bottom,
        getFloor(area.bottom), body.scrollHeight, card.offsetHeight].map(Math.round).join();

    // Checking each frame covers resizing, rotation, scrolling, toolbars, late fonts and
    // layout changes in a running game, without a listener for each
    function follow() {
        frame = requestAnimationFrame(safeFollow);
        syncWithGame();
        const area = getArea(), target = getTarget();
        if (layoutKey(area) !== last.layout) {
            place();
            return;
        }
        const gliding = Boolean(glide);
        if (gliding) paint();
        if (glide) return;
        // Look again once a glide ends, as the target may have changed on the way
        if (gliding || ['top', 'left', 'right', 'bottom'].some(edge => Math.abs(target[edge] - last.target[edge]) > .1)) {
            // A page that changes height can shift the scroll position on its own
            const scrolled = window.scrollY !== last.scrollY && root.scrollHeight === last.pageHeight;
            const covered = target.bottom > cardGoal.y && target.top < cardGoal.y + card.offsetHeight
                && target.right > cardGoal.x && target.left < cardGoal.x + card.offsetWidth;
            const cutOff = target.top < area.inner.top - 1 || target.bottom > getFloor(area.inner.bottom) + 1;
            // Someone scrolling the page keeps control of it
            if (covered || (cutOff && !scrolled)) place({ canScroll: !scrolled, smooth: true });
            else paint();
        }
    }

    // The page is locked behind the tour, so any error must close it and unlock the page
    const orClose = action => () => {
        try { action(); } catch (error) {
            console.warn('[Tour] Closed after an error', error);
            close();
        }
    };
    const safeFollow = orClose(follow);

    // A test alert in a running game would sound like a real turn change
    function syncWithGame() {
        const running = game.isPlaying && !game.isPaused;
        if (test.disabled === running) return;
        if (running && document.activeElement === test) steps[current].querySelector('h2').focus({ preventScroll: true });
        test.disabled = running;
        document.getElementById('tour-running').hidden = !running;
    }

    function show(index) {
        current = index;
        const finalStep = index === steps.length - 1;
        steps.forEach((step, i) => { step.hidden = i !== index; });
        document.getElementById('tour-progress').textContent = `Step ${index + 1} of ${steps.length}`;
        back.hidden = index === 0;
        test.hidden = pauseFirst.hidden = index !== 0;
        syncWithGame();
        testResult.textContent = '';
        skip.hidden = finalStep;
        next.textContent = finalStep ? 'Done' : 'Next';
        settings.classList.toggle('collapsed', before.collapsed && !('inSettings' in steps[index].dataset));
        card.scrollTop = body.scrollTop = 0;
        place({ moveSpot: true, smooth: true });
        steps[index].querySelector('h2').focus({ preventScroll: true });
    }

    function open() {
        before = { collapsed: settings.classList.contains('collapsed'), scrollY: window.scrollY };
        // On a first visit nothing has focus yet, so closing returns to this button
        if (document.activeElement === document.body) openButton.focus({ preventScroll: true });
        game.endPlayerDrag?.(false);
        root.classList.add('tour-open');
        modal.classList.remove('hidden');
        // After game-ui.js has noted where focus came from
        queueMicrotask(orClose(() => {
            app.inert = true;
            show(0);
            frame = requestAnimationFrame(safeFollow);
        }));
    }

    function close() {
        cancelAnimationFrame(frame);
        spot = cardAt = cardGoal = glide = null;
        app.inert = false;
        settings.classList.toggle('collapsed', before.collapsed);
        modal.classList.add('hidden');
        // After game-ui.js has returned focus, which can scroll the page
        queueMicrotask(() => {
            window.scrollTo(0, before.scrollY);
            root.classList.remove('tour-open');
        });
        try { localStorage.setItem(key, '1'); } catch (_) { /* It will open again next visit. */ }
    }

    openButton.addEventListener('click', open);
    skip.addEventListener('click', close);
    back.addEventListener('click', orClose(() => show(current - 1)));
    next.addEventListener('click', orClose(() => current === steps.length - 1 ? close() : show(current + 1)));
    test.addEventListener('click', orClose(() => {
        game.testAlert();
        const { soundEnabled, volume } = game.settings;
        testResult.textContent = !soundEnabled ? 'Sound is off in Settings, so there is no beep.'
            : volume === 0 ? 'Alert volume is 0% in Settings, so there is no beep.'
            : 'No beep? Check silent mode and volume, then test again.';
        body.scrollTop = body.scrollHeight;
    }));

    window.addEventListener('DOMContentLoaded', () => {
        let seen = false;
        try { seen = localStorage.getItem(key) === '1'; } catch (_) { /* Treat it as a first visit. */ }
        if (!seen) open();
    });
})();
