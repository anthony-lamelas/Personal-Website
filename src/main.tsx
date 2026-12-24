import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { watchErrors } from './lib/backend'

watchErrors();

createRoot(document.getElementById("root")!).render(<App />);
