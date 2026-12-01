import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root를 찾지 못했어요.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
