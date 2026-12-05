import { useState } from 'react';
import { calculateLoan, type LoanForm as Form, type Outcome } from './api.ts';
import { LoanForm, PRESETS } from './LoanForm.tsx';
import { Schedule } from './Schedule.tsx';
import { Summary } from './Summary.tsx';

const INITIAL: Form = PRESETS[0]!.form;

export function EmiCalculator() {
  const [form, setForm] = useState(INITIAL);
  const [reply, setReply] = useState<{ form: Form; outcome: Outcome }>();
  const [busy, setBusy] = useState(false);

  const outcome = reply?.outcome;
  const stale = reply !== undefined && reply.form !== form;

  const submit = async () => {
    setBusy(true);
    setReply({ form, outcome: await calculateLoan(form) });
    setBusy(false);
  };

  const reset = () => {
    setForm(INITIAL);
    setReply(undefined);
  };

  return (
    <>
      <div className="layout">
        <LoanForm
          form={form}
          errors={outcome?.status === 'invalid' && !stale ? outcome.errors : {}}
          busy={busy}
          onChange={setForm}
          onSubmit={() => void submit()}
          onReset={reset}
        />

        <section className="panel result" aria-live="polite" aria-label="Result">
          {outcome?.status === 'ok' ? (
            <>
              {stale && <p className="note">Inputs changed. Press Calculate to update.</p>}
              <Summary loan={outcome.loan} />
            </>
          ) : outcome?.status === 'failed' ? (
            <p className="error">{outcome.message}</p>
          ) : (
            <p className="note">
              {outcome && !stale
                ? 'Please correct the highlighted fields.'
                : 'Enter your loan details and press Calculate.'}
            </p>
          )}
        </section>
      </div>

      {outcome?.status === 'ok' && <Schedule rows={outcome.loan.schedule} />}
    </>
  );
}
