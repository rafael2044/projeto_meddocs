const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../utils/terapiaInalatoria.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const loaded = { exports: {} };
vm.runInNewContext(code, { module: loaded, exports: loaded.exports });
const { formatarTerapiaInalatoria, normalizarHorariosInalacao } = loaded.exports;

test('impressão e resumo de O₂ usam L/min e preservam FiO₂ e meta de saturação', () => {
  const resultado = formatarTerapiaInalatoria({ modalidade: 'OXIGENOTERAPIA', fluxo_l_min: '2', fio2: '30', spo2_min: 90, spo2_max: 94, frequencia_tipo: 'CONTINUA' });
  assert.equal(resultado.dose, 'O₂ 2 L/min');
  assert.equal(resultado.freq, 'CONTÍNUA');
  assert.match(resultado.obs, /FiO₂: 30%/);
  assert.match(resultado.obs, /SpO₂: 90–94%/);
  assert.doesNotMatch(resultado.dose + resultado.obs, /mL|Diluente|Medicamentos/);
});

test('nebulização conserva doses, concentração, diluente e critérios na impressão', () => {
  const resultado = formatarTerapiaInalatoria({ modalidade: 'NEBULIZACAO', fonte: 'OXIGENIO', fluxo_l_min: '5', frequencia_tipo: 'AS', frequencia_valor: '08:00, 16:00', duracao_minutos: 10,
    condicao: 'SE_NECESSARIO', indicacao: 'Critério informado pelo prescritor', somente_hoje: true, orientacao_original: 'Orientação individual',
    drogas_selecionadas_inalacao: [{ produto_id: 1, nome: 'Medicamento teste', apresentacao: 'Solução', concentracao: 'Concentração teste', dosagem: '2', tipo_dosagem: 'mL', tipo_dosagem_id: 1 }],
    diluente: { produto_id: 2, nome: 'Diluente teste', dosagem: '3', tipo_dosagem: 'mL', tipo_dosagem_id: 1 } });
  for (const texto of ['Medicamento teste', 'Solução', 'Concentração teste', '2 mL', 'Diluente teste, 3 mL', 'Fonte: Oxigênio', '5 L/min', '10 min', 'Se necessário:', 'Critério informado pelo prescritor', 'Somente hoje', 'Orientação individual']) {
    assert.ok(resultado.obs.includes(texto), `Campo ausente: ${texto}`);
  }
  assert.equal(resultado.freq, 'ÀS 08:00, 16:00');
});

test('diluente mantém sua unidade cadastrada na impressão, sem trocar por mL', () => {
  const resultado = formatarTerapiaInalatoria({ modalidade: 'NEBULIZACAO', condicao: 'IMEDIATO',
    diluente: { produto_id: 2, nome: 'Diluente teste', dosagem: '3', tipo_dosagem: 'GOTAS', tipo_dosagem_id: 2 } });
  assert.match(resultado.obs, /Diluente teste, 3 GOTAS/);
  assert.match(resultado.obs, /Imediato/);
  assert.doesNotMatch(resultado.obs, /3 mL|Se necessário/);
});

test('horários no padrão dos demais formulários são normalizados sem duplicar doses', () => {
  assert.equal(normalizarHorariosInalacao('0,08,16:30'), '00:00, 08:00, 16:30');
  for (const valor of ['', '25', '8,08:00', '08:99', '10:00,', '-1']) {
    assert.equal(normalizarHorariosInalacao(valor), null, valor);
  }
});

test('critério em observações é preservado sem campo separado de indicação', () => {
  const resultado = formatarTerapiaInalatoria({ modalidade: 'NEBULIZACAO', condicao: 'ACM',
    orientacao_original: 'Critério definido pelo prescritor nas observações', frequencia_tipo: 'DE', frequencia_valor: '8' });
  assert.equal(resultado.freq, 'DE 8 EM 8 HORAS');
  assert.match(resultado.obs, /A critério médico/);
  assert.match(resultado.obs, /Critério definido pelo prescritor nas observações/);
  assert.doesNotMatch(resultado.obs, /undefined|DOSE ÚNICA/);
});
