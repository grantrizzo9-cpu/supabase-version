import {createRoot} from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { BASE_URL } from './constants';

try {
  console.log('Render Start');
  console.log('CONNECTED');
  console.log('main.tsx: Initializing React application...');
  console.log('BASE_URL:', BASE_URL);
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
  console.log('Render End');
} catch (error) {
  console.error('main.tsx: Fatal initialization error:', error);
  // Fallback UI if React fails to even start
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `
      <div style="padding: 20px; font-family: sans-serif; text-align: center;">
        <h1>Application failed to start</h1>
        <p>Please try clearing your browser cache and cookies.</p>
        <button onclick="localStorage.clear(); sessionStorage.clear(); location.reload();">Reset Application Data</button>
      </div>
    `;
  }
}
