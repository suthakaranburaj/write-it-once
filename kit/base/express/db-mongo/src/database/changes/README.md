# Changes to existing data

MongoDB doesn't update existing documents when a schema changes. When new code needs something that old documents don't
have, add a file here. `npm run database:update -w server` runs each file once, in the order of their names, and records
it in the collection `database_changes`.

Start the file name with the date: `2026-01-31-fill-priority.ts`. The file exports one function named `change`:

```ts
import { trusted } from 'mongoose';
import { TaskModel } from '@/modules/tasks/tasks.model';

/** Old tasks have no priority. */
export async function change(): Promise<void> {
  await TaskModel.updateMany({ priority: trusted({ $exists: false }) }, { $set: { priority: 'normal' } });
}
```

- A change that is interrupted runs again next time, so write it so that a second run does no harm.
- Never edit a file that has already run somewhere. Add a new one.
