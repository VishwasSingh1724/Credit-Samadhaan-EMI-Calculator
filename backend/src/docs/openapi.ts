import { LIMITS } from '../modules/emi/emi.schema.ts';

const numberOrString = (description: string, example: number, bounds: object = {}) => ({
  description,
  oneOf: [{ type: 'number', ...bounds }, { type: 'string' }],
  example,
});

const money = (example: number) => ({ type: 'number', description: 'Rupees', example });

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const json = (schema: object) => ({ content: { 'application/json': { schema } } });

const failure = (description: string, code: string) => ({
  description: `${description} (\`${code}\`)`,
  ...json(ref('Error')),
});

const object = (properties: Record<string, object>) => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});

const emiOperation = (operationId: string, summary: string, response: string) => ({
  post: {
    tags: ['EMI'],
    operationId,
    summary,
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: ref('EmiRequest'),
          examples: {
            home: {
              summary: 'Home loan',
              value: { amount: 5_000_000, rate: 8.5, tenure: 20, tenureUnit: 'years' },
            },
            personal: {
              summary: 'Personal loan, numeric strings',
              value: { amount: '3,00,000', rate: '13', tenure: '36', tenureUnit: 'months' },
            },
          },
        },
      },
    },
    responses: {
      '200': { description: 'Calculated', ...json(ref(response)) },
      '400': failure('Malformed JSON', 'INVALID_BODY'),
      '403': failure('Origin not allowed', 'ORIGIN_NOT_ALLOWED'),
      '413': failure('Body larger than 1 KB', 'INVALID_BODY'),
      '415': failure('Content type is not JSON', 'UNSUPPORTED_MEDIA_TYPE'),
      '422': failure('Validation failed, with a message per field', 'VALIDATION_FAILED'),
      '429': failure('Rate limit exceeded', 'RATE_LIMITED'),
      '500': failure('Unexpected error', 'INTERNAL_ERROR'),
    },
  },
});

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Credit Samadhaan EMI API',
    version: '1.0.0',
    description:
      'Reducing-balance loan EMI calculation. `/api` routes are rate limited and, in production, serve only allowed origins.',
  },
  tags: [
    { name: 'EMI', description: 'Loan calculations' },
    { name: 'System', description: 'Operations' },
  ],
  paths: {
    '/api/v1/emi': emiOperation('calculateEmi', 'Monthly EMI and total interest', 'EmiSummary'),
    '/api/v1/emi/schedule': emiOperation(
      'buildSchedule',
      'EMI with a month-by-month repayment schedule',
      'EmiSchedule',
    ),
    '/health': {
      get: {
        tags: ['System'],
        operationId: 'getHealth',
        summary: 'Liveness check',
        responses: { '200': { description: 'Healthy', ...json(ref('Health')) } },
      },
    },
  },
  components: {
    schemas: {
      EmiRequest: {
        ...object({
          amount: numberOrString('Loan amount in rupees', 500_000, {
            minimum: LIMITS.amount.min,
            maximum: LIMITS.amount.max,
          }),
          rate: numberOrString('Annual interest rate, percent', 10.5, {
            minimum: LIMITS.rate.min,
            maximum: LIMITS.rate.max,
          }),
          tenure: numberOrString(
            `Must equal ${LIMITS.months.min} to ${LIMITS.months.max} whole months`,
            5,
          ),
          tenureUnit: { type: 'string', enum: ['years', 'months'] },
        }),
        additionalProperties: false,
      },
      EmiSummary: object({
        months: { type: 'integer', example: 60 },
        emi: money(10746.95),
        totalInterest: money(144817.01),
        totalPayment: money(644817.01),
      }),
      Instalment: object({
        month: { type: 'integer', example: 1 },
        payment: money(10746.95),
        principal: money(6371.95),
        interest: money(4375),
        balance: money(493628.05),
      }),
      EmiSchedule: {
        allOf: [
          ref('EmiSummary'),
          object({ schedule: { type: 'array', items: ref('Instalment') } }),
        ],
      },
      Health: object({
        status: { type: 'string', example: 'ok' },
        uptime: { type: 'number', description: 'Seconds', example: 42.5 },
      }),
      Error: object({
        error: {
          type: 'object',
          required: ['code', 'message', 'requestId'],
          properties: {
            code: { type: 'string', example: 'VALIDATION_FAILED' },
            message: { type: 'string', example: 'Validation failed' },
            details: { type: 'object', additionalProperties: { type: 'string' } },
            requestId: { type: 'string' },
          },
        },
      }),
    },
  },
};
