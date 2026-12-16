// puts the react app on the page
import { createRoot } from 'react-dom/client';
// lets each page have its own address
import { BrowserRouter } from 'react-router-dom';
// the main app
import App from './App.jsx';
import './styles.css';

// finds the main box in index.html and loads the app into it
createRoot(document.getElementById('main-display')).render(
// browser router enables each page to have its links
<BrowserRouter>
<App />
</BrowserRouter>);

