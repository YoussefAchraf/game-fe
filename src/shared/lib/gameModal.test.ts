/**
 * TEST     Game modal (index.html #game-modal outside #root): opens on load with the game page in the iframe,
 *          closes (button, Escape/close event) and unloads the game, reopens from openGame() in the page language.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { GAME_PAGE, mountGameModal, openGame } from './gameModal';

const MARKUP = `
  <div id="root"></div>
  <div id="game-modal">
    <dialog aria-labelledby="game-modal-title">
      <header>
        <h2 id="game-modal-title" data-game-title>Pingu</h2>
        <button type="button" data-game-close aria-label="Close">x</button>
      </header>
      <iframe title="Pingu" src="about:blank"></iframe>
    </dialog>
  </div>`;

function parts() {
  const dialog = document.querySelector('#game-modal dialog') as HTMLDialogElement;
  return {
    dialog,
    frame: dialog.querySelector('iframe') as HTMLIFrameElement,
    title: dialog.querySelector('h2') as HTMLHeadingElement,
    close: dialog.querySelector('button') as HTMLButtonElement,
  };
}

const removers: (() => void)[] = [];

function mount(lang: string, openNow = true): ReturnType<typeof parts> {
  document.documentElement.lang = lang;
  document.body.innerHTML = MARKUP;
  const listen = window.addEventListener.bind(window);
  // Remember the window listener so each test starts with a single mounted modal.
  window.addEventListener = ((type: string, listener: EventListener) => {
    listen(type, listener);
    removers.push(() => window.removeEventListener(type, listener));
  }) as typeof window.addEventListener;
  try {
    expect(mountGameModal(document, { openNow })).toBe(true);
  } finally {
    window.addEventListener = listen;
  }
  return parts();
}

afterEach(() => {
  removers.splice(0).forEach((remove) => remove());
  document.body.innerHTML = '';
});

describe('game modal', () => {
  it('opens on first load with the game page, outside the React root', () => {
    const { dialog, frame, title, close } = mount('fr');
    expect(dialog.open).toBe(true);
    expect(frame.getAttribute('src')).toBe(GAME_PAGE);
    expect(title.textContent).toBe('Pingu sauve la planète');
    expect(close).toHaveAttribute('aria-label', 'Fermer le jeu');
    expect(document.getElementById('root')?.contains(dialog)).toBe(false);
  });

  it('closes with the close button, unloads the game and reopens from the nav in the page language', () => {
    const { dialog, frame, title, close } = mount('fr');
    close.click();
    expect(dialog.open).toBe(false);
    expect(frame.getAttribute('src')).toBe('about:blank');

    document.documentElement.lang = 'en';
    openGame();
    expect(dialog.open).toBe(true);
    expect(frame.getAttribute('src')).toBe(GAME_PAGE);
    expect(title.textContent).toBe('Pingu saves the planet');
    expect(close).toHaveAttribute('aria-label', 'Close the game');
  });

  it('can stay closed until opened and ignores missing markup', () => {
    const { dialog, frame } = mount('en', false);
    expect(dialog.open).toBe(false);
    expect(frame.getAttribute('src')).toBe('about:blank');
    document.body.innerHTML = '';
    expect(mountGameModal(document)).toBe(false);
  });
});
