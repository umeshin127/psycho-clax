import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from './components/AppShell';
import { UI_TEXT } from './config/uiText';
import './styles.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Application root element was not found.');
}

document.title = UI_TEXT.meta.title;

createRoot(root).render(
  <StrictMode>
    <AppShell />
  </StrictMode>,
);
