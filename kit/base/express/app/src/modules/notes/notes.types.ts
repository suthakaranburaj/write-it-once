export type NoteRecord = {
  id: string;
  title: string;
  body: string | null;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
};
export type NoteCreate = { title: string; body?: string | null; isPinned?: boolean };
export type NoteUpdate = Partial<NoteCreate>;
