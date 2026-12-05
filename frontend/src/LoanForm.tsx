import type { FieldErrors, LoanForm as Form } from './api.ts';

export const PRESETS: { label: string; form: Form }[] = [
  { label: 'Home', form: { amount: '5000000', rate: '8.5', tenure: '20', tenureUnit: 'years' } },
  { label: 'Car', form: { amount: '800000', rate: '9.5', tenure: '5', tenureUnit: 'years' } },
  { label: 'Personal', form: { amount: '300000', rate: '13', tenure: '36', tenureUnit: 'months' } },
];

const grouped = (value: string) =>
  /^\d+$/.test(value) ? Number(value).toLocaleString('en-IN') : value;

interface Props {
  form: Form;
  errors: FieldErrors;
  busy: boolean;
  onChange: (form: Form) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export function LoanForm({ form, errors, busy, onChange, onSubmit, onReset }: Props) {
  const inYears = form.tenureUnit === 'years';
  const fields = [
    { name: 'amount', label: 'Loan amount', unit: '₹', min: 10_000, max: 10_000_000, step: 10_000 },
    { name: 'rate', label: 'Interest rate', unit: '% p.a.', min: 0, max: 30, step: 0.1 },
    {
      name: 'tenure',
      label: 'Tenure',
      unit: form.tenureUnit,
      min: 1,
      max: inYears ? 30 : 360,
      step: 1,
    },
  ] as const;

  const changeUnit = (tenureUnit: Form['tenureUnit']) => {
    const current = Number(form.tenure);
    const converted =
      tenureUnit === 'months' ? current * 12 : Math.max(1, Math.round(current / 3) / 4);
    onChange({ ...form, tenureUnit, tenure: current > 0 ? String(converted) : form.tenure });
  };

  return (
    <form
      className="panel"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="chips" role="group" aria-label="Loan presets">
        {PRESETS.map((preset) => (
          <button type="button" key={preset.label} onClick={() => onChange(preset.form)}>
            {preset.label} loan
          </button>
        ))}
      </div>

      {fields.map(({ name, label, unit, ...range }) => (
        <div className="field" key={name}>
          <label htmlFor={name}>{label}</label>
          <div className="control">
            <input
              id={name}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={name === 'amount' ? grouped(form.amount) : form[name]}
              onChange={(e) => onChange({ ...form, [name]: e.target.value.replaceAll(',', '') })}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={errors[name] ? `${name}-error` : `${name}-unit`}
            />
            <span className="unit" id={`${name}-unit`}>
              {unit}
            </span>
          </div>
          <input
            type="range"
            aria-label={`${label} slider`}
            {...range}
            value={Number(form[name]) || range.min}
            onChange={(e) => onChange({ ...form, [name]: e.target.value })}
          />
          {errors[name] && (
            <p className="error" id={`${name}-error`} role="alert">
              {errors[name]}
            </p>
          )}
        </div>
      ))}

      <div className="chips" role="group" aria-label="Tenure unit">
        {(['years', 'months'] as const).map((unit) => (
          <button
            type="button"
            key={unit}
            aria-pressed={form.tenureUnit === unit}
            onClick={() => form.tenureUnit !== unit && changeUnit(unit)}
          >
            {unit}
          </button>
        ))}
      </div>

      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Calculating…' : 'Calculate EMI'}
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>
    </form>
  );
}
