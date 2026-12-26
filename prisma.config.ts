import 'dotenv/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';
import { normalizeDbUrl } from './prisma/db-url';

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection: normalizeDbUrl(process.env['DATABASE_URL']!),
    },
  }),
});
