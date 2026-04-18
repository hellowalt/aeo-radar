import path from 'node:path';
import { defineConfig } from 'prisma/config';

const dbPath = path.resolve(import.meta.dirname, '..', 'data', 'aeo.db');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: `file:${dbPath}`,
  },
});
