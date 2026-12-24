import type { Filters, Sort } from '@/helpers/input';

export type ListOptions = { limit: number; sort: Sort; cursor?: string; filters?: Filters; search?: string };
export type ListPage<T> = { items: T[]; nextCursor: string | null };

/** What every service can do with its records, the same for every database. */
export type BaseService<TRecord, TCreate, TUpdate> = {
  create(values: TCreate): Promise<TRecord>;
  /** Saves all or nothing, and gives the number of new records. */
  createMany(values: TCreate[]): Promise<number>;
  find(id: string): Promise<TRecord | null>;
  list(options: ListOptions): Promise<ListPage<TRecord>>;
  /** A field that is undefined stays as it is, and null empties it. */
  update(id: string, changes: TUpdate): Promise<TRecord>;
  delete(id: string): Promise<void>;
  count(filters?: Filters): Promise<number>;
  exists(filters: Filters): Promise<boolean>;
  /** Changes the record that fits `match`, or creates one. */
  upsert(options: { match: Partial<TRecord>; create: TCreate; update: TUpdate }): Promise<TRecord>;
  /** Hides a record that can come back. Only for tables with deleted_at. */
  softDelete(id: string): Promise<void>;
  restore(id: string): Promise<TRecord>;
};
