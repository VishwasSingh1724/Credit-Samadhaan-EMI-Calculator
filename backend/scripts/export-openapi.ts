import { writeFileSync } from 'node:fs';
import { openApiDocument } from '../src/docs/openapi.ts';

writeFileSync(
  new URL('../openapi.json', import.meta.url),
  JSON.stringify(openApiDocument, null, 2),
);
