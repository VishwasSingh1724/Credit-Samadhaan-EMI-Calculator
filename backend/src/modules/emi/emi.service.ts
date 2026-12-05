import type { Loan } from './emi.schema.ts';

export interface EmiSummary {
  months: number;
  emi: number;
  totalInterest: number;
  totalPayment: number;
}

const toPaise = (n: number) => Math.round(n * 100) / 100;

export function calculateEmi({ principal, annualRate, months }: Loan): EmiSummary {
  const r = annualRate / 12 / 100;
  // Reducing balance: P·r / (1 − (1+r)^−n). log1p/expm1 stay precise for tiny rates.
  const emi = r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r));
  const totalPayment = emi * months;

  return {
    months,
    emi: toPaise(emi),
    // Clamp float noise so a 0% loan never shows negative interest.
    totalInterest: toPaise(Math.max(0, totalPayment - principal)),
    totalPayment: toPaise(totalPayment),
  };
}

export interface Instalment {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface EmiSchedule extends EmiSummary {
  schedule: Instalment[];
}

export function buildSchedule(loan: Loan): EmiSchedule {
  const summary = calculateEmi(loan);
  const r = loan.annualRate / 12 / 100;
  const emi = Math.round(summary.emi * 100);
  // Integer paise, so rounding never drifts across up to 360 instalments.
  let balance = Math.round(loan.principal * 100);

  const schedule = Array.from({ length: loan.months }, (_, index) => {
    const month = index + 1;
    const interest = Math.round(balance * r);
    // The last instalment absorbs the rounding difference and closes the loan.
    const principal = month === loan.months ? balance : Math.min(emi - interest, balance);
    balance -= principal;

    return {
      month,
      payment: (principal + interest) / 100,
      principal: principal / 100,
      interest: interest / 100,
      balance: balance / 100,
    };
  });

  return { ...summary, schedule };
}
