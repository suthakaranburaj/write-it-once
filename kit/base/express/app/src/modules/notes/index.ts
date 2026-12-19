import { notesRouter } from '@/modules/notes/notes.routes';
import type { Feature } from '@/routes';

export const notesFeature: Feature = { path: '/notes', router: notesRouter };
