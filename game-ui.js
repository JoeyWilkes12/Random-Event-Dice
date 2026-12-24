/* Dialog focus behavior shared by the game surfaces. Game state stays in each game. */
(() => {
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'));
    const previousFocus = new WeakMap();
    const focusable = dialog => Array.from(dialog.querySelectorAll('button, a[href], input, select, [tabindex="0"]')).filter(el => !el.disabled && el.getClientRects().length);
    for (const dialog of dialogs) {
        new MutationObserver(() => {
            if (!dialog.classList.contains('hidden')) {
                previousFocus.set(dialog, document.activeElement);
                (focusable(dialog)[0] || dialog).focus();
            } else {
                previousFocus.get(dialog)?.focus();
            }
        }).observe(dialog, { attributes: true, attributeFilter: ['class'] });
        dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                const close = dialog.querySelector('#close-settings, #close-modal, .close-modal, #confirm-stay-btn');
                if (close) { event.preventDefault(); close.click(); }
            }
            if (event.key !== 'Tab') return;
            const items = focusable(dialog);
            if (!items.length) return;
            // Focus can also be on something Tab skips, such as a heading or the dialog itself
            const direction = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
            if (!items.some(item => document.activeElement.compareDocumentPosition(item) & direction)) {
                event.preventDefault();
                items.at(event.shiftKey ? -1 : 0).focus();
            }
        });
    }
})();
