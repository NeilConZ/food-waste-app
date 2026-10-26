import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

createRoot(document.getElementById('main-display')).render(
<BrowserRouter>
<App />
</BrowserRouter>);

