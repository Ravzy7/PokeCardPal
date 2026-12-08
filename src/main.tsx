import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import Pokedex from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('The application root element was not found.');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <StrictMode>
    <Pokedex />
  </StrictMode>
);
