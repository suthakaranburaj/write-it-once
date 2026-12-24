import { HTTP_STATUS } from '@/constants/http-status';
import type { BaseService } from '@/database/types';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

type Service<TRecord, TCreate, TUpdate> = Pick<BaseService<TRecord, TCreate, TUpdate>, 'create' | 'update'> & {
  findBy: (match: Partial<TRecord>) => Promise<TRecord | null>;
};

/**
 * Makes the upsert of a service: it changes the record that fits, or creates one when there is none.
 * @words save, insert, replace, exists
 */
export function createUpsert<TRecord extends { id: string }, TCreate, TUpdate>(
  service: Service<TRecord, TCreate, TUpdate>,
): BaseService<TRecord, TCreate, TUpdate>['upsert'] {
  return async ({ match, create, update }) => {
    const values = Object.values(match);
    if (values.length === 0 || values.includes(undefined)) throw new Error(messages.database.emptyMatch);
    const change = async () => {
      const existing = await service.findBy(match);
      return existing && service.update(existing.id, update);
    };
    const changed = await change();
    if (changed) return changed;
    try {
      return await service.create(create);
    } catch (error) {
      // Somebody else may have created it in the meantime.
      const isTaken = error instanceof AppError && error.statusCode === HTTP_STATUS.conflict;
      const changedNow = isTaken ? await change() : null;
      if (!changedNow) throw error;
      return changedNow;
    }
  };
}
