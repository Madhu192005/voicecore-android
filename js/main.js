import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource-variable/manrope';
import '@fontsource/noto-sans-tamil/tamil-400.css';
import { createVisualizer } from './visualizer.js';

const dispose = createVisualizer(document.querySelector('#hero-canvas'), { getState: () => 'ready' });
addEventListener('pagehide', dispose, { once: true });
addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
