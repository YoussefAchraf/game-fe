/**
 * ENTRY    Order matters: tokens -> global reset (fonts, motion) -> display preferences on <html> (ADR 0011,
 *          before the first render so there is no theme flash) -> i18n init -> game modal
 *          (index.html, outside #root) -> render.
 *          env.ts is validated when first imported (by apiClient / i18n), so bad config fails at startup.
 */
import './styles/tokens.css';
import './styles/global.css';
import './styles/gameModal.css';
import './shared/i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { mountGameModal } from './shared/lib/gameModal';
import { applyUiPreferences, readUiPreferences } from './shared/lib/uiPreferences';

applyUiPreferences(readUiPreferences());

const container = document.getElementById('root');
if (!container) throw new Error('index.html must contain <div id="root">');

mountGameModal();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
