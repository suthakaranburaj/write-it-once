import type { Router } from 'express';
import { notesFeature } from '@/modules/notes';

export type Feature = { path: `/${string}`; router: Router };

/** Every feature of the server. This is the only place where a new one is registered. */
export const features: Feature[] = [notesFeature];
