import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Replica from './replica/Replica';
import './replica/replica.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root를 찾지 못했어요.');

createRoot(container).render(
  <StrictMode>
    <Replica />
  </StrictMode>,
);
