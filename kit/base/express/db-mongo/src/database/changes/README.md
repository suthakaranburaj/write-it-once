# Changes of old data

MongoDB doesn't change old documents when a schema changes. When a new version of the code needs something that old
documents don't have, add one file here. `npm run database:update -w server` runs each file once, in the order of the
names, and remembers it in the collection `database_changes`.

The name starts with the date: `2026-01-31-fill-priority.ts`. The file exports one function with the name `change`:

```ts
import { trusted } from 'mongoose';
import { TaskModel } from '@/modules/tasks/tasks.model';

/** Old tasks have no priority. */
export async function change(): Promise<void> {
  await TaskModel.updateMany({ priority: trusted({ $exists: false }) }, { $set: { priority: 'normal' } });
}
```

- A change that stops halfway runs again next time. So write it in a way that a second run does no harm.
- Never change a file that has already run somewhere. Add a new one.
