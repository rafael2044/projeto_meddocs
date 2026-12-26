const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const axios = require('axios');

function token(role, version = 1) {
  const payload = { sub: '1', user_id: 1, role_id: role, sid: 'session-1', sv: version };
  return `e30.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;
}
function loadApi() {
  const source = fs.readFileSync(path.join(__dirname, '../services/api.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require, process });
  return module.exports;
}
function resposta(config, data) { return { config, data, status: 200, statusText: 'OK', headers: {} }; }

test('resposta pendente do cargo anterior é descartada', async () => {
  const api = loadApi();
  api.saveSession({ access_token: token(1) });
  let resolver;
  let iniciado;
  const inicio = new Promise((resolve) => { iniciado = resolve; });
  api.api.defaults.adapter = (config) => new Promise((resolve) => { resolver = () => resolve(resposta(config, { dados: 'cargo anterior' })); iniciado(); });
  const requisicao = api.api.get('/dados');
  const descartada = assert.rejects(requisicao, (error) => axios.isCancel(error));
  await inicio;
  await api.iniciarTrocaCargo();
  api.saveSession({ access_token: token(2, 2) });
  resolver();
  await descartada;
  assert.equal(api.getAccessToken(), token(2, 2));
});

test('requisição antiga não é repetida com permissões de outro cargo', async () => {
  const api = loadApi();
  api.saveSession({ access_token: token(1) });
  let chamadas = 0;
  api.api.defaults.adapter = async (config) => {
    chamadas++;
    throw new axios.AxiosError('Expired', 'ERR_BAD_REQUEST', config, null, { ...resposta(config, {}), status: 401 });
  };
  api.refreshApi.defaults.adapter = async (config) => resposta(config, { access_token: token(2, 2), permissions: [], user: { role_id: 2 } });
  await assert.rejects(api.api.post('/acao', {}), (error) => axios.isCancel(error));
  assert.equal(chamadas, 1);
  assert.equal(api.getAccessToken(), token(2, 2));
});

test('renovação normal mantém o cargo e repete a requisição expirada', async () => {
  const api = loadApi();
  api.saveSession({ access_token: token(1) });
  let chamadas = 0;
  api.api.defaults.adapter = async (config) => {
    chamadas++;
    if (chamadas === 1) throw new axios.AxiosError('Expired', 'ERR_BAD_REQUEST', config, null, { ...resposta(config, {}), status: 401 });
    return resposta(config, { ok: true });
  };
  api.refreshApi.defaults.adapter = async (config) => resposta(config, { access_token: token(1), permissions: [] });
  assert.equal((await api.api.get('/dados')).data.ok, true);
  assert.equal(chamadas, 2);
});
