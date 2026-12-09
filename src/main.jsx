import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/app.css';
import './styles/streak.css';
import './styles/dashboard.css';
import './styles/redesign-fonts.css';
import './styles/redesign-c.css';
import './styles/apple.css';
import './styles/night.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
