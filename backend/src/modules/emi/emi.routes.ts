import { Router } from 'express';
import { validateBody } from '../../middleware/validate-body.ts';
import { postEmi, postSchedule } from './emi.controller.ts';
import { emiRequestSchema } from './emi.schema.ts';

const validate = validateBody(emiRequestSchema);

export const emiRouter = Router()
  .post('/', validate, postEmi)
  .post('/schedule', validate, postSchedule);
