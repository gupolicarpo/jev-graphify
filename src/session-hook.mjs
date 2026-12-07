#!/usr/bin/env node
// Hooks de captura de sessão (PreCompact, SessionStart compact, Stop, SessionEnd). Nunca escreve na saída padrão:
// no SessionStart a saída viraria contexto e no Stop poderia bloquear o agente. O resultado vai para .jev-graphify/capture.jsonl.
import { resolve } from 'node:path';
import { mkdir, appendFile } from 'node:fs/promises';
import { optionsFromEnv } from './env.mjs';
import { safePath } from './files.mjs';
const MAX_STDIN = 1048576;
async function readInput() {
  const chunks = []; let size = 0;
  for await (const c of process.stdin) { size += c.length; if (size > MAX_STDIN) return null; chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function main() {
  const env = process.env;
  if (env.JEV_GRAPHIFY_CAPTURE === '0') return;
  const input = await readInput();
  const project = env.JEV_GRAPHIFY_PROJECT || env.CLAUDE_PROJECT_DIR || (typeof input?.cwd === 'string' ? input.cwd : undefined);
  const built = optionsFromEnv({ ...env, ...(project ? { JEV_GRAPHIFY_PROJECT: project } : {}) }, []);
  if (built.error) return;
  const { captureSession } = await import('./capture.mjs');
  const limit = Number(env.JEV_GRAPHIFY_CAPTURE_TIMEOUT_MS) > 0 ? Number(env.JEV_GRAPHIFY_CAPTURE_TIMEOUT_MS) : 50000;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), limit);
  let r;
  try { r = await captureSession(built.project, input, { ...built.options, signal: controller.signal }); }
  catch (e) { r = { status: 'error', message: String(e?.message ?? e).slice(0, 300).replaceAll(built.options.key || '\u0000', '[REDACTED]') }; }
  finally { clearTimeout(timer); }
  if (r.status === 'off') return;
  try {
    const file = await safePath(built.project, '.jev-graphify/capture.jsonl', true);
    await mkdir(resolve(file, '..'), { recursive: true });
    const { path, ...rest } = r;
    await appendFile(file, JSON.stringify({ at: new Date().toISOString(), event: input?.hook_event_name, ...(input?.source ? { source: input.source } : {}), ...rest }) + '\n', { mode: 0o600 });
  } catch {}
}
main().catch(() => {}).finally(() => process.exit(0));
