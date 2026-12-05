import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { openApiDocument } from '../../src/docs/openapi.ts';

it('keeps the exported openapi.json in sync (run `npm run docs:export`)', () => {
  const exported: unknown = JSON.parse(
    readFileSync(new URL('../../openapi.json', import.meta.url), 'utf8'),
  );
  expect(exported).toEqual(openApiDocument);
});
