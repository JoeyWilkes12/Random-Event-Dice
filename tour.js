/* A short tour for a first visit. It never starts, pauses or changes a game. */
(() => {
    const key = 'random-event-dice-tour-seen';
    const modal = document.getElementById('tour-modal');
    const openButton = document.getElementById('tour-btn');
    const skip = document.getElementById('tour-skip');
    const back = document.getElementById('tour-back');
    const next = document.getElementById('tour-next');
    const testResult = document.getElementById('tour-test-result');
    const steps = Array.from(modal.querySelectorAll('.tour-step'));
    let current = 0;

    function show(index) {
        current = index;
        const last = index === steps.length - 1;
        steps.forEach((step, i) => { step.hidden = i !== index; });
        document.getElementById('tour-progress').textContent = `Step ${index + 1} of ${steps.length}`;
        back.hidden = index === 0;
        skip.hidden = last;
        next.textContent = last ? 'Done' : 'Next';
        modal.querySelector('.tour-content').scrollTop = 0;
        steps[index].querySelector('h2').focus();
    }

    function open() {
        // On a first visit nothing has focus yet, so closing returns to this button
        if (document.activeElement === document.body) openButton.focus({ preventScroll: true });
        testResult.textContent = '';
        document.getElementById('tour-running').hidden = !game.isPlaying || game.isPaused;
        modal.classList.remove('hidden');
        // After game-ui.js has noted where focus came from
        queueMicrotask(() => show(0));
    }

    function close() {
        modal.classList.add('hidden');
        try { localStorage.setItem(key, '1'); } catch (_) { /* It will open again next visit. */ }
    }

    openButton.addEventListener('click', open);
    skip.addEventListener('click', close);
    back.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => current === steps.length - 1 ? close() : show(current + 1));
    document.getElementById('tour-test').addEventListener('click', () => {
        game.testAlert();
        const { soundEnabled, volume } = game.settings;
        testResult.textContent = !soundEnabled ? 'Sound is off in Settings, so there is no beep.'
            : volume === 0 ? 'Alert volume is 0% in Settings, so there is no beep.'
            : 'No beep? Check silent mode and volume, then test again.';
    });

    window.addEventListener('DOMContentLoaded', () => {
        let seen = false;
        try { seen = localStorage.getItem(key) === '1'; } catch (_) { /* Treat it as a first visit. */ }
        if (!seen) open();
    });
})();
