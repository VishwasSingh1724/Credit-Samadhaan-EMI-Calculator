export interface LoanForm {
  amount: string;
  rate: string;
  tenure: string;
  tenureUnit: 'years' | 'months';
}

export interface Instalment {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface Loan {
  months: number;
  emi: number;
  totalInterest: number;
  totalPayment: number;
  schedule: Instalment[];
}

export type FieldErrors = Partial<Record<keyof LoanForm, string>>;

export type Outcome =
  | { status: 'ok'; loan: Loan }
  | { status: 'invalid'; errors: FieldErrors }
  | { status: 'failed'; message: string };

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

const failed = (message: string): Outcome => ({ status: 'failed', message });

export async function calculateLoan(form: LoanForm): Promise<Outcome> {
  try {
    const res = await fetch(`${API_URL}/api/v1/emi/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
      signal: AbortSignal.timeout(60_000),
    });

    if (res.ok) return { status: 'ok', loan: await res.json() };
    if (res.status === 422) return { status: 'invalid', errors: (await res.json()).error.details };
    if (res.status === 429) return failed('Too many requests. Please wait a minute.');
    return failed('The server could not calculate this loan. Please try again.');
  } catch {
    return failed('Cannot reach the server. Check that the API is running.');
  }
}
