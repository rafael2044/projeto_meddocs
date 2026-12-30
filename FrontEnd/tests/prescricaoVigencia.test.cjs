const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../utils/prescricaoVigencia.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const loaded = { exports: {} };
vm.runInNewContext(code, { module: loaded, exports: loaded.exports });
const { situacaoPrescricao, rotuloTipoPrescricao } = loaded.exports;
const agora = Date.parse('2026-12-20T10:00:00Z');

test('vencimento respeita instante exato do fim e os fusos da vigência', () => {
  const prescricao = { status: 'ATIVA', vigencia_inicio: '2026-12-19T10:00:00Z', vigencia_fim: '2026-12-20T07:00:00-03:00' };
  assert.equal(situacaoPrescricao(prescricao, agora - 1), 'ATIVA');
  assert.equal(situacaoPrescricao(prescricao, agora), 'EXPIRADA');
});

test('futuras só ficam vigentes a partir do início', () => {
  const p = { status: 'ATIVA', vigencia_inicio: '2026-12-20T10:00:00Z', vigencia_fim: '2026-12-21T10:00:00Z' };
  assert.equal(situacaoPrescricao(p, agora - 1), 'PROGRAMADA');
  assert.equal(situacaoPrescricao(p, agora), 'ATIVA');
});

test('preserva cancelamentos e substituições reais mesmo depois do fim', () => {
  for (const status of ['CANCELADA', 'SUBSTITUIDA', 'ENCERRADA', 'SUSPENSA']) {
    assert.equal(situacaoPrescricao({ status, vigencia_fim: '2020-01-01' }, agora), status);
  }
});

test('extra tem rótulo de complemento separado do estado e do período', () => {
  assert.equal(rotuloTipoPrescricao('EXTRA'), 'Extra (complementar)');
  assert.equal(rotuloTipoPrescricao('ATUAL'), 'Principal');
  assert.equal(rotuloTipoPrescricao('FUTURA'), 'Futura');
});
