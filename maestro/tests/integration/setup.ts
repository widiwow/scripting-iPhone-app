import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { TestProject } from 'vitest/node';

/** Requiere `npm run db:start`. Las pruebas crean sus propios usuarios y nunca apuntan a la nube. */
export default function setup(project: TestProject) {
  const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const s = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
  if (!/127\.0\.0\.1|localhost/.test(s.API_URL)) throw new Error('Las pruebas de integración solo se ejecutan en local.');
  const fnEnv = Object.fromEntries(readFileSync('supabase/functions/.env', 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => l.split(/=(.*)/s).slice(0, 2)));
  project.provide('sb', { url: s.API_URL, key: s.PUBLISHABLE_KEY, secret: s.SECRET_KEY, mail: s.MAILPIT_URL ?? s.INBUCKET_URL ?? 'http://127.0.0.1:54324', webhookSecret: fnEnv.SANDBOX_WEBHOOK_SECRET });
}
declare module 'vitest' {
  export interface ProvidedContext { sb: { url: string; key: string; secret: string; mail: string; webhookSecret: string } }
}
