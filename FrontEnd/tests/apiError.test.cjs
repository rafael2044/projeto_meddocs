const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { AxiosError } = require('axios');

const source = fs.readFileSync(path.join(__dirname, '../utils/apiError.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const loaded = { exports: {} };
vm.runInNewContext(code, { module: loaded, exports: loaded.exports, require });
const { getApiErrorMessage } = loaded.exports;
const resposta = data => new AxiosError('Falha de validação', 'ERR_BAD_REQUEST', undefined, undefined, { status: 400, data });

test('exibe o erro DRF de campo obrigatório em vez da mensagem genérica', () => {
  assert.equal(getApiErrorMessage(resposta({ tipo: ['Este campo é obrigatório.'] }), 'Falha'), 'tipo: Este campo é obrigatório.');
});

test('localiza erros em itens e dados de lote', () => {
  const mensagem = getApiErrorMessage(resposta({ itens: [{}, { lote_info: { data_validade: ['Data inválida.'] } }] }), 'Falha');
  assert.equal(mensagem, 'itens.2.lote_info.data_validade: Data inválida.');
});

test('preserva detail e erros por loc existentes', () => {
  assert.equal(getApiErrorMessage(resposta({ detail: 'Item já movimentado.' }), 'Falha'), 'Item já movimentado.');
  assert.equal(getApiErrorMessage(resposta({ detail: [{ loc: ['body', 'quantidade'], msg: 'Inválida' }] }), 'Falha'), 'quantidade: Inválida');
  assert.equal(getApiErrorMessage(new Error('Outro erro'), 'Falha'), 'Falha');
});
