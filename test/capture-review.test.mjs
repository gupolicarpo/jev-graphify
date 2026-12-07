// Casos da revisão independente da 0.8.x: segredo no nome do arquivo, capturas simultâneas, privacidade ficha e data da nota.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fixture } from './helpers.mjs';
import { captureSession } from '../src/capture.mjs';
import { recall } from '../src/memory.mjs';
const SID = '0f3c9a1e-2222-4222-8333-944455556666';
const user = text => ({ type: 'user', timestamp: '2026-12-07T10:00:00Z', message: { role: 'user', content: text } });
const compacted = text => ({ type: 'user', isCompactSummary: true, timestamp: '2026-12-07T11:00:00Z', message: { role: 'user', content: text } });
const summary = solving => 'Summary:\n1. **Primary Request and Intent:**\n   Make card payment retries safer.\n\n5. **Problem Solving:**\n   ' + solving + '\n\n7. **Pending Tasks:**\n   - none\n';
const lines = list => list.map(x => JSON.stringify(x)).join('\n') + '\n';
async function project(t) {
  const { root } = await fixture(t);
  await mkdir(resolve(root, 'notes/Decisions'), { recursive: true });
  await writeFile(resolve(root, 'notes/Decisions/D-01 Retry three times.md'), '---\ntitle: D-01 Retry three times\nstatus: accepted\n---\n# D-01 Retry three times\nCard payments retry at most three times.\n');
  await writeFile(resolve(root, '.jev-graphify.json'), JSON.stringify({ version: 1, sources: [], skills: [], brain: { roots: ['notes'], inbox: 'Inbox' }, capture: true }));
  const transcript = resolve(root, 'work-transcript', SID + '.jsonl');
  await mkdir(dirname(transcript), { recursive: true });
  return { root, transcript };
}
const input = (transcript, hook_event_name) => ({ session_id: SID, transcript_path: transcript, hook_event_name, cwd: dirname(transcript) });
const inbox = async root => (await readdir(resolve(root, 'notes/Inbox'))).filter(n => n.endsWith('.md'));

test('captura: segredo não vai para o nome do arquivo; temporário não fica no cofre', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('use sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWxYz0123456789 to call the API'), user('second request here'), user('third request here')]));
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'))).status, 'saved');
  const names = await readdir(resolve(root, 'notes/Inbox'));
  assert.ok(!names.some(n => /abcdefghij/i.test(n)), names.join());
  assert.ok(!names.some(n => n.endsWith('.tmp')));
});
test('captura: Stop e SessionEnd ao mesmo tempo geram uma nota só', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('first request here'), user('second request here'), user('third request here'), user('z'.repeat(70000))]));
  const [a, b] = await Promise.all([captureSession(root, input(transcript, 'Stop')), captureSession(root, input(transcript, 'SessionEnd'))]);
  assert.ok([a.status, b.status].every(s => s === 'saved' || s === 'unchanged'), a.status + ' ' + b.status);
  assert.equal((await inbox(root)).length, 1);
  const side = JSON.parse(await readFile(resolve(root, '.jev-graphify/capture/' + SID + '.json'), 'utf8'));
  assert.equal(side.note, b.path);
});
test('captura: em privacidade ficha a consolidação não manda texto ao Jev', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('Make card payment retries safer please'), compacted(summary('Decision: retry 4 times with exponential backoff, replacing D-01 retry three times.'))]));
  const r = await captureSession(root, input(transcript, 'SessionEnd'), { key: 'fictional-test-credential', privacy: 'ficha', consolidate: true, request: async () => { throw Error('no call expected'); } });
  assert.equal(r.status, 'saved'); assert.equal(r.consolidate, 'skipped');
});
test('recall: nota do cofre datada depois da sessão continua na frente da nota de sessão', async t => {
  const { root, transcript } = await project(t);
  await mkdir(resolve(root, 'notes/Archive'), { recursive: true });
  await writeFile(resolve(root, 'notes/Archive/Old minutes.md'), '---\ntitle: Old minutes\n---\n' + Array.from({ length: 70 }, (_, i) => '## Item ' + i + '\n' + 'Meeting minutes about office chairs and lunch. '.repeat(20)).join('\n'));
  await writeFile(resolve(root, 'notes/Decisions/D-02 Retry five times.md'), '---\ntitle: D-02 Retry five times\ndate: 2099-01-01\n---\n# D-02 Retry five times\nCard payments retry five times.\n');
  await writeFile(transcript, lines([user('Explain the retry module in three lines'), compacted(summary('Decision: card payments retry at most 4 times.'))]));
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'))).status, 'saved');
  const request = async (_, o) => {
    const body = JSON.parse(o.body), answers = {};
    for (const [k, q] of Object.entries(body.questions)) answers[k] = { noul: q.instructions.includes('office chairs') || q.instructions.includes('Old minutes') ? 0.05 : 0.9 };
    return new Response(JSON.stringify({ answers, usage: { input_tokens: 7 } }), { headers: { 'content-type': 'application/json' } });
  };
  const r = await recall(root, 'How many times do card payments retry?', { key: 'fictional-test-credential', request, privacy: 'completo', autoMemory: false, memoryDirs: [], budget: 4000 });
  const sources = r.items.map(i => i.source);
  const later = sources.findIndex(s => s.includes('D-02')), session = sources.findIndex(s => /Inbox\/.* session /.test(s)), old = sources.findIndex(s => s.includes('D-01'));
  assert.ok(later >= 0 && session > later, sources.join(' | '));
  assert.ok(old > session, sources.join(' | '));
});
test('captura: nota só convertida para CRLF continua sendo atualizada', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('first request here'), user('second request here'), user('third request here')]));
  const a = await captureSession(root, input(transcript, 'SessionEnd'));
  await writeFile(a.path, (await readFile(a.path, 'utf8')).replace(/\n/g, '\r\n'));
  await writeFile(transcript, lines([user('first request here'), user('second request here'), user('third request here'), user('fourth request about rounding')]));
  const b = await captureSession(root, input(transcript, 'SessionEnd'));
  assert.equal(b.status, 'saved'); assert.match(await readFile(a.path, 'utf8'), /fourth request about rounding/);
});
test('recall: sem nota de sessão no resultado a ordem não muda por data', async t => {
  const { root } = await project(t);
  await mkdir(resolve(root, 'notes/Archive'), { recursive: true });
  await writeFile(resolve(root, 'notes/Archive/Old minutes.md'), '---\ntitle: Old minutes\n---\n' + Array.from({ length: 70 }, (_, i) => '## Item ' + i + '\n' + 'Meeting minutes about office chairs and lunch. '.repeat(20)).join('\n'));
  await writeFile(resolve(root, 'notes/Decisions/D-03 Retry note.md'), '---\ntitle: D-03 Retry note\ndate: 2099-01-01\n---\n# D-03 Retry note\nSomething about retries.\n');
  const request = async (_, o) => {
    const body = JSON.parse(o.body), answers = {};
    for (const [k, q] of Object.entries(body.questions)) answers[k] = { noul: q.instructions.includes('office chairs') || q.instructions.includes('Old minutes') ? 0.05 : q.instructions.includes('D-03') ? 0.65 : 0.95 };
    return new Response(JSON.stringify({ answers, usage: { input_tokens: 7 } }), { headers: { 'content-type': 'application/json' } });
  };
  const r = await recall(root, 'How many times do card payments retry?', { key: 'fictional-test-credential', request, privacy: 'completo', autoMemory: false, memoryDirs: [], budget: 4000 });
  const sources = r.items.map(i => i.source);
  assert.ok(sources.findIndex(s => s.includes('D-01')) < sources.findIndex(s => s.includes('D-03')), sources.join(' | '));
});
