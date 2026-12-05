const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const inr = (value: number) => currency.format(value);
