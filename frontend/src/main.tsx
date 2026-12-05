import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { EmiCalculator } from './EmiCalculator.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <header className="topbar">
      <p className="brand">
        Credit <span>Samadhaan</span>
      </p>
    </header>
    <div className="hero">
      <div className="wrap">
        <p className="eyebrow">Credit Samadhaan</p>
        <h1>Loan EMI Calculator</h1>
        <p>See your monthly instalment, total interest and repayment schedule.</p>
      </div>
    </div>
    <main className="wrap">
      <EmiCalculator />
    </main>
    <footer>Sample hiring assignment. Not an official Credit Samadhaan product.</footer>
  </StrictMode>,
);
