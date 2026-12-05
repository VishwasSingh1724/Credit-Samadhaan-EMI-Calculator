import { describe, expect, it } from 'vitest';
import { emiRequestSchema } from '../../src/modules/emi/emi.schema.ts';

const valid = { amount: '5,00,000', rate: '10.5', tenure: 5, tenureUnit: 'years' };

describe('emiRequestSchema', () => {
  it('parses input into a loan', () => {
    expect(emiRequestSchema.parse(valid)).toEqual({
      principal: 500_000,
      annualRate: 10.5,
      months: 60,
    });
  });

  it.each([
    { amount: 1_000, rate: 0, tenure: 30 },
    { amount: 100_000_000, rate: 50, tenure: 1, tenureUnit: 'months' },
  ])('accepts boundary values %o', (overrides) => {
    expect(emiRequestSchema.safeParse({ ...valid, ...overrides }).success).toBe(true);
  });

  it.each([
    ['amount', ''],
    ['amount', 999],
    ['amount', '1e6'],
    ['amount', [5000]],
    ['rate', null],
    ['rate', 50.1],
    ['tenure', 0],
    ['tenure', 31],
    ['tenure', 1.1],
    ['tenureUnit', 'weeks'],
  ])('rejects %s = %j', (field, value) => {
    const result = emiRequestSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});
