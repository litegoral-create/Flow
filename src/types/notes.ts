export type NotePaperStyle = 'plain' | 'lined' | 'grid' | 'dotted';
export type NoteSortBy = 'updated' | 'created' | 'title';
export type NoteViewMode = 'list' | 'gallery';

export interface NoteFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  /** Sanitized rich HTML body (headings, checklists, tables, sketches, highlights, collapsible sections) */
  contentHtml: string;
  /** Plain text snapshot for instant search, snippet preview, and hashtag extraction */
  plainText: string;
  folderId: string | null;
  courseId: string | null;
  pinned: boolean;
  locked: boolean;
  /** SHA-256 hex digest of the user's passcode when locked */
  passcodeHash?: string;
  paperStyle: NotePaperStyle;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface NotesStoreState {
  notes: NoteItem[];
  folders: NoteFolder[];
  autoSortChecked: boolean;
}
