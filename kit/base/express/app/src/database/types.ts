import type { Filters, Sort } from '@/helpers/input';

export type ListOptions = { limit: number; sort: Sort; cursor?: string; filters?: Filters; search?: string };
export type ListPage<T> = { items: T[]; nextCursor: string | null };

/** What every service can do with its records, whichever database is behind it. */
export type BaseService<TRecord, TCreate, TUpdate> = {
  create(values: TCreate): Promise<TRecord>;
  /** Saves all records or none, and returns how many were created. */
  createMany(values: TCreate[]): Promise<number>;
  find(id: string): Promise<TRecord | null>;
  list(options: ListOptions): Promise<ListPage<TRecord>>;
  /** An undefined field is left unchanged, and null clears it. */
  update(id: string, changes: TUpdate): Promise<TRecord>;
  delete(id: string): Promise<void>;
  count(filters?: Filters): Promise<number>;
  exists(filters: Filters): Promise<boolean>;
  /** Updates the record that matches `match`, or creates one. */
  upsert(options: { match: Partial<TRecord>; create: TCreate; update: TUpdate }): Promise<TRecord>;
  /** Hides a record that can be restored later. Only for tables with deleted_at. */
  softDelete(id: string): Promise<void>;
  restore(id: string): Promise<TRecord>;
};
