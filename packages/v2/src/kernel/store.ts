import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import { referencePattern, type Checkpoint, type CompilerDiagnostic, type KolkoLink, type KolkoNode,
  type NodeKind, type SemanticAction } from '../types.ts';

export class V2StoreError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new V2StoreError(400, 'invalid_input', 'Invalid ' + field);
}
export function missing(message = 'Not found'): never {
  throw new V2StoreError(404, 'not_found', message);
}
export function conflict(message: string): never {
  throw new V2StoreError(409, 'conflict', message);
}

type Row = Record<string, SQLOutputValue>;
function node(row: Row): KolkoNode {
  return { ...row, payload: JSON.parse(String(row.payload)) } as KolkoNode;
}
function link(row: Row): KolkoLink {
  return { ...row, slots: JSON.parse(String(row.slots)) } as KolkoLink;
}
export type Item = { node: KolkoNode; link?: KolkoLink };
export type Change = { id: string; before: Item | null; after: Item | null };
export type Op = {
  op_seq: number;
  op_type: SemanticAction['type'];
  target_id: string | null;
  payload: SemanticAction;
  inverse: { changes: Change[]; checkpointId?: string; restoredTo?: number };
  created_at: number;
};
function operation(row: Row): Op {
  return { ...row, payload: JSON.parse(String(row.payload)), inverse: JSON.parse(String(row.inverse)) } as Op;
}

type NodesQuery = { kind?: NodeKind; q?: string; includeDeleted?: boolean; limit?: number };
type LinksQuery = { sourceId?: string; targetId?: string; predicate?: string; includeDeleted?: boolean };
export type V2Store = ReturnType<typeof openV2Store>;

export function openV2Store(dataDir: string) {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(join(dataDir, 'kolko-v2.db'));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS nodes (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,
      predicate TEXT NOT NULL DEFAULT 'relates_to',
      source_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
      target_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
      order_index INTEGER NOT NULL DEFAULT 0, slots TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS links_source ON links(source_id, predicate);
    CREATE INDEX IF NOT EXISTS links_target ON links(target_id, predicate);
    CREATE TABLE IF NOT EXISTS op_log (
      op_seq INTEGER PRIMARY KEY AUTOINCREMENT, op_type TEXT NOT NULL, target_id TEXT,
      payload TEXT NOT NULL, inverse TEXT NOT NULL, created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS op_targets ON op_log(target_id, op_type);
    CREATE TABLE IF NOT EXISTS checkpoints (
      id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, op_seq INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(node_id UNINDEXED, title, searchable_text);
  `);

  const projection = `n.*, (SELECT count(*) FROM links WHERE target_id=n.id AND deleted_at IS NULL
    AND predicate IN ('contains','belongs_to_module','has_step')) AS contains_parent_count`;
  function getNode(id: string) {
    const row = db.prepare(`SELECT ${projection} FROM nodes n WHERE n.id=?`).get(id);
    return row ? node(row) : null;
  }
  function item(id: string): Item | null {
    const row = db.prepare('SELECT * FROM nodes WHERE id=?').get(id);
    if (!row) return null;
    return row.kind === 'link' ? { node: node(row), link: link(db.prepare('SELECT * FROM links WHERE id=?').get(id)!) }
      : { node: node(row) };
  }

  function listNodes({ kind, q = '', includeDeleted, limit }: NodesQuery = {}) {
    check(limit === undefined || Number.isSafeInteger(limit) && limit >= 0, 'limit');
    const match = q.match(/[\p{L}\p{N}_]+/gu)?.map(token => `"${token}"*`).join(' ');
    if (q.trim() && !match) return [];
    return db.prepare(`SELECT ${projection} FROM nodes n
      ${match ? 'JOIN nodes_fts ON node_id=n.id WHERE nodes_fts MATCH ?' : 'WHERE 1'}
      ${includeDeleted ? '' : 'AND n.deleted_at IS NULL'} ${kind ? 'AND n.kind=?' : ''}
      ORDER BY ${match ? 'bm25(nodes_fts),' : ''} n.updated_at DESC, n.id LIMIT ?`)
      .all(...(match ? [match] : []), ...(kind ? [kind] : []), limit ?? -1).map(node);
  }
  function listLinks({ sourceId, targetId, predicate, includeDeleted }: LinksQuery = {}) {
    const values: string[] = [];
    const conditions = [includeDeleted ? '1' : 'deleted_at IS NULL'];
    for (const [key, value] of Object.entries({ source_id: sourceId, target_id: targetId, predicate })) {
      if (value !== undefined) {
        conditions.push(key + '=?');
        values.push(value);
      }
    }
    return db.prepare(`SELECT * FROM links WHERE ${conditions.join(' AND ')} ORDER BY order_index, id`).all(...values).map(link);
  }
  function listOpLog({ limit = 100, beforeOpSeq = Number.MAX_SAFE_INTEGER } = {}) {
    check([limit, beforeOpSeq].every(n => Number.isSafeInteger(n) && n >= 0), 'pagination');
    return db.prepare('SELECT * FROM op_log WHERE op_seq < ? ORDER BY op_seq DESC LIMIT ?')
      .all(beforeOpSeq, limit).map(operation);
  }
  function listCheckpoints() {
    return db.prepare('SELECT * FROM checkpoints ORDER BY rowid DESC').all() as Checkpoint[];
  }
  function getCurrentOpSeq() {
    return Number(db.prepare('SELECT coalesce(max(op_seq),0) AS seq FROM op_log').get()!.seq);
  }
  function recentEvents() {
    // UUIDs and millisecond clocks cannot order consecutive writes or checkpoint replays.
    return db.prepare(`SELECT n.* FROM nodes n WHERE kind='event' AND deleted_at IS NULL
      ORDER BY (SELECT max(op_seq) FROM op_log WHERE target_id=n.id
        AND op_type IN ('CreateNode','RecordEvent')) DESC`).all().map(node);
  }
  function getLatestDiagnostics(projectId?: string): CompilerDiagnostic[] {
    const events = recentEvents();
    const latest = new Map<string, CompilerDiagnostic[]>();
    for (const { payload } of events) {
      const target = String(payload.targetId ?? '');
      if ((!projectId || target === projectId) && !latest.has(target)) {
        latest.set(target, (payload.diagnostics ?? []) as CompilerDiagnostic[]);
      }
    }
    return [...latest.values()].flat();
  }
  function getNodeDetail(id: string) {
    const current = getNode(id);
    if (!current) return null;
    const outgoingLinks = listLinks({ sourceId: id });
    const incomingLinks = listLinks({ targetId: id });
    const targets = new Set([...outgoingLinks.map(l => l.id), ...incomingLinks.map(l => l.id)]);
    const metaLinks = listLinks().filter(l => targets.has(l.target_id));
    const text = String(current.payload.template ?? current.payload.text ?? '');
    const refs = new Set(Array.from(text.matchAll(referencePattern), m => m[1]!));
    const references = [...refs].map(getNode).filter(n => n?.deleted_at === null);
    const verificationEvents = recentEvents().filter(n => incomingLinks.some(l => l.source_id === n.id));
    const diagnostics = getLatestDiagnostics().filter(d => d.nodeId === id);
    return { node: current, outgoingLinks, incomingLinks, metaLinks, references, verificationEvents,
      diagnostics: diagnostics.length ? diagnostics : getLatestDiagnostics(id) };
  }

  function persist({ node: n, link: l }: Item) {
    db.prepare(`INSERT INTO nodes VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
      kind=excluded.kind,title=excluded.title,payload=excluded.payload,
      created_at=excluded.created_at,updated_at=excluded.updated_at,deleted_at=excluded.deleted_at`)
      .run(n.id, n.kind, n.title, JSON.stringify(n.payload), n.created_at, n.updated_at, n.deleted_at);
    if (l) db.prepare(`INSERT INTO links VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
      predicate=excluded.predicate,source_id=excluded.source_id,target_id=excluded.target_id,
      order_index=excluded.order_index,slots=excluded.slots,
      created_at=excluded.created_at,updated_at=excluded.updated_at,deleted_at=excluded.deleted_at`)
      .run(l.id, l.predicate, l.source_id, l.target_id, l.order_index, JSON.stringify(l.slots), l.created_at, l.updated_at, l.deleted_at);
    const searchable = [JSON.stringify(n.payload)];
    if (l) searchable.push(l.predicate, JSON.stringify(l.slots));
    db.prepare('INSERT INTO nodes_fts VALUES (?,?,?)').run(n.id, n.title, searchable.join(' '));
  }

  function write<T>(action: SemanticAction, run: (tx: Transaction) => { target: string; result: T }) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const changes = new Map<string, Change>();
      const inverse: Op['inverse'] = { changes: [] };
      function stage(id: string, after: Item | null) {
        const previous = changes.get(id);
        if (previous) previous.after = after;
        else changes.set(id, { id, before: item(id), after });
      }
      const { target, result } = run({
        get: id => changes.has(id) ? changes.get(id)!.after : item(id),
        put: value => stage(value.node.id, value),
        remove: id => stage(id, null),
        checkpoint(cp) {
          if (!db.prepare('INSERT OR IGNORE INTO checkpoints VALUES (?,?,?,?,?)')
            .run(cp.id, cp.name, cp.op_seq, cp.description, cp.created_at).changes) conflict('Checkpoint exists');
          inverse.checkpointId = cp.id;
        },
        history: seq => db.prepare('SELECT * FROM op_log WHERE op_seq>=? ORDER BY op_seq DESC').all(seq).map(operation),
        restoredTo(seq) { inverse.restoredTo = seq; },
      });
      inverse.changes = [...changes.values()];
      // Flush the entire composite together, including links whose endpoints are also being restored.
      db.exec('PRAGMA defer_foreign_keys = ON');
      for (const { id, after } of changes.values()) {
        db.prepare('DELETE FROM nodes_fts WHERE node_id=?').run(id);
        if (after) persist(after);
        if (!after?.link) db.prepare('DELETE FROM links WHERE id=?').run(id);
      }
      for (const { id, after } of changes.values()) {
        if (!after) {
          if (db.prepare('SELECT 1 FROM links WHERE source_id=? OR target_id=?').get(id, id)) conflict('Node still linked');
          db.prepare('DELETE FROM nodes WHERE id=?').run(id);
        }
        if (after?.link && after.link.deleted_at === null) validateEdge(db, after.link);
      }
      if (db.prepare(`SELECT 1 FROM links l JOIN nodes s ON s.id=l.source_id JOIN nodes t ON t.id=l.target_id
        WHERE l.deleted_at IS NULL AND (s.deleted_at IS NOT NULL OR t.deleted_at IS NOT NULL)`).get()) {
        conflict('Deleted endpoint');
      }
      const row = db.prepare('INSERT INTO op_log(op_type,target_id,payload,inverse,created_at) VALUES (?,?,?,?,?)')
        .run(action.type, target, JSON.stringify(action), JSON.stringify(inverse), Date.now());
      db.exec('COMMIT');
      return { op_seq: Number(row.lastInsertRowid), result };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return { close: () => db.close(), write, getNode, listNodes, listLinks, getNodeDetail,
    getCurrentOpSeq, listCheckpoints, listOpLog, getLatestDiagnostics,
    getStateSnapshot() {
      // Verification freshness must survive truncation of the public operation log.
      const lastEditSeq = Number(db.prepare(`SELECT coalesce(max(op_seq),0) AS seq FROM op_log
        WHERE op_type NOT IN ('RecordEvent', 'CreateCheckpoint')`).get()!.seq);
      return { opSeq: getCurrentOpSeq(), lastEditSeq, nodes: listNodes(), links: listLinks(), checkpoints: listCheckpoints(),
        opLog: listOpLog().map(({ inverse, ...entry }) => entry), diagnostics: getLatestDiagnostics() };
    },
  };
}

export interface Transaction {
  get(id: string): Item | null;
  put(value: Item): void;
  remove(id: string): void;
  checkpoint(cp: Checkpoint): void;
  history(seq: number): Op[];
  restoredTo(seq: number): void;
}

function validateEdge(db: DatabaseSync, edge: KolkoLink) {
  const { source_id, target_id, predicate } = edge;
  if (source_id === target_id) conflict('Self-link');
  if (!['contains', 'belongs_to_module', 'has_step', 'subtype_of'].includes(predicate)) return;
  const hierarchy = predicate === 'subtype_of'
    ? "predicate='subtype_of'"
    : "predicate IN ('contains','belongs_to_module','has_step')";
  if (db.prepare(`WITH RECURSIVE path(id) AS (
    SELECT ? UNION SELECT target_id FROM links JOIN path ON source_id=path.id
    WHERE deleted_at IS NULL AND ${hierarchy}
  ) SELECT 1 FROM path WHERE id=?`).get(target_id, source_id)) conflict('Cycle in ' + predicate);
}
