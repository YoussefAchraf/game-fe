/**
 * LAYER    shared/lib
 * ROLE     The game modal. index.html holds <div id="game-modal"> OUTSIDE #root: a native <dialog> with an
 *          iframe of /game.html (a separate page, see gamePage() in vite.config.ts). mountGameModal() wires it
 *          once at startup and opens it on the first page load; openGame() (the "Game" nav links) reopens it.
 *          The iframe is loaded on open and unloaded on close, so the game's music stops with the modal.
 * A11Y     Native modal dialog: focus is trapped, Escape closes it, focus returns to the opener. Title and
 *          close label follow the page language (<html lang>, kept in sync by shared/i18n).
 */
export const GAME_OPEN_EVENT = 'game:open';
export const GAME_PAGE = '/game.html';

const LABELS = {
  fr: { title: 'Pingu sauve la planète', close: 'Fermer le jeu' },
  en: { title: 'Pingu saves the planet', close: 'Close the game' },
} as const;

/** Reopens the game modal (no-op when index.html has no game modal, e.g. in unit tests). */
export function openGame(): void {
  window.dispatchEvent(new Event(GAME_OPEN_EVENT));
}

/** Wires the modal declared in index.html. Returns false when the markup is missing. */
export function mountGameModal(doc: Document = document, { openNow = true } = {}): boolean {
  const root = doc.getElementById('game-modal');
  const dialog = root?.querySelector('dialog');
  const frame = root?.querySelector('iframe');
  const title = root?.querySelector('[data-game-title]');
  const close = root?.querySelector('button[data-game-close]');
  if (!dialog || !frame || !title || !close) return false;

  const open = (): void => {
    const labels = doc.documentElement.lang.startsWith('en') ? LABELS.en : LABELS.fr;
    title.textContent = labels.title;
    frame.title = labels.title;
    close.setAttribute('aria-label', labels.close);
    if (frame.getAttribute('src') !== GAME_PAGE) frame.setAttribute('src', GAME_PAGE);
    if (dialog.open) return;
    // Same fallback as shared/components/Dialog for engines without showModal (jsdom).
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };
  const hide = (): void => {
    if (!dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    }
  };

  close.addEventListener('click', hide);
  // A click on the backdrop (the dialog element itself, outside its content box) closes it too.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) hide();
  });
  dialog.addEventListener('close', () => frame.setAttribute('src', 'about:blank'));
  window.addEventListener(GAME_OPEN_EVENT, open);

  if (openNow) open();
  return true;
}
