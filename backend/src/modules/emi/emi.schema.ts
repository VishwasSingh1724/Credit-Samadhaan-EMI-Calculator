import { z } from 'zod';

export const LIMITS = {
  amount: { min: 1_000, max: 100_000_000 },
  rate: { min: 0, max: 50 },
  months: { min: 1, max: 360 },
} as const;

const DECIMAL = /^(\d+(\.\d*)?|\.\d+)$/;

// Stricter than Number(), which also accepts "", "0x1F", "1e9" and [5000].
function toNumber(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = value.replaceAll(',', '').trim();
  return DECIMAL.test(cleaned) ? Number(cleaned) : value;
}

const numeric = (min: number, max: number, error: string) =>
  z.preprocess(toNumber, z.number({ error }).min(min, error).max(max, error));

const TENURE_RANGE = 'Enter a tenure from 1 month to 30 years.';

const fields = {
  amount: numeric(
    LIMITS.amount.min,
    LIMITS.amount.max,
    'Enter an amount from ₹1,000 to ₹10,00,00,000.',
  ),
  rate: numeric(LIMITS.rate.min, LIMITS.rate.max, 'Enter a rate from 0% to 50%.'),
  tenure: numeric(Number.MIN_VALUE, LIMITS.months.max, TENURE_RANGE),
  tenureUnit: z.enum(['years', 'months'], { error: 'Tenure unit must be "years" or "months".' }),
};

const tenureFields = z.object({ tenure: fields.tenure, tenureUnit: fields.tenureUnit });
// Cross-field rules still run when unrelated fields are invalid, so all errors arrive together.
const when = ({ value }: { value: unknown }) => tenureFields.safeParse(value).success;

const toMonths = ({ tenure, tenureUnit }: z.infer<typeof tenureFields>) =>
  tenure * (tenureUnit === 'years' ? 12 : 1);

export const emiRequestSchema = z
  .strictObject(fields, { error: 'Send a JSON object with only the documented fields.' })
  .refine((v) => toMonths(v) >= LIMITS.months.min && toMonths(v) <= LIMITS.months.max, {
    path: ['tenure'],
    error: TENURE_RANGE,
    when,
  })
  .refine((v) => Number.isInteger(toMonths(v)), {
    path: ['tenure'],
    error: 'Tenure must add up to whole months.',
    when,
  })
  .transform((v) => ({ principal: v.amount, annualRate: v.rate, months: toMonths(v) }));

export type Loan = z.output<typeof emiRequestSchema>;
