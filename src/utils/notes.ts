import type { NoteItem, NoteSortBy } from '../types/notes';

const ALLOWED_TAGS = new Set([
  'DIV', 'P', 'BR', 'H1', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE',
  'SPAN', 'MARK', 'BLOCKQUOTE', 'PRE', 'CODE', 'UL', 'OL', 'LI', 'INPUT', 'LABEL',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'DETAILS', 'SUMMARY', 'IMG', 'HR',
]);

const ALLOWED_ATTRS = new Set([
  'class', 'type', 'checked', 'data-checklist', 'data-checked', 'data-dashed',
  'src', 'alt', 'open', 'colspan', 'rowspan',
]);

/**
 * Strict DOM-safe HTML sanitizer for local rich notes (blocks scripts, event handlers, and unsafe URLs).
 */
export function sanitizeNoteHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const cleanNode = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        if (!ALLOWED_TAGS.has(el.tagName)) {
          if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'IFRAME') {
            el.remove();
            continue;
          }
          // Unwrap disallowed formatting tags while keeping their text/children
          while (el.firstChild) node.insertBefore(el.firstChild, el);
          el.remove();
          continue;
        }

        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name === 'style') {
            // Allow only safe background-color / color styles (for highlights & ink)
            const safeParts = attr.value
              .split(';')
              .map((s) => s.trim())
              .filter((s) => /^(background-color|color)\s*:\s*[#a-z0-9(),.\s%-]+$/i.test(s));
            if (safeParts.length > 0) {
              el.setAttribute('style', safeParts.join('; '));
            } else {
              el.removeAttribute('style');
            }
            continue;
          }
          if (!ALLOWED_ATTRS.has(name)) {
            el.removeAttribute(attr.name);
            continue;
          }
          if (name === 'src') {
            const val = attr.value.trim();
            if (!val.startsWith('data:image/')) {
              el.removeAttribute('src');
            }
          }
          if (name === 'type' && el.tagName === 'INPUT' && attr.value !== 'checkbox') {
            el.setAttribute('type', 'checkbox');
          }
        }
        cleanNode(el);
      }
    }
  };

  cleanNode(root);
  return root.innerHTML;
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const text = (doc.body.textContent ?? '').replace(/\u00a0/g, ' ');
    return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  return html
    .replace(/<(?:br|\/p|\/div|\/h[1-3]|\/li|\/tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractNoteTitleAndSnippet(plainText: string, explicitTitle?: string): {
  title: string;
  snippet: string;
} {
  const lines = plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const title = (explicitTitle?.trim() || lines[0] || 'New Note').slice(0, 120);
  const snippetLines = explicitTitle?.trim()
    ? lines
    : lines.slice(1);
  const snippet = (snippetLines.join(' · ') || 'No additional text').slice(0, 140);
  return { title, snippet };
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/(?:^|[\s(])#([a-zA-Z][a-zA-Z0-9_-]{0,29})/g);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const clean = raw.trim().replace(/^\(/, '').toLowerCase();
    if (clean.startsWith('#') && clean.length > 1) {
      unique.add(clean);
    }
  }
  return Array.from(unique);
}

/**
 * Safe recursive-descent math expression evaluator for Apple Notes-style inline Math Notes (`25 * 4 + 10 =`).
 * Supports +, -, *, /, ^, %, parentheses, and decimals without using eval() or Function().
 */
export function evaluateMathExpression(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/=$/, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/,/g, '')
    .trim();

  if (!cleaned || !/^[0-9+\-*/^().%\s]+$/.test(cleaned)) return null;

  let pos = 0;
  const skipWs = () => {
    while (pos < cleaned.length && /\s/.test(cleaned[pos])) pos++;
  };

  const parseExpression = (): number => {
    let val = parseTerm();
    while (true) {
      skipWs();
      if (cleaned[pos] === '+') {
        pos++;
        val += parseTerm();
      } else if (cleaned[pos] === '-') {
        pos++;
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (true) {
      skipWs();
      if (cleaned[pos] === '*') {
        pos++;
        val *= parsePower();
      } else if (cleaned[pos] === '/') {
        pos++;
        const rhs = parsePower();
        if (rhs === 0) return Number.NaN;
        val /= rhs;
      } else {
        break;
      }
    }
    return val;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    skipWs();
    if (cleaned[pos] === '^') {
      pos++;
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    skipWs();
    if (cleaned[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (cleaned[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipWs();
    let val: number;
    if (cleaned[pos] === '(') {
      pos++;
      val = parseExpression();
      skipWs();
      if (cleaned[pos] !== ')') return Number.NaN;
      pos++;
    } else {
      const start = pos;
      let sawDot = false;
      while (pos < cleaned.length && (/[0-9]/.test(cleaned[pos]) || (!sawDot && cleaned[pos] === '.'))) {
        if (cleaned[pos] === '.') sawDot = true;
        pos++;
      }
      if (start === pos) return Number.NaN;
      val = Number(cleaned.slice(start, pos));
    }
    skipWs();
    if (cleaned[pos] === '%') {
      pos++;
      val /= 100;
    }
    return val;
  };

  const result = parseExpression();
  skipWs();
  if (pos !== cleaned.length || !Number.isFinite(result)) return null;
  return Math.round(result * 1e10) / 1e10;
}

export async function hashPasscode(passcode: string): Promise<string> {
  const input = `flow-note-v1:${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments without subtle crypto
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function filterAndSortNotes(
  notes: NoteItem[],
  opts: {
    scope: 'all' | 'pinned' | 'trash' | `folder:${string}` | `course:${string}`;
    tag: string | null;
    search: string;
    sortBy: NoteSortBy;
  }
): NoteItem[] {
  const q = opts.search.trim().toLowerCase();

  const filtered = notes.filter((n) => {
    if (opts.scope === 'trash') {
      if (!n.deletedAt) return false;
    } else {
      if (n.deletedAt) return false;
      if (opts.scope === 'pinned' && !n.pinned) return false;
      if (opts.scope.startsWith('folder:') && n.folderId !== opts.scope.slice(7)) return false;
      if (opts.scope.startsWith('course:') && n.courseId !== opts.scope.slice(7)) return false;
    }

    if (opts.tag && !n.tags.includes(opts.tag)) return false;

    if (q) {
      const hay = n.locked
        ? `${n.title} ${n.tags.join(' ')}`.toLowerCase()
        : `${n.title} ${n.plainText} ${n.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (opts.scope !== 'trash' && a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (opts.sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }
    if (opts.sortBy === 'created') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function noteToMarkdown(note: NoteItem): string {
  const header = `# ${note.title || 'Untitled Note'}\n\n`;
  const body = note.plainText
    .replace(/^.*\r?\n?/, (first) => (first.trim() === note.title.trim() ? '' : first))
    .trim();
  const tagLine = note.tags.length > 0 ? `\n\nTags: ${note.tags.join(' ')}` : '';
  return `${header}${body}${tagLine}\n`;
}

export function formatNoteTimestamp(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7 && diffDays > 0) {
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function compressImageFile(file: File, maxDimension = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
