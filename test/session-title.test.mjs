import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionNote, sessionTopic } from '../src/capture.mjs';

const note = first => sessionNote({ session: 'abcdef1234', t: { prompts: [{ at: '2026-11-03T10:00:00Z', text: first }], summaries: [], edits: [], report: '' }, files: [], created: '2026-11-03T10:00:00Z', now: '2026-11-03T11:00:00Z', status: 'ended' });
const brief = 'O autor mantém o app de pagamentos Lumen (Node 22). Regras: responder em portugues, nunca trocar de branch. Task: Investigar por que o cache.bin do worker tem o mesmo hash do pacote antigo.';

test('o título vem da tarefa de um brief, não do contexto que o abre', () => {
  const n = note(brief);
  assert.match(n.title, /^Session 2026-11-03: Investigar por que o cache\.bin/);
  assert.match(n.text, /\ndescription: "Investigar por que o cache\.bin do worker/);
  assert.match(n.text, /## Request\nO autor mantém o app/, 'o pedido completo continua no corpo');
});

test('o cabeçalho de sessão aberta por outra sessão sai do título', () => {
  const n = note('Task (from the session that started this one): Background (from the session that started this one): Medir o custo do grunt com a definicao nova.');
  assert.match(n.title, /^Session 2026-11-03: Medir o custo do grunt/);
});

test('marcadores em português e com negrito também valem', () => {
  assert.equal(sessionTopic('Contexto longo do app. **Tarefa:** refazer o cálculo de juros.'), 'refazer o cálculo de juros.');
  assert.equal(sessionTopic('Contexto.\nObjetivo - ligar o cache no worker.'), 'ligar o cache no worker.');
  assert.equal(sessionTopic('Contexto. Task: Objetivo: montar um serviço independente. Depois: Task: outra coisa.'), 'montar um serviço independente. Depois: Task: outra coisa.');
});

test('marcador no meio de uma frase comum não corta o título; texto patológico não trava', () => {
  assert.equal(sessionTopic('We discussed it. Goal - reduce cost. Then more'), 'We discussed it. Goal - reduce cost. Then more');
  for (const s of ['\n'.repeat(200000) + 'z', 'x.' + ' '.repeat(200000) + 'y', 'x\n' + ' \n'.repeat(100000) + 'y', 'Task:' + ' '.repeat(200000)]) {
    const t0 = Date.now(); sessionTopic(s); assert.ok(Date.now() - t0 < 500, 'sessionTopic levou ' + (Date.now() - t0) + ' ms');
  }
});

test('pedido comum, sem marcador, fica como antes', () => {
  const n = note('leia o handoff e continue a tarefa do relatório mensal');
  assert.match(n.title, /^Session 2026-11-03: leia o handoff e continue a tarefa do relatório mensal$/);
  assert.equal(sessionTopic('o task manager trava: por quê?'), 'o task manager trava: por quê?', 'a palavra task no meio da frase não é marcador');
});
