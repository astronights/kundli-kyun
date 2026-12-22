import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/700.css';
import '@fontsource/rozha-one/400.css';
import './ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './ui/Home.tsx';
import { Match } from './ui/Match.tsx';

const Page = window.location.pathname.startsWith('/match') ? Match : Home;
createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>);
