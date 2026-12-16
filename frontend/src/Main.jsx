// puts the react app on the page
import { createRoot } from 'react-dom/client';
// lets each page have its own address
import { BrowserRouter } from 'react-router-dom';
// the main app
import App from './App.jsx';
import './styles.css';

// chrome and edge say once when the app can be installed, keep it so an install button can use it later
window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.installPrompt = event;
    window.dispatchEvent(new Event('install-ready'));
});

// the service worker is only for the built app, in npm run dev it would keep old files
if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}

// finds the main box in index.html and loads the app into it
createRoot(document.getElementById('main-display')).render(
// browser router enables each page to have its links
<BrowserRouter>
<App />
</BrowserRouter>);

