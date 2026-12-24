import type { Router } from 'express';
import { notesFeature } from '@/modules/notes';

export type Feature = { path: `/${string}`; router: Router };

/** Every feature of the server. Register a new one here, and nowhere else. */
export const features: Feature[] = [notesFeature];
