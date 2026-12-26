import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/700.css';
import '@fontsource/rozha-one/400.css';
import './ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { forgetOldDetails } from './form/draft.ts';
import { tidyLinks } from './share/links.ts';
import { Home } from './ui/Home.tsx';
import { Match, Sample } from './ui/Match.tsx';
import { Mine } from './ui/Mine.tsx';
import { SharedMatch } from './ui/SharedMatch.tsx';

forgetOldDetails();
tidyLinks();

const PAGES: Record<string, () => React.JSX.Element> = { '/match': Match, '/kundli': Mine, '/sample': Sample, '/s': SharedMatch };
const Page = PAGES[window.location.pathname.replace(/\/+$/, '')] ?? Home;
createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>);
