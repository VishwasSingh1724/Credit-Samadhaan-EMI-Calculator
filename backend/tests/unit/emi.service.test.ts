import { describe, expect, it } from 'vitest';
import { buildSchedule, calculateEmi } from '../../src/modules/emi/emi.service.ts';

describe('calculateEmi', () => {
  it('uses the reducing-balance formula', () => {
    expect(calculateEmi({ principal: 100_000, annualRate: 12, months: 12 })).toEqual({
      months: 12,
      emi: 8884.88,
      totalInterest: 6618.55,
      totalPayment: 106_618.55,
    });
  });

  it('handles a 0% loan', () => {
    const result = calculateEmi({ principal: 1_000, annualRate: 0, months: 3 });
    expect(result).toMatchObject({ emi: 333.33, totalInterest: 0 });
  });

  it('stays precise for a near-zero rate', () => {
    expect(calculateEmi({ principal: 120_000, annualRate: 1e-12, months: 12 }).emi).toBe(10_000);
  });
});

describe('buildSchedule', () => {
  it.each([
    { principal: 500_000, annualRate: 10.5, months: 60 },
    { principal: 1_000, annualRate: 0, months: 3 },
    { principal: 100_000_000, annualRate: 50, months: 360 },
  ])('repays exactly the principal %o', (loan) => {
    const { schedule } = buildSchedule(loan);
    const repaid = schedule.reduce((sum, row) => sum + Math.round(row.principal * 100), 0);

    expect(schedule).toHaveLength(loan.months);
    expect(repaid).toBe(loan.principal * 100);
    expect(schedule.at(-1)?.balance).toBe(0);
    expect(schedule.every((row) => row.principal >= 0 && row.balance >= 0)).toBe(true);
  });

  it('adjusts the last instalment for rounding', () => {
    const { schedule } = buildSchedule({ principal: 1_000, annualRate: 0, months: 3 });
    expect(schedule.map((row) => row.payment)).toEqual([333.33, 333.33, 333.34]);
  });
});
