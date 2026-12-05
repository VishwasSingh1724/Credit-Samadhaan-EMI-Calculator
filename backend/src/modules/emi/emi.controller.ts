import type { Request, Response } from 'express';
import type { Loan } from './emi.schema.ts';
import { buildSchedule, calculateEmi, type EmiSchedule, type EmiSummary } from './emi.service.ts';

export function postEmi(req: Request<object, EmiSummary, Loan>, res: Response<EmiSummary>) {
  res.json(calculateEmi(req.body));
}

export function postSchedule(req: Request<object, EmiSchedule, Loan>, res: Response<EmiSchedule>) {
  res.json(buildSchedule(req.body));
}
