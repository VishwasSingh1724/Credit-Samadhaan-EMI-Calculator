import { useState } from 'react';
import type { Instalment } from './api.ts';
import { inr } from './format.ts';

const COLUMNS = ['payment', 'principal', 'interest', 'balance'] as const;

function byYear(rows: Instalment[]): Instalment[] {
  const years: Instalment[] = [];
  for (const row of rows) {
    const index = Math.floor((row.month - 1) / 12);
    const year = (years[index] ??= {
      month: index + 1,
      payment: 0,
      principal: 0,
      interest: 0,
      balance: 0,
    });
    year.payment += row.payment;
    year.principal += row.principal;
    year.interest += row.interest;
    year.balance = row.balance;
  }
  return years;
}

function downloadCsv(rows: Instalment[]) {
  const lines = rows.map((row) =>
    [row.month, ...COLUMNS.map((column) => row[column].toFixed(2))].join(','),
  );
  const csv = [['month', ...COLUMNS].join(','), ...lines].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'emi-schedule.csv' }).click();
  URL.revokeObjectURL(url);
}

export function Schedule({ rows }: { rows: Instalment[] }) {
  const [view, setView] = useState<'year' | 'month'>('year');
  const visible = view === 'year' ? byYear(rows) : rows;

  return (
    <section className="panel schedule" aria-labelledby="schedule-title">
      <header>
        <h2 id="schedule-title">Repayment schedule</h2>
        <div className="chips" role="group" aria-label="Schedule view">
          {(['year', 'month'] as const).map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={view === option}
              onClick={() => setView(option)}
            >
              By {option}
            </button>
          ))}
          <button type="button" onClick={() => downloadCsv(rows)}>
            Download CSV
          </button>
        </div>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{view}</th>
              {COLUMNS.map((column) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.month}>
                <th scope="row">{row.month}</th>
                {COLUMNS.map((column) => (
                  <td key={column}>{inr(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">The last instalment is adjusted for rounding.</p>
    </section>
  );
}
