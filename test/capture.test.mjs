import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile, appendFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fixture } from './helpers.mjs';
import { captureSession, summarySections, readTranscript } from '../src/capture.mjs';
import { openBrain } from '../src/brain.mjs';
import { recall } from '../src/memory.mjs';
const hookFile = resolve('src/session-hook.mjs');
const JUDGE = 'Is this OLDER note a decision';
const SID = '0f3c9a1e-1111-4222-8333-944455556666';
const summary = (solving, pending) => 'This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.\n\nSummary:\n1. **Primary Request and Intent:**\n   Make card payment retries safer.\n\n2. **Key Technical Concepts:**\n   - backoff\n\n3. **Files and Code Sections:**\n   - `src/retry.py`\n     ```python\n     def retry(): pass\n     ```\n\n4. **Errors and fixes:**\n   - Double charge on timeout: fixed with an idempotency key.\n\n5. **Problem Solving:**\n   ' + solving + '\n\n6. **All user messages:**\n   - secret user words\n\n7. **Pending Tasks:**\n   - ' + pending + '\n\n8. **Current Work:**\n   Editing src/retry.py.\n\n9. **Optional Next Step:**\n   Run the tests.\n';
const user = (text, at = '2026-12-07T10:00:00Z') => ({ type: 'user', timestamp: at, message: { role: 'user', content: text } });
const assistant = (content, at = '2026-12-07T10:01:00Z') => ({ type: 'assistant', timestamp: at, message: { role: 'assistant', content } });
const compacted = (text, at) => ({ type: 'user', isCompactSummary: true, timestamp: at, message: { role: 'user', content: text } });
const lines = list => list.map(x => JSON.stringify(x)).join('\n') + '\n';
async function project(t, capture = true, brain = { roots: ['notes'], inbox: 'Inbox' }) {
  const { root } = await fixture(t);
  await mkdir(resolve(root, 'notes/Decisions'), { recursive: true });
  await mkdir(resolve(root, 'src'), { recursive: true });
  await writeFile(resolve(root, 'src/retry.py'), 'def retry():\n    return 3\n');
  await writeFile(resolve(root, 'notes/Decisions/D-01 Retry three times.md'), '---\ntitle: D-01 Retry three times\nstatus: accepted\n---\n# D-01 Retry three times\nCard payments retry at most three times with a fixed 2 second wait.\n');
  await writeFile(resolve(root, '.jev-graphify.json'), JSON.stringify({ version: 1, sources: [], skills: [], brain, ...(capture === null ? {} : { capture }) }));
  const transcript = resolve(root, 'work-transcript', SID + '.jsonl');
  await mkdir(dirname(transcript), { recursive: true });
  return { root, transcript };
}
const input = (transcript, hook_event_name, extra = {}) => ({ session_id: SID, transcript_path: transcript, hook_event_name, cwd: dirname(transcript), ...extra });
const notesIn = async root => { try { return (await readdir(resolve(root, 'notes/Inbox'))).filter(n => n.endsWith('.md')); } catch { return []; } };
test('captura: summarySections lê as seções fixas do resumo de compactação', () => {
  const s = summarySections(summary('Chose exponential backoff.', 'Add jitter'));
  assert.match(s.request, /Make card payment retries safer/);
  assert.match(s.solving, /exponential backoff/);
  assert.match(s.fixes, /idempotency key/);
  assert.match(s.pending, /Add jitter/);
  assert.match(s.current, /Editing src\/retry.py/);
  assert.match(s.files, /src\/retry.py/);
  assert.deepEqual(summarySections('no headings here').raw, 'no headings here');
});
test('captura: sem a chave "capture" não grava nada', async t => {
  const { root, transcript } = await project(t, null);
  await writeFile(transcript, lines([user('one two three'), user('four five six'), user('seven eight nine')]));
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'))).status, 'off');
  assert.deepEqual(await notesIn(root), []);
});
test('captura: "capture" sem pasta (nem brain.inbox) é erro de configuração', async t => {
  const { root, transcript } = await project(t, true, { roots: ['notes'] });
  await writeFile(transcript, lines([user('a b c')]));
  await assert.rejects(captureSession(root, input(transcript, 'SessionEnd')), /capture needs a vault/);
});
test('captura: sessão curta sem compactação nem edição não vira nota', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('hello there friend'), assistant([{ type: 'text', text: 'Hi.' }])]));
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'))).status, 'trivial');
  assert.deepEqual(await notesIn(root), []);
});
test('captura: transcript inválido ou fora do formato é recusado', async t => {
  const { root, transcript } = await project(t);
  assert.equal((await captureSession(root, { ...input(transcript, 'Stop'), session_id: '../x' })).status, 'invalid_input');
  assert.equal((await captureSession(root, { ...input(transcript, 'Stop'), transcript_path: 'rel.jsonl' })).status, 'invalid_input');
  assert.equal((await captureSession(root, input(transcript, 'Stop'))).status, 'no_transcript');
});
test('captura: sem compactação grava pedido, pedidos recentes, último relatório e arquivos alterados', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([
    user('Please make the card retry use exponential backoff'),
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } },
    user('<command-name>/model</command-name>'),
    { ...user('meta line'), isMeta: true },
    assistant([{ type: 'tool_use', name: 'Edit', input: { file_path: resolve(root, 'src/retry.py') } }, { type: 'tool_use', name: 'Edit', input: { file_path: resolve(root, '../outside.py') } }]),
    user('Also cap it at five attempts, key sk-abcdefghijklmnopqrstuvwxyz123456'),
    assistant([{ type: 'text', text: 'Done: backoff is exponential and capped at 5 attempts.' }]),
  ]));
  const r = await captureSession(root, input(transcript, 'SessionEnd'));
  assert.equal(r.status, 'saved'); assert.equal(r.compactions, 0); assert.equal(r.prompts, 2); assert.equal(r.files, 1);
  const text = await readFile(r.path, 'utf8');
  assert.match(text, /^---\ntitle: "Session \d{4}-\d\d-\d\d: Please make the card retry use exponential backoff"/);
  assert.match(text, /\nsource: jev-graphify-capture\n/); assert.match(text, /\nstatus: ended\n/); assert.match(text, /\ncode: \["src\/retry.py"\]\n/);
  assert.match(text, /## Request\nPlease make the card retry/);
  assert.match(text, /## Recent requests\n- [^\n]*cap it at five attempts/);
  assert.match(text, /## Last report from the agent\nDone: backoff is exponential/);
  assert.doesNotMatch(text, /sk-abcdefghij/); assert.match(text, /\[REDACTED\]/);
  assert.doesNotMatch(text, /outside\.py|command-name|meta line/);
});
test('captura: guarda as decisões de cada compactação, reescreve a mesma nota e o Stop só refaz quando o transcript cresce', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('Make card payment retries safer please'), compacted(summary('Chose exponential backoff with base 2 seconds.', 'Add jitter'), '2026-12-07T11:00:00Z'), user('now add jitter to it', '2026-12-07T11:05:00Z')]));
  // No SessionStart(compact) o resumo ainda não está no transcript: só marca pendente; o próximo Stop captura mesmo sem crescer.
  assert.equal((await captureSession(root, input(transcript, 'SessionStart', { source: 'compact' }))).status, 'pending');
  assert.deepEqual(await notesIn(root), []);
  const a = await captureSession(root, input(transcript, 'Stop'), { consolidate: false });
  assert.equal(a.status, 'saved'); assert.equal(a.compactions, 1); assert.equal(a.files, 1);
  let text = await readFile(a.path, 'utf8');
  assert.match(text, /## Decisions and fixes\n### Compaction 1 \(2026-12-07 11:00\)\nChose exponential backoff/);
  assert.match(text, /idempotency key/); assert.match(text, /## State at last compaction[^\n]*\n\*\*Pending tasks:\*\*\n- Add jitter/);
  assert.match(text, /## Recent requests \(after last compaction\)\n- 2026-12-07 11:05: now add jitter/);
  assert.doesNotMatch(text, /secret user words|def retry\(\)|If you need specific details|Continue the conversation/);
  assert.match(text, /\*\*Next step:\*\*\nRun the tests\.\n/);
  assert.equal((await captureSession(root, input(transcript, 'Stop'))).status, 'unchanged');
  // Segunda compactação: o resumo novo perdeu o detalhe do primeiro, mas a nota guarda os dois.
  await appendFile(transcript, lines([compacted(summary('Jitter is full jitter, cap 30 seconds.', 'Write tests'), '2026-12-07T12:00:00Z'), user('x'.repeat(70000), '2026-12-07T12:01:00Z')]));
  const b = await captureSession(root, input(transcript, 'Stop'));
  assert.equal(b.status, 'saved'); assert.equal(b.path, a.path); assert.equal(b.compactions, 2);
  text = await readFile(b.path, 'utf8');
  assert.match(text, /### Compaction 1[^\n]*\nChose exponential backoff/); assert.match(text, /### Compaction 2[^\n]*\nJitter is full jitter/);
  assert.match(text, /- Write tests/); assert.doesNotMatch(text, /- Add jitter/);
  assert.equal((await notesIn(root)).length, 1);
});
test('captura: nunca sobrescreve uma nota que não é da sessão', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('first request here'), user('second request here'), user('third request here')]));
  const a = await captureSession(root, input(transcript, 'SessionEnd'), { consolidate: false });
  await writeFile(a.path, '# My own note\nhand written');
  await appendFile(transcript, lines([user('y'.repeat(70000))]));
  const b = await captureSession(root, input(transcript, 'Stop'));
  // Editada pelo usuário: não sobrescreve nem cria outra nota para a mesma sessão.
  assert.equal(b.status, 'kept_edited'); assert.equal(b.path, a.path);
  assert.equal((await notesIn(root)).length, 1);
  assert.equal(await readFile(a.path, 'utf8'), '# My own note\nhand written');
});
test('captura: consolidação com o Jev marca a nota antiga contraditória como substituída, sem editá-la', async t => {
  const { root, transcript } = await project(t);
  const before = await readFile(resolve(root, 'notes/Decisions/D-01 Retry three times.md'), 'utf8');
  await writeFile(transcript, lines([user('Make card payment retries safer please'), compacted(summary('Replaced the fixed 3 retries (D-01) with exponential backoff, 5 attempts.', 'none'), '2026-12-07T11:00:00Z')]));
  const sent = [];
  const request = async (_, o) => {
    const body = JSON.parse(o.body); sent.push(body);
    const answers = {};
    for (const [k, q] of Object.entries(body.questions)) answers[k] = q.type === 'noul' ? { noul: q.instructions.startsWith(JUDGE) ? (q.instructions.includes('D-01') ? 0.92 : 0.1) : 0.8 } : { choice: Object.keys(q.criteria)[0], confidence: 0.9 };
    return new Response(JSON.stringify({ answers, usage: { input_tokens: 7 } }), { headers: { 'content-type': 'application/json' } });
  };
  await writeFile(resolve(root, 'notes/Decisions/D-00 Never retry.md'), '---\ntitle: D-00 Never retry\nstatus: superseded\n---\n# D-00 Never retry\nCard payments never retry: retrying was considered unsafe.\n');
  await captureSession(root, input(transcript, 'SessionStart', { source: 'compact' }));
  const r = await captureSession(root, input(transcript, 'Stop'), { key: 'fictional-test-credential', request, privacy: 'completo', consolidate: true });
  assert.equal(r.consolidate, 'ok'); assert.deepEqual(r.supersedes, ['Decisions/D-01 Retry three times']);
  const judged = sent.find(b => Object.values(b.questions).some(q => q.instructions.startsWith(JUDGE)));
  assert.ok(judged); assert.match(judged.state.new_session_record, /exponential backoff/);
  // A nota já substituída (status superseded) nem entra como candidata.
  assert.ok(!Object.values(judged.questions).some(q => q.instructions.includes('D-00 Never retry')));
  assert.match(await readFile(r.path, 'utf8'), /\nsupersedes: \["Decisions\/D-01 Retry three times"\]\n/);
  assert.equal(await readFile(resolve(root, 'notes/Decisions/D-01 Retry three times.md'), 'utf8'), before);
  const brain = await openBrain(root), old = brain.notes.findIndex(n => n.title === 'D-01 Retry three times');
  assert.equal(brain.links[old].superseded.length, 1);
  assert.equal(brain.notes[brain.links[old].superseded[0]].type, 'session');
  // A nota já julgada não volta a ser perguntada.
  const n = sent.length;
  await captureSession(root, input(transcript, 'SessionEnd'), { key: 'fictional-test-credential', request, privacy: 'completo', consolidate: true });
  assert.ok(!sent.slice(n).some(b => Object.values(b.questions).some(q => q.instructions.includes('D-01 Retry three times') && q.instructions.startsWith(JUDGE))));
});
test('captura: sem chave do Jev a consolidação é pulada e a nota sai assim mesmo', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('Make card payment retries safer please'), compacted(summary('Replaced D-01.', 'none'), '2026-12-07T11:00:00Z')]));
  const r = await captureSession(root, input(transcript, 'SessionEnd'), { consolidate: true });
  // Sem "consolidate": true a consolidação nem roda (experimental, desligada por padrão).
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'), { key: 'fictional-test-credential', request: async () => { throw Error('no call expected'); } })).consolidate, undefined);
  assert.equal(r.status, 'saved'); assert.equal(r.consolidate, 'skipped'); assert.deepEqual(r.supersedes, []);
});
test('captura: o hook não escreve nada na saída e registra o resultado em capture.jsonl', async t => {
  const { root, transcript } = await project(t);
  await writeFile(transcript, lines([user('first request here'), user('second request here'), user('third request here')]));
  const clean = { ...process.env, JEV_API_KEY: '', JEV_GRAPHIFY_CAPTURE: '', JEV_GRAPHIFY_PROJECT: '', CLAUDE_PROJECT_DIR: root };
  const r = spawnSync(process.execPath, [hookFile], { input: JSON.stringify(input(transcript, 'SessionEnd')), env: clean, encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 0); assert.equal(r.stdout, '');
  const log = (await readFile(resolve(root, '.jev-graphify/capture.jsonl'), 'utf8')).trim().split('\n').map(l => JSON.parse(l));
  assert.equal(log.length, 1); assert.equal(log[0].status, 'saved'); assert.equal(log[0].event, 'SessionEnd'); assert.equal(log[0].path, undefined);
  assert.equal((await notesIn(root)).length, 1);
  const off = spawnSync(process.execPath, [hookFile], { input: JSON.stringify(input(transcript, 'SessionEnd')), env: { ...clean, JEV_GRAPHIFY_CAPTURE: '0' }, encoding: 'utf8', timeout: 30000 });
  assert.equal(off.stdout, ''); assert.equal((await readFile(resolve(root, '.jev-graphify/capture.jsonl'), 'utf8')).trim().split('\n').length, 1);
});
test('captura: readTranscript ignora subagentes e linhas quebradas', async t => {
  const { transcript } = await project(t);
  await writeFile(transcript, lines([user('main one'), { ...user('side one'), isSidechain: true }]) + '{broken\n');
  const r = await readTranscript(transcript);
  assert.deepEqual(r.prompts.map(p => p.text), ['main one']); assert.equal(r.lines, 3);
});
test('captura: a nota de sessão entra no recall mesmo com ficha genérica e vem antes da decisão antiga', async t => {
  const { root, transcript } = await project(t);
  // Cofre acima do limite de leitura completa: o recall passa pela etapa de fichas.
  await mkdir(resolve(root, 'notes/Archive'), { recursive: true });
  await writeFile(resolve(root, 'notes/Archive/Old minutes.md'), '---\ntitle: Old minutes\n---\n' + Array.from({ length: 70 }, (_, i) => '## Item ' + i + '\n' + 'Meeting minutes about office chairs and lunch. '.repeat(20)).join('\n'));
  await writeFile(transcript, lines([user('Explain src/retry.py in three lines'), compacted(summary('Decision: card payments retry at most 4 times with exponential backoff, cap 120 s. This replaces D-01.', 'none'), '2026-12-07T11:00:00Z')]));
  assert.equal((await captureSession(root, input(transcript, 'SessionEnd'))).status, 'saved');
  const request = async (_, o) => {
    const body = JSON.parse(o.body), answers = {};
    // Ficha da nota de sessão: genérica, nota baixa. Texto: tudo relevante.
    for (const [k, q] of Object.entries(body.questions)) answers[k] = { noul: q.instructions.startsWith('Would the document described here') && q.instructions.includes('session-capture') ? 0.1 : q.instructions.includes('Old minutes') || q.instructions.includes('office chairs') ? 0.05 : 0.9 };
    return new Response(JSON.stringify({ answers, usage: { input_tokens: 7 } }), { headers: { 'content-type': 'application/json' } });
  };
  const r = await recall(root, 'How many times do card payments retry?', { key: 'fictional-test-credential', request, privacy: 'completo', autoMemory: false, memoryDirs: [], budget: 4000 });
  assert.equal(r.status, 'ok');
  const sources = r.items.map(i => i.source);
  const session = sources.findIndex(s => /Inbox\/.* session /.test(s)), old = sources.findIndex(s => s.includes('D-01'));
  assert.ok(session >= 0, 'nota de sessão no resultado'); assert.ok(old > session, 'decisão antiga depois da sessão');
  // A captura ao vivo data a nota pelo momento da captura (não fixar o dia: o teste roda em qualquer data).
  assert.match(String(r.items[session].session), /^\d{4}-\d\d-\d\dT/);
  // Em "ficha" o texto não sai: a nota de sessão não é forçada.
  const f = await recall(root, 'How many times do card payments retry?', { key: 'fictional-test-credential', request, privacy: 'ficha', autoMemory: false, memoryDirs: [], budget: 4000 });
  assert.ok(!f.items.some(i => /Inbox\/.* session /.test(i.source)));
});
