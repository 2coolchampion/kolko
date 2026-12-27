import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach } from 'vitest';
import { openV2Store } from '../src/kernel/store.ts';
import { dispatchAction } from '../src/kernel/actions.ts';
import type { CodeBlockPayload } from '../src/types.ts';

export function workspace() {
  const dir = mkdtempSync(join(tmpdir(), 'kolko-v2-'));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export function graph() {
  const dir = workspace();
  const store = openV2Store(dir);
  afterEach(() => store.close());
  function thing(title: string, parentId?: string) {
    return dispatchAction(store, { type: 'CreateNode', title, parentId }).result.id;
  }
  function module(parentId: string, filePath: string, rawContent?: string) {
    const language = filePath.split('.').at(-1);
    return dispatchAction(store, { type: 'CreateNode', kind: 'code_module', title: filePath, parentId,
      payload: { filePath, language, rawContent } }).result.id;
  }
  function block(parentId: string, symbolName: string, template: string, blockKind: CodeBlockPayload['blockKind'] = 'const') {
    return dispatchAction(store, { type: 'CreateNode', kind: 'code_block', title: symbolName,
      parentId, parentPredicate: 'belongs_to_module', payload: { symbolName, template, blockKind, exported: true } }).result.id;
  }
  return { dir, store, thing, module, block };
}
