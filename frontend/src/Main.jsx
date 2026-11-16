// allows us to connect react
import { createRoot } from 'react-dom/client';
// alows each page to have their own URL address
import { BrowserRouter } from 'react-router-dom';
// the main app
import App from './App.jsx';
import './styles.css';

//gets the main display box from index.html file and loafds the app file into it
createRoot(document.getElementById('main-display')).render(
// browser router enables each page to have its links
<BrowserRouter>
<App />
</BrowserRouter>);

