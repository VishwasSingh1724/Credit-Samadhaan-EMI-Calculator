import type { Loan } from './api.ts';
import { inr } from './format.ts';

export function Summary({ loan }: { loan: Loan }) {
  const principal = loan.totalPayment - loan.totalInterest;
  const share = (principal / loan.totalPayment) * 100;

  return (
    <div className="summary">
      <div
        className="donut"
        style={{ background: `conic-gradient(var(--accent) ${share}%, var(--interest) 0)` }}
        role="img"
        aria-label={`Principal ${share.toFixed(0)}%, interest ${(100 - share).toFixed(0)}%`}
      >
        <span>
          Monthly EMI<strong>{inr(loan.emi)}</strong>
        </span>
      </div>
      <dl>
        <div>
          <dt className="key principal">Principal ({share.toFixed(1)}%)</dt>
          <dd>{inr(principal)}</dd>
        </div>
        <div>
          <dt className="key interest">Total interest ({(100 - share).toFixed(1)}%)</dt>
          <dd>{inr(loan.totalInterest)}</dd>
        </div>
        <div>
          <dt>Total payment</dt>
          <dd>{inr(loan.totalPayment)}</dd>
        </div>
        <div>
          <dt>Instalments</dt>
          <dd>{loan.months}</dd>
        </div>
      </dl>
    </div>
  );
}
