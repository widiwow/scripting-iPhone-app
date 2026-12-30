import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, expect, it } from 'vitest';
import { actor, type Actor } from './helpers';

// Una relación ambigua o una columna mal escrita dentro de un `select` anidado no siempre
// la detecta TypeScript: aquí cada consulta de la app se ejecuta contra la base real.
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : []; });
const queries = walk('src').flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/\.from\('(\w+)'\)\s*\.select\(\s*(?:'([^']*)'|`([^`]*)`)/g)].map((m) => ({ file, table: m[1]!, columns: m[2] ?? m[3]! })));

let admin: Actor;
beforeAll(async () => { admin = await actor('admin'); });
it('encuentra las consultas', () => expect(queries.length).toBeGreaterThan(20));
it.each(queries)('$table en $file', async ({ table, columns }) => {
  const { error } = await admin.db.from(table).select(columns.replace(/\s+/g, ' ')).limit(1);
  expect(error?.message ?? null).toBeNull();
});
