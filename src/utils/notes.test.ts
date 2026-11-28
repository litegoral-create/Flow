import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMathExpression,
  extractHashtags,
  extractNoteTitleAndSnippet,
  filterAndSortNotes,
  hashPasscode,
  noteToMarkdown,
} from './notes';
import type { NoteItem } from '../types/notes';

test('evaluateMathExpression safely solves arithmetic, powers, parentheses, and percentages', () => {
  assert.equal(evaluateMathExpression('125 * 4 + 30 ='), 530);
  assert.equal(evaluateMathExpression('(10 + 5) / 3'), 5);
  assert.equal(evaluateMathExpression('2^10'), 1024);
  assert.equal(evaluateMathExpression('200 * 15%'), 30);
  assert.equal(evaluateMathExpression('10 / 0'), null);
  assert.equal(evaluateMathExpression('alert(1)'), null);
});

test('extractHashtags extracts unique lowercase hashtags from text', () => {
  assert.deepEqual(
    extractHashtags('Lecture 4 #Algorithms #Midterm #algorithms (#cs301) not#tag'),
    ['#algorithms', '#midterm', '#cs301']
  );
});

test('extractNoteTitleAndSnippet derives title and snippet when explicit title is empty', () => {
  const res = extractNoteTitleAndSnippet('Linear Algebra Notes\nEigenvalues and eigenvectors\nExam Friday');
  assert.equal(res.title, 'Linear Algebra Notes');
  assert.equal(res.snippet, 'Eigenvalues and eigenvectors · Exam Friday');
});

test('filterAndSortNotes pins notes first, supports tags/search, and separates Recently Deleted', () => {
  const base: NoteItem[] = [
    {
      id: 'n1',
      title: 'Organic Chem',
      contentHtml: '<p>Alkanes #chem</p>',
      plainText: 'Alkanes #chem',
      folderId: null,
      courseId: null,
      pinned: false,
      locked: false,
      paperStyle: 'plain',
      tags: ['#chem'],
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-05T10:00:00Z',
      deletedAt: null,
    },
    {
      id: 'n2',
      title: 'Exam Checklist',
      contentHtml: '<p>Review chapter 5 #chem</p>',
      plainText: 'Review chapter 5 #chem',
      folderId: 'f1',
      courseId: null,
      pinned: true,
      locked: false,
      paperStyle: 'lined',
      tags: ['#chem'],
      createdAt: '2026-11-02T10:00:00Z',
      updatedAt: '2026-11-02T10:00:00Z',
      deletedAt: null,
    },
    {
      id: 'n3',
      title: 'Old Draft',
      contentHtml: '<p>Deleted</p>',
      plainText: 'Deleted',
      folderId: null,
      courseId: null,
      pinned: false,
      locked: false,
      paperStyle: 'plain',
      tags: [],
      createdAt: '2026-11-01T08:00:00Z',
      updatedAt: '2026-11-01T08:00:00Z',
      deletedAt: '2026-11-03T08:00:00Z',
    },
  ];

  const active = filterAndSortNotes(base, {
    scope: 'all',
    tag: '#chem',
    search: '',
    sortBy: 'updated',
  });
  assert.deepEqual(active.map((n) => n.id), ['n2', 'n1']);

  const trash = filterAndSortNotes(base, {
    scope: 'trash',
    tag: null,
    search: '',
    sortBy: 'updated',
  });
  assert.deepEqual(trash.map((n) => n.id), ['n3']);
});

test('hashPasscode produces consistent digests and noteToMarkdown formats clean output', async () => {
  const h1 = await hashPasscode('1234');
  const h2 = await hashPasscode('1234');
  const h3 = await hashPasscode('9999');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);

  const md = noteToMarkdown({
    id: 'n1',
    title: 'Physics Lab',
    contentHtml: '',
    plainText: 'Measured gravity = 9.81 m/s^2',
    folderId: null,
    courseId: null,
    pinned: false,
    locked: false,
    paperStyle: 'plain',
    tags: ['#physics'],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    deletedAt: null,
  });
  assert.match(md, /^# Physics Lab/);
  assert.match(md, /Tags: #physics/);
});
