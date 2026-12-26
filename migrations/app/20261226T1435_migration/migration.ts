#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4f794dce6e5bb05841b10cddb8662aeee22af0b8fc2b608279d9c87451517989/contract';
import endContract from '../../snapshots/4f794dce6e5bb05841b10cddb8662aeee22af0b8fc2b608279d9c87451517989/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b6160cb49093d1719396395ce5704c5e248605e068deb98e4dc4b537bc11e108/contract';
import startContract from '../../snapshots/b6160cb49093d1719396395ce5704c5e248605e068deb98e4dc4b537bc11e108/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'User',
        constraint: 'User_role_check_a44d964f',
      }),
      this.createTable({
        schema: 'public',
        table: 'Role',
        columns: [
          col('area', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isSystem', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('permissions', 'text[]', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('Role_area_check_62815c00', sql`"area" IN ('ADMIN', 'PORTAL')`),
          checkExpression(
            'Role_permissions_elem_not_null_318e2952',
            sql`array_position("permissions", NULL) IS NULL`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Role',
        constraint: 'Role_name_key',
        columns: ['name'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
