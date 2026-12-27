import ts from 'typescript';
import { referencePattern, type CodeBlockPayload } from '../types.ts';

// Inline references are stable IDs. For a literal declaration, also rename its local
// uses in this block without touching strings, comments or shadowed bindings.
export function renameDeclaration(block: CodeBlockPayload, next: string) {
  const { template, symbolName, blockKind } = block;
  if (blockKind === 'statement' || blockKind === 'raw' || !template.includes(symbolName)) return template;
  const path = blockKind === 'component' ? '/block.tsx' : '/block.ts';
  const text = template.replace(referencePattern, pill => '_'.repeat(pill.length));
  const service = ts.createLanguageService({
    getCompilationSettings: () => ({ noLib: true, noResolve: true, target: ts.ScriptTarget.Latest }),
    getScriptFileNames: () => [path],
    getScriptVersion: () => '1',
    getScriptSnapshot: file => file === path ? ts.ScriptSnapshot.fromString(text) : undefined,
    getCurrentDirectory: () => '/',
    getDefaultLibFileName: () => '',
    fileExists: file => file === path,
    readFile: file => file === path ? text : undefined,
  });
  try {
    const file = service.getProgram()?.getSourceFile(path);
    for (const statement of file?.statements ?? []) {
      const declarations = ts.isVariableStatement(statement) ? statement.declarationList.declarations : [statement];
      for (const declaration of declarations) {
        if (!ts.isVariableDeclaration(declaration) && !ts.isFunctionDeclaration(declaration) &&
          !ts.isInterfaceDeclaration(declaration) && !ts.isClassDeclaration(declaration) &&
          !ts.isTypeAliasDeclaration(declaration)) continue;
        const name = declaration.name;
        if (!name || !ts.isIdentifier(name) || name.text !== symbolName) continue;
        const uses = service.findRenameLocations(path, name.getStart(file), false, false, true) ?? [];
        let result = template;
        for (const { textSpan, prefixText, suffixText } of uses.toSorted((a, b) => b.textSpan.start - a.textSpan.start)) {
          const { start, length } = textSpan;
          result = result.slice(0, start) + (prefixText ?? '') + next + (suffixText ?? '') + result.slice(start + length);
        }
        return result;
      }
    }
    return template;
  } finally { service.dispose(); }
}
