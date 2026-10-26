// allows us to connect react
import { createRoot } from 'react-dom/client';
// alows each page to have their own URL address
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

createRoot(document.getElementById('main-display')).render(
<BrowserRouter>
<App />
</BrowserRouter>);

