import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  Calculator,
  Check,
  ChevronRight,
  Code,
  Copy,
  Download,
  FilePlus2,
  Folder,
  FolderPlus,
  Grid2x2,
  Hash,
  Highlighter,
  ImagePlus,
  Italic,
  LayoutGrid,
  List,
  ListChecks,
  ListOrdered,
  Lock,
  LockOpen,
  MoreHorizontal,
  PenTool,
  Pin,
  PinOff,
  Printer,
  Quote,
  Redo2,
  RotateCcw,
  Search,
  Strikethrough,
  Table2,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import type { Course } from '../types/academic';
import type {
  NoteFolder,
  NoteItem,
  NotePaperStyle,
  NoteSortBy,
  NoteViewMode,
} from '../types/notes';
import {
  compressImageFile,
  evaluateMathExpression,
  extractHashtags,
  extractNoteTitleAndSnippet,
  filterAndSortNotes,
  formatNoteTimestamp,
  hashPasscode,
  htmlToPlainText,
  noteToMarkdown,
  sanitizeNoteHtml,
} from '../utils/notes';
import { SketchPadModal } from './SketchPadModal';

type NoteScope = 'all' | 'pinned' | 'trash' | `folder:${string}` | `course:${string}`;

interface NotesViewProps {
  notes: NoteItem[];
  folders: NoteFolder[];
  courses: Course[];
  autoSortChecked: boolean;
  onChangeNotes: (updater: (prev: NoteItem[]) => NoteItem[]) => void;
  onChangeFolders: (updater: (prev: NoteFolder[]) => NoteFolder[]) => void;
  onToggleAutoSortChecked: () => void;
  onShowFeedback: (message: string) => void;
}

const HIGHLIGHT_SWATCHES = [
  { label: 'Yellow', color: 'rgba(250, 204, 21, 0.35)' },
  { label: 'Coral', color: 'rgba(242, 108, 79, 0.38)' },
  { label: 'Mint', color: 'rgba(52, 211, 153, 0.32)' },
  { label: 'Sky', color: 'rgba(56, 189, 248, 0.34)' },
  { label: 'Violet', color: 'rgba(167, 139, 250, 0.35)' },
  { label: 'Clear', color: 'transparent' },
];

export function NotesView({
  notes,
  folders,
  courses,
  autoSortChecked,
  onChangeNotes,
  onChangeFolders,
  onToggleAutoSortChecked,
  onShowFeedback,
}: NotesViewProps) {
  const [scope, setScope] = useState<NoteScope>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<NoteSortBy>('updated');
  const [viewMode, setViewMode] = useState<NoteViewMode>('list');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [mobileEditing, setMobileEditing] = useState(false);

  // Unlocked locked-note IDs for current session only (in-memory)
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set());
  const [passcodeModal, setPasscodeModal] = useState<{
    mode: 'lock' | 'unlock' | 'remove-lock';
    noteId: string;
  } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeConfirm, setPasscodeConfirm] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);

  // Folder creation inline
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Editor popovers & modals
  const [formatMenuOpen, setFormatMenuOpen] = useState(false);
  const [highlightMenuOpen, setHighlightMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sketchOpen, setSketchOpen] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const loadedNoteIdRef = useRef<string | null>(null);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const activeNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);
  const trashedNotes = useMemo(() => notes.filter((n) => Boolean(n.deletedAt)), [notes]);
  const pinnedCount = useMemo(() => activeNotes.filter((n) => n.pinned).length, [activeNotes]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of activeNotes) {
      for (const tag of n.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [activeNotes]);

  const visibleNotes = useMemo(
    () => filterAndSortNotes(notes, { scope, tag: selectedTag, search, sortBy }),
    [notes, scope, selectedTag, search, sortBy]
  );

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  const isLockedView = Boolean(
    selectedNote && selectedNote.locked && !unlockedIds.has(selectedNote.id)
  );

  // Auto-select first visible note on desktop when none selected
  useEffect(() => {
    if (!selectedNoteId && visibleNotes.length > 0 && window.innerWidth >= 1024) {
      setSelectedNoteId(visibleNotes[0].id);
    }
  }, [selectedNoteId, visibleNotes]);

  // Sync editor DOM only when switching note or unlocking
  useEffect(() => {
    const el = editorRef.current;
    if (!el || !selectedNote || isLockedView) {
      loadedNoteIdRef.current = null;
      return;
    }
    if (loadedNoteIdRef.current !== selectedNote.id) {
      el.innerHTML = sanitizeNoteHtml(selectedNote.contentHtml);
      loadedNoteIdRef.current = selectedNote.id;
    }
  }, [selectedNote, isLockedView]);

  const updateNoteById = useCallback(
    (id: string, patch: Partial<NoteItem>) => {
      onChangeNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n))
      );
    },
    [onChangeNotes]
  );

  const syncFromEditorDom = useCallback(() => {
    const el = editorRef.current;
    if (!el || !selectedNote || isLockedView || selectedNote.deletedAt) return;
    // Persist checkbox checked attributes onto HTML before reading innerHTML
    const checkboxes = el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    checkboxes.forEach((cb) => {
      if (cb.checked) cb.setAttribute('checked', 'checked');
      else cb.removeAttribute('checked');
    });
    const cleanHtml = sanitizeNoteHtml(el.innerHTML);
    const plainText = htmlToPlainText(cleanHtml);
    const { title } = extractNoteTitleAndSnippet(plainText, selectedNote.title);
    const tags = extractHashtags(`${title} ${plainText}`);
    updateNoteById(selectedNote.id, {
      contentHtml: cleanHtml,
      plainText,
      tags,
    });
  }, [selectedNote, isLockedView, updateNoteById]);

  const handleCreateNote = () => {
    const now = new Date().toISOString();
    const id = `note-${Date.now()}`;
    const folderId = scope.startsWith('folder:') ? scope.slice(7) : null;
    const courseId = scope.startsWith('course:') ? scope.slice(7) : null;
    const next: NoteItem = {
      id,
      title: '',
      contentHtml: '',
      plainText: '',
      folderId,
      courseId,
      pinned: scope === 'pinned',
      locked: false,
      paperStyle: 'plain',
      tags: selectedTag ? [selectedTag] : [],
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    if (scope === 'trash') setScope('all');
    onChangeNotes((prev) => [next, ...prev]);
    setSelectedNoteId(id);
    setMobileEditing(true);
    setFormatMenuOpen(false);
    setHighlightMenuOpen(false);
    setMoreMenuOpen(false);
    window.setTimeout(() => {
      const titleInput = document.getElementById('note-title-input');
      titleInput?.focus();
    }, 40);
  };

  const handleSelectNote = (note: NoteItem) => {
    setSelectedNoteId(note.id);
    setMobileEditing(true);
    setFormatMenuOpen(false);
    setHighlightMenuOpen(false);
    setMoreMenuOpen(false);
  };

  const handleMoveToTrash = (note: NoteItem) => {
    const now = new Date().toISOString();
    onChangeNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, deletedAt: now, pinned: false } : n))
    );
    if (selectedNoteId === note.id) {
      setMobileEditing(false);
      setSelectedNoteId(null);
    }
    setMoreMenuOpen(false);
    onShowFeedback('Moved note to Recently Deleted.');
  };

  const handleRestoreNote = (note: NoteItem) => {
    onChangeNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, deletedAt: null } : n)));
    onShowFeedback('Note restored.');
  };

  const handlePermanentDelete = (note: NoteItem) => {
    onChangeNotes((prev) => prev.filter((n) => n.id !== note.id));
    if (selectedNoteId === note.id) {
      setSelectedNoteId(null);
      setMobileEditing(false);
    }
    onShowFeedback('Note permanently deleted.');
  };

  const handleEmptyTrash = () => {
    onChangeNotes((prev) => prev.filter((n) => !n.deletedAt));
    if (selectedNote?.deletedAt) {
      setSelectedNoteId(null);
      setMobileEditing(false);
    }
    onShowFeedback('Emptied Recently Deleted.');
  };

  const handleDuplicateNote = (note: NoteItem) => {
    const now = new Date().toISOString();
    const copy: NoteItem = {
      ...note,
      id: `note-${Date.now()}`,
      title: `${note.title || 'Untitled Note'} (Copy)`,
      pinned: false,
      locked: false,
      passcodeHash: undefined,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    onChangeNotes((prev) => [copy, ...prev]);
    setSelectedNoteId(copy.id);
    setMoreMenuOpen(false);
    onShowFeedback('Note duplicated.');
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const id = `folder-${Date.now()}`;
    onChangeFolders((prev) => [...prev, { id, name: trimmed, createdAt: new Date().toISOString() }]);
    setNewFolderName('');
    setCreatingFolder(false);
    setScope(`folder:${id}`);
    onShowFeedback(`Created folder "${trimmed}".`);
  };

  const handleDeleteFolder = (folderId: string) => {
    onChangeFolders((prev) => prev.filter((f) => f.id !== folderId));
    onChangeNotes((prev) =>
      prev.map((n) => (n.folderId === folderId ? { ...n, folderId: null } : n))
    );
    if (scope === `folder:${folderId}`) setScope('all');
    onShowFeedback('Folder removed (notes kept in All Notes).');
  };

  // Rich Editor Formatting Commands
  const execCmd = (cmd: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false, value);
    syncFromEditorDom();
  };

  const applyBlockStyle = (tag: 'H1' | 'H2' | 'H3' | 'P' | 'PRE' | 'BLOCKQUOTE') => {
    execCmd('formatBlock', tag);
    setFormatMenuOpen(false);
  };

  const insertHtmlAtCursor = (html: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      document.execCommand('insertHTML', false, html);
    } else {
      el.insertAdjacentHTML('beforeend', html);
    }
    syncFromEditorDom();
  };

  const insertChecklistItem = () => {
    insertHtmlAtCursor(
      `<ul class="note-checklist" data-checklist="true"><li><label class="note-check-row"><input type="checkbox" /><span>To-do item</span></label></li></ul><p><br></p>`
    );
  };

  const insertDashedList = () => {
    insertHtmlAtCursor(
      `<ul class="note-dashed" data-dashed="true"><li>List item</li></ul><p><br></p>`
    );
  };

  const insertTable = () => {
    insertHtmlAtCursor(
      `<table class="note-table"><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>Cell</td><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td><td>Cell</td></tr></tbody></table><p><br></p>`
    );
  };

  const addTableRow = () => {
    const el = editorRef.current;
    if (!el) return;
    const tables = el.querySelectorAll('table');
    const table = tables[tables.length - 1];
    if (!table) {
      insertTable();
      return;
    }
    const cols = table.rows[0]?.cells.length || 3;
    const tbody = table.tBodies[0] || table;
    const tr = document.createElement('tr');
    for (let i = 0; i < cols; i++) {
      const td = document.createElement('td');
      td.textContent = '';
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
    syncFromEditorDom();
  };

  const insertCollapsibleSection = () => {
    insertHtmlAtCursor(
      `<details open class="note-collapsible"><summary>Collapsible Section</summary><div class="note-collapsible-body">Write hidden or expandable notes here...</div></details><p><br></p>`
    );
  };

  const handleEvaluateMath = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      onShowFeedback('Select or type a math expression (e.g. 24 * 6 + 15) then tap =.');
      return;
    }

    const selectedText = sel.toString().trim();
    if (selectedText) {
      const result = evaluateMathExpression(selectedText);
      if (result !== null) {
        const cleanExpr = selectedText.replace(/=\s*$/, '').trim();
        document.execCommand(
          'insertHTML',
          false,
          `${cleanExpr} = <strong class="text-amber-300">${result}</strong> `
        );
        syncFromEditorDom();
        onShowFeedback(`Solved: ${cleanExpr} = ${result}`);
        return;
      }
    }

    // Otherwise check text before cursor on current line
    const anchor = sel.anchorNode;
    if (anchor && anchor.nodeType === Node.TEXT_NODE) {
      const text = (anchor.textContent ?? '').slice(0, sel.anchorOffset);
      const match = text.match(/([0-9][0-9+\-*/^().%\s×÷−,]*?)\s*=?$/);
      if (match) {
        const result = evaluateMathExpression(match[1]);
        if (result !== null) {
          const suffix = text.trimEnd().endsWith('=') ? ` ` : ` = `;
          document.execCommand(
            'insertHTML',
            false,
            `${suffix}<strong class="text-amber-300">${result}</strong> `
          );
          syncFromEditorDom();
          onShowFeedback(`Solved: ${match[1].trim()} = ${result}`);
          return;
        }
      }
    }
    onShowFeedback('Type an equation like 125 * 4 + 30 then tap = to solve inline.');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      insertHtmlAtCursor(
        `<p><img src="${dataUrl}" alt="${file.name.replace(/"/g, '')}" class="note-image" /></p><p><br></p>`
      );
      onShowFeedback('Photo added to note.');
    } catch {
      onShowFeedback('Could not load that image.');
    }
  };

  const handleInsertSketch = (dataUrl: string) => {
    setSketchOpen(false);
    insertHtmlAtCursor(
      `<p><img src="${dataUrl}" alt="Handwritten sketch" class="note-image" /></p><p><br></p>`
    );
    onShowFeedback('Sketch inserted into note.');
  };

  // Interactive Checklist click handler + optional Apple Notes Auto-Sort checked to bottom
  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      const cb = target as HTMLInputElement;
      const li = cb.closest('li');
      const ul = cb.closest('ul.note-checklist');
      if (li) {
        if (cb.checked) li.setAttribute('data-checked', 'true');
        else li.removeAttribute('data-checked');
      }
      if (autoSortChecked && ul && li) {
        window.setTimeout(() => {
          const items = Array.from(ul.children).filter((c) => c.tagName === 'LI');
          const unchecked = items.filter((item) => {
            const box = item.querySelector<HTMLInputElement>('input[type="checkbox"]');
            return !box?.checked;
          });
          const checked = items.filter((item) => {
            const box = item.querySelector<HTMLInputElement>('input[type="checkbox"]');
            return Boolean(box?.checked);
          });
          [...unchecked, ...checked].forEach((item) => ul.appendChild(item));
          syncFromEditorDom();
        }, 120);
        return;
      }
      syncFromEditorDom();
    }
  };

  // Smart Enter inside checklist adds a new checkbox item
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const li =
        node?.nodeType === Node.ELEMENT_NODE
          ? (node as HTMLElement).closest('ul.note-checklist > li')
          : node?.parentElement?.closest('ul.note-checklist > li');
      if (li) {
        e.preventDefault();
        const spanText = li.querySelector('span')?.textContent?.trim() ?? '';
        if (!spanText) {
          // Empty checklist item -> exit checklist cleanly
          const ul = li.parentElement;
          li.remove();
          const p = document.createElement('p');
          p.innerHTML = '<br>';
          ul?.after(p);
          const range = document.createRange();
          range.setStart(p, 0);
          range.collapse(true);
          sel?.removeAllRanges();
          sel?.addRange(range);
        } else {
          const newLi = document.createElement('li');
          newLi.innerHTML =
            '<label class="note-check-row"><input type="checkbox" /><span>\u200B</span></label>';
          li.after(newLi);
          const newSpan = newLi.querySelector('span');
          if (newSpan) {
            const range = document.createRange();
            range.selectNodeContents(newSpan);
            range.collapse(false);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }
        }
        syncFromEditorDom();
      }
    }
  };

  // Passcode Lock / Unlock handler
  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeModal) return;
    const targetNote = notes.find((n) => n.id === passcodeModal.noteId);
    if (!targetNote) return;

    const clean = passcodeInput.trim();
    if (clean.length < 4) {
      setPasscodeError('Passcode must be at least 4 characters.');
      return;
    }

    if (passcodeModal.mode === 'lock') {
      if (clean !== passcodeConfirm.trim()) {
        setPasscodeError('Passcodes do not match.');
        return;
      }
      const digest = await hashPasscode(clean);
      updateNoteById(targetNote.id, { locked: true, passcodeHash: digest });
      setUnlockedIds((prev) => {
        const next = new Set(prev);
        next.delete(targetNote.id);
        return next;
      });
      setPasscodeModal(null);
      setPasscodeInput('');
      setPasscodeConfirm('');
      setPasscodeError(null);
      onShowFeedback('Note locked with passcode.');
      return;
    }

    const digest = await hashPasscode(clean);
    if (digest !== targetNote.passcodeHash) {
      setPasscodeError('Incorrect passcode. Please try again.');
      return;
    }

    if (passcodeModal.mode === 'unlock') {
      setUnlockedIds((prev) => new Set(prev).add(targetNote.id));
      onShowFeedback('Note unlocked for this session.');
    } else if (passcodeModal.mode === 'remove-lock') {
      updateNoteById(targetNote.id, { locked: false, passcodeHash: undefined });
      setUnlockedIds((prev) => {
        const next = new Set(prev);
        next.delete(targetNote.id);
        return next;
      });
      onShowFeedback('Lock removed from note.');
    }
    setPasscodeModal(null);
    setPasscodeInput('');
    setPasscodeConfirm('');
    setPasscodeError(null);
  };

  const handleCopyNote = async (note: NoteItem) => {
    try {
      await navigator.clipboard.writeText(noteToMarkdown(note));
      onShowFeedback('Copied note to clipboard.');
    } catch {
      onShowFeedback('Could not access clipboard.');
    }
    setMoreMenuOpen(false);
  };

  const handleDownloadMarkdown = (note: NoteItem) => {
    const md = noteToMarkdown(note);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (note.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    a.download = `${slug || 'note'}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMoreMenuOpen(false);
    onShowFeedback('Exported note as Markdown (.md).');
  };

  const handlePrintNote = () => {
    setMoreMenuOpen(false);
    window.print();
  };

  const wordCount = useMemo(() => {
    if (!selectedNote || isLockedView) return 0;
    const combined = `${selectedNote.title} ${selectedNote.plainText}`.trim();
    return combined ? combined.split(/\s+/).length : 0;
  }, [selectedNote, isLockedView]);

  const pinnedNotes = visibleNotes.filter((n) => n.pinned && scope !== 'trash');
  const regularNotes = visibleNotes.filter((n) => !n.pinned || scope === 'trash');

  const paperClass =
    selectedNote?.paperStyle === 'lined'
      ? 'note-paper-lined'
      : selectedNote?.paperStyle === 'grid'
      ? 'note-paper-grid'
      : selectedNote?.paperStyle === 'dotted'
      ? 'note-paper-dotted'
      : '';

  return (
    <div className="obsidian-card overflow-hidden flex flex-col lg:grid lg:grid-cols-[220px_280px_1fr] min-h-[calc(100dvh-11rem)] lg:min-h-[calc(100vh-8rem)]">
      {/* COLUMN 1: Folders & Tags Sidebar */}
      <aside
        className={`${
          mobileEditing ? 'hidden lg:flex' : 'flex'
        } flex-col border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#14151A]`}
      >
        <div className="p-3 lg:p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/45">
              Folders
            </span>
            <button
              type="button"
              onClick={() => setCreatingFolder((v) => !v)}
              aria-label="New folder"
              className="min-h-[32px] px-2 inline-flex items-center gap-1 text-xs font-semibold text-[#FF8D75] hover:bg-[#F26C4F]/15 rounded-lg transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          {creatingFolder && (
            <form onSubmit={handleCreateFolder} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                autoFocus
                className="flex-1 min-w-0 h-9 px-2.5 text-xs bg-[#121317] text-white placeholder:text-white/35 border border-white/15 rounded-lg focus:outline-none focus:border-[#F26C4F]"
              />
              <button
                type="submit"
                className="h-9 px-2.5 text-xs font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-lg"
              >
                Add
              </button>
            </form>
          )}

          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setSelectedTag(null);
              }}
              className={`shrink-0 lg:w-full min-h-[36px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                scope === 'all' && !selectedTag
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/25'
                  : 'text-white/75 hover:bg-white/[0.06]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Folder className="w-3.5 h-3.5 text-amber-400" />
                <span>All Notes</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/45">
                {activeNotes.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setScope('pinned');
                setSelectedTag(null);
              }}
              className={`shrink-0 lg:w-full min-h-[36px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                scope === 'pinned'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/25'
                  : 'text-white/75 hover:bg-white/[0.06]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Pin className="w-3.5 h-3.5 text-amber-400" />
                <span>Pinned</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/45">
                {pinnedCount}
              </span>
            </button>

            {folders.map((folder) => {
              const count = activeNotes.filter((n) => n.folderId === folder.id).length;
              const active = scope === `folder:${folder.id}`;
              return (
                <div key={folder.id} className="shrink-0 lg:w-full flex items-center group">
                  <button
                    type="button"
                    onClick={() => {
                      setScope(`folder:${folder.id}`);
                      setSelectedTag(null);
                    }}
                    className={`flex-1 min-h-[36px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/25'
                        : 'text-white/75 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Folder className="w-3.5 h-3.5 text-white/45 shrink-0" />
                      <span className="truncate">{folder.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-white/45">
                      {count}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFolder(folder.id)}
                    aria-label={`Delete folder ${folder.name}`}
                    className="hidden lg:group-hover:flex h-7 w-7 items-center justify-center rounded text-white/35 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            {courses.map((course) => {
              const count = activeNotes.filter((n) => n.courseId === course.id).length;
              const active = scope === `course:${course.id}`;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => {
                    setScope(`course:${course.id}`);
                    setSelectedTag(null);
                  }}
                  className={`shrink-0 lg:w-full min-h-[36px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#F26C4F]/20 text-[#FF9B85] ring-1 ring-inset ring-[#F26C4F]/30'
                      : 'text-white/75 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate">{course.title}</span>
                  <span className="font-mono tabular-nums text-[11px] text-white/45">
                    {count}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setScope('trash');
                setSelectedTag(null);
              }}
              className={`shrink-0 lg:w-full min-h-[36px] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
                scope === 'trash'
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-inset ring-rose-400/25'
                  : 'text-white/60 hover:bg-white/[0.06]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Trash2 className="w-3.5 h-3.5" />
                <span>Recently Deleted</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/45">
                {trashedNotes.length}
              </span>
            </button>
          </div>

          {/* Smart Tags Browser */}
          {allTags.length > 0 && (
            <div className="pt-2.5 border-t border-white/[0.08] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/45 inline-flex items-center gap-1">
                  <Hash className="w-3 h-3" />
                  Tags
                </span>
                {selectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className="text-[11px] text-[#FF8D75] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                    className={`px-2 py-1 text-xs rounded-lg border transition-colors ${
                      selectedTag === tag
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 font-medium'
                        : 'bg-white/[0.05] border-white/10 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    {tag} <span className="text-[10px] text-white/40">{count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* COLUMN 2: Notes List / Gallery */}
      <section
        aria-label="Notes list"
        className={`${
          mobileEditing ? 'hidden lg:flex' : 'flex'
        } flex-col border-r-0 lg:border-r border-white/[0.08] bg-[#18191E] min-w-0`}
      >
        <div className="p-3 border-b border-white/[0.08] space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or #tags..."
                aria-label="Search notes"
                className="w-full h-9 pl-8 pr-3 text-xs bg-[#121317] text-white placeholder:text-white/35 border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateNote}
              aria-label="New Note"
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Sort notes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as NoteSortBy)}
              className="h-8 px-2 text-xs text-white/75 bg-[#121317] border border-white/10 rounded-lg focus:outline-none [color-scheme:dark]"
            >
              <option value="updated">Sorted by Date Edited</option>
              <option value="created">Sorted by Date Created</option>
              <option value="title">Sorted by Title</option>
            </select>

            <div className="flex items-center gap-1">
              {scope === 'trash' && trashedNotes.length > 0 && (
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  className="h-8 px-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 rounded-lg"
                >
                  Empty
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'list' ? 'gallery' : 'list')}
                aria-label={viewMode === 'list' ? 'Switch to gallery view' : 'Switch to list view'}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"
              >
                {viewMode === 'list' ? (
                  <LayoutGrid className="w-3.5 h-3.5" />
                ) : (
                  <List className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          {visibleNotes.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2.5">
              <p className="text-sm font-semibold text-white/85">
                {scope === 'trash' ? 'Recently Deleted is empty' : 'No notes yet'}
              </p>
              <p className="text-xs text-white/45">
                {scope === 'trash'
                  ? 'Deleted notes appear here so you can restore them anytime.'
                  : 'Create a note for lecture summaries, checklists, sketches, tables, or quick math.'}
              </p>
              {scope !== 'trash' && (
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl transition-colors"
                >
                  Create your first note
                </button>
              )}
            </div>
          ) : (
            <>
              {pinnedNotes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                    Pinned
                  </div>
                  <div className={viewMode === 'gallery' ? 'grid grid-cols-2 gap-2' : 'space-y-1'}>
                    {pinnedNotes.map((note) => (
                      <NoteListCard
                        key={note.id}
                        note={note}
                        active={selectedNoteId === note.id}
                        viewMode={viewMode}
                        courseTitle={note.courseId ? courseMap.get(note.courseId)?.title : undefined}
                        onSelect={() => handleSelectNote(note)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {regularNotes.length > 0 && (
                <div className="space-y-1.5">
                  {pinnedNotes.length > 0 && (
                    <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                      Notes
                    </div>
                  )}
                  <div className={viewMode === 'gallery' ? 'grid grid-cols-2 gap-2' : 'space-y-1'}>
                    {regularNotes.map((note) => (
                      <NoteListCard
                        key={note.id}
                        note={note}
                        active={selectedNoteId === note.id}
                        viewMode={viewMode}
                        courseTitle={note.courseId ? courseMap.get(note.courseId)?.title : undefined}
                        onSelect={() => handleSelectNote(note)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* COLUMN 3: Rich Editor */}
      <section
        aria-label="Note editor"
        className={`${
          mobileEditing ? 'flex' : 'hidden lg:flex'
        } flex-col min-w-0 bg-[#1B1D23] relative`}
      >
        {!selectedNote ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <p className="text-base font-bold text-white">Select or create a note</p>
            <p className="text-xs text-white/50 max-w-xs">
              Write lecture notes with checklists, tables, sketches, photo attachments, collapsible sections, #tags, passcode locks, and inline math.
            </p>
            <button
              type="button"
              onClick={handleCreateNote}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl transition-colors"
            >
              + New Note
            </button>
          </div>
        ) : (
          <>
            {/* Top Editor Action Bar */}
            <div className="px-3 sm:px-4 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#18191E]">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileEditing(false)}
                  aria-label="Back to notes list"
                  className="lg:hidden min-h-[38px] px-2 inline-flex items-center gap-1 text-xs font-semibold text-[#FF8D75] hover:bg-[#F26C4F]/15 rounded-lg"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Notes</span>
                </button>

                {selectedNote.deletedAt ? (
                  <span className="text-xs font-semibold text-rose-400">In Recently Deleted</span>
                ) : (
                  <div className="hidden sm:flex items-center gap-2 min-w-0">
                    <select
                      aria-label="Note folder"
                      value={selectedNote.folderId ?? ''}
                      onChange={(e) =>
                        updateNoteById(selectedNote.id, { folderId: e.target.value || null })
                      }
                      className="h-8 px-2 text-xs text-white/80 bg-[#121317] border border-white/10 rounded-lg max-w-[130px] [color-scheme:dark]"
                    >
                      <option value="">No Folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    {courses.length > 0 && (
                      <select
                        aria-label="Linked course"
                        value={selectedNote.courseId ?? ''}
                        onChange={(e) =>
                          updateNoteById(selectedNote.id, { courseId: e.target.value || null })
                        }
                        className="h-8 px-2 text-xs text-white/80 bg-[#121317] border border-white/10 rounded-lg max-w-[140px] [color-scheme:dark]"
                      >
                        <option value="">No Course</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {selectedNote.deletedAt ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRestoreNote(selectedNote)}
                      className="min-h-[36px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 rounded-lg"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(selectedNote)}
                      className="min-h-[36px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Forever
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateNoteById(selectedNote.id, { pinned: !selectedNote.pinned })
                      }
                      aria-label={selectedNote.pinned ? 'Unpin note' : 'Pin note'}
                      title={selectedNote.pinned ? 'Unpin note' : 'Pin note'}
                      className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                        selectedNote.pinned
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-white/60 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {selectedNote.pinned ? (
                        <PinOff className="w-4 h-4" />
                      ) : (
                        <Pin className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPasscodeInput('');
                        setPasscodeConfirm('');
                        setPasscodeError(null);
                        if (!selectedNote.locked) {
                          setPasscodeModal({ mode: 'lock', noteId: selectedNote.id });
                        } else if (unlockedIds.has(selectedNote.id)) {
                          setUnlockedIds((prev) => {
                            const next = new Set(prev);
                            next.delete(selectedNote.id);
                            return next;
                          });
                          onShowFeedback('Note locked.');
                        } else {
                          setPasscodeModal({ mode: 'unlock', noteId: selectedNote.id });
                        }
                      }}
                      aria-label={selectedNote.locked ? 'Lock / Unlock note' : 'Lock note'}
                      title={
                        !selectedNote.locked
                          ? 'Lock note with passcode'
                          : unlockedIds.has(selectedNote.id)
                          ? 'Re-lock note'
                          : 'Unlock note'
                      }
                      className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                        selectedNote.locked
                          ? 'bg-[#F26C4F] text-white'
                          : 'text-white/60 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {selectedNote.locked && !unlockedIds.has(selectedNote.id) ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <LockOpen className="w-4 h-4" />
                      )}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen((v) => !v);
                          setFormatMenuOpen(false);
                          setHighlightMenuOpen(false);
                        }}
                        aria-label="Note actions"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {moreMenuOpen && (
                        <div className="absolute right-0 mt-1 w-56 bg-[#23252C] border border-white/15 rounded-2xl shadow-2xl py-1.5 z-30">
                          {/* Paper Style (Lines & Grids) */}
                          <div className="px-3 py-1.5">
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-white/45 mb-1.5">
                              Lines & Grids
                            </span>
                            <div className="grid grid-cols-4 gap-1">
                              {(['plain', 'lined', 'grid', 'dotted'] as NotePaperStyle[]).map(
                                (style) => (
                                  <button
                                    key={style}
                                    type="button"
                                    onClick={() => {
                                      updateNoteById(selectedNote.id, { paperStyle: style });
                                      setMoreMenuOpen(false);
                                    }}
                                    className={`py-1 text-[11px] capitalize rounded-md border ${
                                      selectedNote.paperStyle === style
                                        ? 'bg-[#F26C4F]/20 border-[#F26C4F] text-[#FF9B85] font-semibold'
                                        : 'bg-white/[0.04] border-white/10 text-white/70 hover:bg-white/10'
                                    }`}
                                  >
                                    {style}
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          <div className="my-1 border-t border-white/10" />

                          <button
                            type="button"
                            onClick={() => {
                              onToggleAutoSortChecked();
                              setMoreMenuOpen(false);
                            }}
                            className="w-full px-3 py-2 flex items-center justify-between text-xs text-white/85 hover:bg-white/[0.07]"
                          >
                            <span>Auto-sort checked items</span>
                            {autoSortChecked && <Check className="w-3.5 h-3.5 text-[#FF8D75]" />}
                          </button>

                          {selectedNote.locked && (
                            <button
                              type="button"
                              onClick={() => {
                                setMoreMenuOpen(false);
                                setPasscodeInput('');
                                setPasscodeError(null);
                                setPasscodeModal({
                                  mode: 'remove-lock',
                                  noteId: selectedNote.id,
                                });
                              }}
                              className="w-full px-3 py-2 flex items-center gap-2 text-xs text-white/85 hover:bg-white/[0.07]"
                            >
                              <LockOpen className="w-3.5 h-3.5 text-white/50" />
                              Remove Lock
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDuplicateNote(selectedNote)}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs text-white/85 hover:bg-white/[0.07]"
                          >
                            <Copy className="w-3.5 h-3.5 text-white/50" />
                            Duplicate Note
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyNote(selectedNote)}
                            disabled={isLockedView}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs text-white/85 hover:bg-white/[0.07] disabled:opacity-40"
                          >
                            <Copy className="w-3.5 h-3.5 text-white/50" />
                            Copy Plain Text
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadMarkdown(selectedNote)}
                            disabled={isLockedView}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs text-white/85 hover:bg-white/[0.07] disabled:opacity-40"
                          >
                            <Download className="w-3.5 h-3.5 text-white/50" />
                            Export Markdown (.md)
                          </button>

                          <button
                            type="button"
                            onClick={handlePrintNote}
                            disabled={isLockedView}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs text-white/85 hover:bg-white/[0.07] disabled:opacity-40"
                          >
                            <Printer className="w-3.5 h-3.5 text-white/50" />
                            Print / Save PDF
                          </button>

                          <div className="my-1 border-t border-white/10" />

                          <button
                            type="button"
                            onClick={() => handleMoveToTrash(selectedNote)}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Note
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Locked Note Gate */}
            {isLockedView ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.08] border border-white/10 flex items-center justify-center text-[#FF8D75]">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">This Note is Locked</h3>
                  <p className="text-xs text-white/50 max-w-xs">
                    Enter your note passcode to view or edit &ldquo;{selectedNote.title || 'Untitled Note'}&rdquo;.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPasscodeInput('');
                    setPasscodeError(null);
                    setPasscodeModal({ mode: 'unlock', noteId: selectedNote.id });
                  }}
                  className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl transition-colors"
                >
                  View Note
                </button>
              </div>
            ) : (
              <>
                {/* Rich Formatting Toolbar */}
                {!selectedNote.deletedAt && (
                  <div className="px-2.5 py-1.5 border-b border-white/[0.08] bg-[#14151A] flex items-center gap-0.5 overflow-x-auto">
                    {/* Text Style Menu (Aa) */}
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setFormatMenuOpen((v) => !v);
                          setHighlightMenuOpen(false);
                        }}
                        aria-label="Text styles"
                        title="Text styles (Title, Heading, Body, Monostyled)"
                        className="h-8 px-2 inline-flex items-center gap-1 text-xs font-semibold text-white/80 hover:bg-white/10 rounded-lg"
                      >
                        <Type className="w-3.5 h-3.5" />
                        <span>Aa</span>
                      </button>
                      {formatMenuOpen && (
                        <div className="fixed sm:absolute left-4 sm:left-0 mt-1 w-44 bg-[#23252C] border border-white/15 rounded-xl shadow-2xl py-1 z-30">
                          <button
                            type="button"
                            onClick={() => applyBlockStyle('H1')}
                            className="w-full px-3 py-1.5 text-left text-base font-bold text-white hover:bg-white/10"
                          >
                            Title
                          </button>
                          <button
                            type="button"
                            onClick={() => applyBlockStyle('H2')}
                            className="w-full px-3 py-1.5 text-left text-sm font-semibold text-white hover:bg-white/10"
                          >
                            Heading
                          </button>
                          <button
                            type="button"
                            onClick={() => applyBlockStyle('H3')}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold text-white/80 hover:bg-white/10"
                          >
                            Subheading
                          </button>
                          <button
                            type="button"
                            onClick={() => applyBlockStyle('P')}
                            className="w-full px-3 py-1.5 text-left text-xs text-white/80 hover:bg-white/10"
                          >
                            Body
                          </button>
                          <button
                            type="button"
                            onClick={() => applyBlockStyle('PRE')}
                            className="w-full px-3 py-1.5 text-left text-xs font-mono text-white/80 hover:bg-white/10"
                          >
                            Monostyled
                          </button>
                        </div>
                      )}
                    </div>

                    <ToolbarDivider />

                    <ToolbarBtn label="Bold" onClick={() => execCmd('bold')}>
                      <Bold className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Italic" onClick={() => execCmd('italic')}>
                      <Italic className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Underline" onClick={() => execCmd('underline')}>
                      <Underline className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Strikethrough" onClick={() => execCmd('strikeThrough')}>
                      <Strikethrough className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    {/* Highlight color popover */}
                    <div className="relative shrink-0">
                      <ToolbarBtn
                        label="Highlight text"
                        onClick={() => {
                          setHighlightMenuOpen((v) => !v);
                          setFormatMenuOpen(false);
                        }}
                      >
                        <Highlighter className="w-3.5 h-3.5 text-amber-400" />
                      </ToolbarBtn>
                      {highlightMenuOpen && (
                        <div className="fixed sm:absolute left-4 sm:left-0 mt-1 p-2 bg-[#23252C] border border-white/15 rounded-xl shadow-2xl flex items-center gap-1.5 z-30">
                          {HIGHLIGHT_SWATCHES.map((s) => (
                            <button
                              key={s.label}
                              type="button"
                              onClick={() => {
                                execCmd('hiliteColor', s.color);
                                setHighlightMenuOpen(false);
                              }}
                              aria-label={`Highlight ${s.label}`}
                              title={s.label}
                              className="w-6 h-6 rounded-full border border-white/25 flex items-center justify-center text-[10px] text-white/80"
                              style={{ backgroundColor: s.color === 'transparent' ? '#18191E' : s.color }}
                            >
                              {s.color === 'transparent' ? '×' : ''}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <ToolbarBtn label="Block quote" onClick={() => applyBlockStyle('BLOCKQUOTE')}>
                      <Quote className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Monostyled code" onClick={() => applyBlockStyle('PRE')}>
                      <Code className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <ToolbarDivider />

                    <ToolbarBtn label="Insert checklist" onClick={insertChecklistItem}>
                      <ListChecks className="w-3.5 h-3.5 text-amber-400" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Bulleted list" onClick={() => execCmd('insertUnorderedList')}>
                      <List className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Dashed list" onClick={insertDashedList}>
                      <span className="text-xs font-mono leading-none">—</span>
                    </ToolbarBtn>
                    <ToolbarBtn label="Numbered list" onClick={() => execCmd('insertOrderedList')}>
                      <ListOrdered className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <ToolbarDivider />

                    <ToolbarBtn label="Insert table" onClick={insertTable}>
                      <Table2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Add table row" onClick={addTableRow}>
                      <Grid2x2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Collapsible section" onClick={insertCollapsibleSection}>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      label="Attach photo"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Draw sketch" onClick={() => setSketchOpen(true)}>
                      <PenTool className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      label="Solve math expression (=)"
                      onClick={handleEvaluateMath}
                    >
                      <Calculator className="w-3.5 h-3.5 text-[#FF8D75]" />
                    </ToolbarBtn>

                    <ToolbarDivider />

                    <ToolbarBtn label="Undo" onClick={() => execCmd('undo')}>
                      <Undo2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn label="Redo" onClick={() => execCmd('redo')}>
                      <Redo2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </div>
                )}

                {/* Note Title + Editable Canvas */}
                <div className={`flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 ${paperClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-white/40">
                    <span>
                      Edited {new Date(selectedNote.updatedAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>{wordCount} words</span>
                  </div>

                  {/* Mobile Folder/Course quick pickers */}
                  {!selectedNote.deletedAt && (
                    <div className="flex sm:hidden items-center gap-2">
                      <select
                        aria-label="Note folder"
                        value={selectedNote.folderId ?? ''}
                        onChange={(e) =>
                          updateNoteById(selectedNote.id, { folderId: e.target.value || null })
                        }
                        className="flex-1 h-8 px-2 text-xs text-white/80 bg-[#121317] border border-white/10 rounded-lg [color-scheme:dark]"
                      >
                        <option value="">No Folder</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      {courses.length > 0 && (
                        <select
                          aria-label="Linked course"
                          value={selectedNote.courseId ?? ''}
                          onChange={(e) =>
                            updateNoteById(selectedNote.id, { courseId: e.target.value || null })
                          }
                          className="flex-1 h-8 px-2 text-xs text-white/80 bg-[#121317] border border-white/10 rounded-lg [color-scheme:dark]"
                        >
                          <option value="">No Course</option>
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  <input
                    id="note-title-input"
                    type="text"
                    value={selectedNote.title}
                    disabled={Boolean(selectedNote.deletedAt)}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      const tags = extractHashtags(`${nextTitle} ${selectedNote.plainText}`);
                      updateNoteById(selectedNote.id, { title: nextTitle, tags });
                    }}
                    placeholder="Note Title"
                    className="w-full text-xl sm:text-2xl font-bold tracking-tight text-white bg-transparent placeholder:text-white/25 focus:outline-none"
                  />

                  <div
                    ref={editorRef}
                    contentEditable={!selectedNote.deletedAt}
                    suppressContentEditableWarning
                    onInput={syncFromEditorDom}
                    onClick={handleEditorClick}
                    onKeyDown={handleEditorKeyDown}
                    data-placeholder="Start writing... Use #tags to organize, insert checklists, tables, sketches, or type 120 * 4 and tap the calculator icon."
                    className="note-editor min-h-[320px] text-sm sm:text-[15px] leading-relaxed text-white/90 focus:outline-none"
                  />

                  {selectedNote.tags.length > 0 && (
                    <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-1.5">
                      {selectedNote.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setSelectedTag(tag);
                            setMobileEditing(false);
                          }}
                          className="px-2 py-0.5 text-xs font-medium text-amber-200 bg-amber-500/15 border border-amber-400/25 rounded-md"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </section>

      {/* Sketch Pad Modal */}
      <SketchPadModal
        open={sketchOpen}
        onInsert={handleInsertSketch}
        onClose={() => setSketchOpen(false)}
      />

      {/* Passcode Lock / Unlock Modal */}
      {passcodeModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md pt-[var(--sat)] sm:p-4 animate-ios-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="passcode-modal-title"
        >
          <div className="w-full sm:max-w-sm bg-[#1F2127] border border-white/10 rounded-t-[26px] sm:rounded-[24px] shadow-2xl overflow-hidden pb-[var(--sab)] sm:pb-0 animate-ios-sheet">
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/[0.08]">
              <h2 id="passcode-modal-title" className="text-base font-bold text-white">
                {passcodeModal.mode === 'lock'
                  ? 'Lock Note'
                  : passcodeModal.mode === 'unlock'
                  ? 'Unlock Note'
                  : 'Remove Note Lock'}
              </h2>
              <button
                type="button"
                onClick={() => setPasscodeModal(null)}
                aria-label="Close passcode dialog"
                className="min-h-[36px] min-w-[36px] -mr-2 flex items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePasscodeSubmit} className="p-5 space-y-3.5">
              {passcodeError && (
                <div role="alert" className="px-3 py-2 text-xs text-rose-200 bg-rose-500/15 border border-rose-500/30 rounded-xl">
                  {passcodeError}
                </div>
              )}
              <div>
                <label htmlFor="note-passcode" className="block text-xs font-medium text-white/70 mb-1">
                  {passcodeModal.mode === 'lock' ? 'Create Passcode (min 4 chars)' : 'Enter Passcode'}
                </label>
                <input
                  id="note-passcode"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  autoFocus
                  placeholder="••••"
                  className="w-full h-11 px-3 text-sm bg-[#121317] text-white placeholder:text-white/30 border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
                />
              </div>
              {passcodeModal.mode === 'lock' && (
                <div>
                  <label htmlFor="note-passcode-confirm" className="block text-xs font-medium text-white/70 mb-1">
                    Confirm Passcode
                  </label>
                  <input
                    id="note-passcode-confirm"
                    type="password"
                    value={passcodeConfirm}
                    onChange={(e) => setPasscodeConfirm(e.target.value)}
                    placeholder="••••"
                    className="w-full h-11 px-3 text-sm bg-[#121317] text-white placeholder:text-white/30 border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
                  />
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPasscodeModal(null)}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium text-white/80 bg-white/[0.06] border border-white/10 rounded-xl hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl"
                >
                  {passcodeModal.mode === 'lock'
                    ? 'Set Lock'
                    : passcodeModal.mode === 'unlock'
                    ? 'Unlock'
                    : 'Remove Lock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-label={label}
      title={label}
      className="h-8 min-w-[32px] px-1.5 shrink-0 flex items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white transition-colors"
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="w-px h-4 bg-white/15 mx-1 shrink-0" aria-hidden="true" />;
}

function NoteListCard({
  note,
  active,
  viewMode,
  courseTitle,
  onSelect,
}: {
  note: NoteItem;
  active: boolean;
  viewMode: NoteViewMode;
  courseTitle?: string;
  onSelect: () => void;
}) {
  const { title, snippet } = extractNoteTitleAndSnippet(note.plainText, note.title);
  const timeLabel = formatNoteTimestamp(note.updatedAt);

  if (viewMode === 'gallery') {
    return (
      <button
        type="button"
        onClick={onSelect}
        className={`text-left p-3 rounded-xl border transition-colors flex flex-col justify-between h-32 ${
          active
            ? 'bg-[#F26C4F]/15 border-[#F26C4F]/50'
            : 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.07]'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-semibold text-white truncate">{title}</span>
            {note.locked && <Lock className="w-3 h-3 text-white/50 shrink-0" />}
          </div>
          <p className="text-[11px] text-white/50 line-clamp-3 leading-snug">
            {note.locked ? 'Locked note' : snippet}
          </p>
        </div>
        <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-white/40">
          <span>{timeLabel}</span>
          {note.pinned && <Pin className="w-3 h-3 text-amber-400" />}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors space-y-0.5 ${
        active
          ? 'bg-[#F26C4F]/18 ring-1 ring-inset ring-[#F26C4F]/35'
          : 'hover:bg-white/[0.05]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-white truncate">{title}</span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {note.locked && <Lock className="w-3 h-3 text-white/50" />}
          {note.pinned && <Pin className="w-3 h-3 text-amber-400" />}
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-white/50">
        <span className="font-mono tabular-nums text-[11px] text-white/40 shrink-0">
          {timeLabel}
        </span>
        <span className="truncate">{note.locked ? 'Locked' : snippet}</span>
      </div>
      {courseTitle && (
        <div className="text-[11px] text-[#FF8D75] truncate pt-0.5">{courseTitle}</div>
      )}
    </button>
  );
}
