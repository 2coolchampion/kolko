import type { GraphEntity, GraphEntityDetail } from '@kolko/core';

function edited(a: GraphEntity, b: GraphEntity) {
  return b.updated_at - a.updated_at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function discovery(items: GraphEntity[]) {
  const recent = items.toSorted((a, b) =>
    (b.last_opened_at ?? b.updated_at) - (a.last_opened_at ?? a.updated_at) || edited(a, b));
  const roots = items.filter(item => item.is_root).sort(edited);
  const orphans = items.filter(item => !item.is_root && (item.parent_count ?? 0) === 0).sort(edited);
  return { recent: recent.slice(0, 8), roots, orphans };
}

export function orderedEntityIds(items: GraphEntity[], active?: GraphEntityDetail) {
  const neighbors = new Set((active ? [...active.children, ...active.backlinks] : []).map(link => link.entity.id));
  return items.toSorted((a, b) => Number(neighbors.has(b.id)) - Number(neighbors.has(a.id)) || edited(a, b))
    .map(item => item.id);
}
