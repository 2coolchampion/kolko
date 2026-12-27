import type { GraphEntity } from '@kolko/core';
import type { discovery } from '../entities';

export type BrowseItem = GraphEntity | { title: 'Orphans'; id?: never };

// Only real parents need a children request. The virtual group has no Entity ID.
export function browseRows({ recent, roots, orphans }: ReturnType<typeof discovery>, parent?: BrowseItem) {
  if (parent) return parent.id === undefined ? orphans : undefined;
  const rows: BrowseItem[] = [...recent, ...roots];
  if (orphans.length) rows.push({ title: 'Orphans' });
  return rows;
}
