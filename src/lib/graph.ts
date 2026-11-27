import { getCollection, type CollectionEntry } from 'astro:content';

import { areaRank, getArea, type Area } from './areas';
import { href } from './href';

export type Note = CollectionEntry<'notes'>;

export interface NoteRef {
  id: string;
  title: string;
  summary: string;
  href: string;
}

export interface AreaGroup {
  area: Area;
  notes: Note[];
}

export const noteHref = (id: string) => href(`/notes/${id}/`);

export const noteArea = (id: string) => (id.includes('/') ? id.split('/')[0]! : 'misc');

export const toRef = (note: Note): NoteRef => ({
  id: note.id,
  title: note.data.title,
  summary: note.data.summary,
  href: noteHref(note.id),
});

/** Drafts are visible while developing but never published. */
export async function getNotes(): Promise<Note[]> {
  const notes = await getCollection('notes', ({ data }) => import.meta.env.DEV || !data.draft);
  return notes.sort(compareNotes);
}

function compareNotes(a: Note, b: Note): number {
  const areaDelta = areaRank(noteArea(a.id)) - areaRank(noteArea(b.id));
  if (areaDelta !== 0) return areaDelta;
  if (a.data.order !== b.data.order) return a.data.order - b.data.order;
  return a.data.title.localeCompare(b.data.title);
}

/** Notes grouped by top-level folder, in the order declared in `areas.ts`. */
export async function getNavTree(): Promise<AreaGroup[]> {
  const notes = await getNotes();
  const groups = new Map<string, Note[]>();

  for (const note of notes) {
    const slug = noteArea(note.id);
    const bucket = groups.get(slug);
    if (bucket) bucket.push(note);
    else groups.set(slug, [note]);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => areaRank(a) - areaRank(b))
    .map(([slug, grouped]) => ({ area: getArea(slug), notes: grouped }));
}

/** Reverse index of the `related` frontmatter field: which notes point *at* a given note. */
export async function getBacklinks(): Promise<Map<string, NoteRef[]>> {
  const notes = await getNotes();
  const byId = new Map(notes.map((n) => [n.id, n]));
  const backlinks = new Map<string, NoteRef[]>();

  for (const note of notes) {
    for (const ref of note.data.related) {
      if (!byId.has(ref.id)) continue;
      const list = backlinks.get(ref.id) ?? [];
      if (!list.some((entry) => entry.id === note.id)) list.push(toRef(note));
      backlinks.set(ref.id, list);
    }
  }

  return backlinks;
}

export async function getTagIndex(): Promise<Map<string, Note[]>> {
  const notes = await getNotes();
  const index = new Map<string, Note[]>();

  for (const note of notes) {
    for (const tag of note.data.tags) {
      const list = index.get(tag) ?? [];
      list.push(note);
      index.set(tag, list);
    }
  }

  return new Map([...index.entries()].sort(([a], [b]) => a.localeCompare(b)));
}
