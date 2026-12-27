#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4f794dce6e5bb05841b10cddb8662aeee22af0b8fc2b608279d9c87451517989/contract';
import startContract from '../../snapshots/4f794dce6e5bb05841b10cddb8662aeee22af0b8fc2b608279d9c87451517989/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dee11671f304bd3de9be56f69a0f5e9106bfa5a414ba1311a623dabadf833257/contract';
import endContract from '../../snapshots/dee11671f304bd3de9be56f69a0f5e9106bfa5a414ba1311a623dabadf833257/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'DepositTransaction',
        column: col('channel', 'text', {
          notNull: true,
          default: lit('DROP_OFF'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'DepositTransaction',
        column: col('pickupRequestId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'NasabahProfile',
        column: col('kecamatan', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'DepositTransaction',
        constraint: 'DepositTransaction_channel_check_bae3aea2',
        expression: sql`"channel" IN ('DROP_OFF', 'PICKUP')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
