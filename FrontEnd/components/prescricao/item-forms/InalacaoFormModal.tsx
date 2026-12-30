'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Box, Button, Flex, Grid, IconButton, Input, Portal, RadioGroup,
  Select, SimpleGrid, Stack, Text, Textarea, createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { BaseItemFormModal } from './BaseItemFormModal';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { medicamentoService } from '@/services/medicamentoService';
import type { Medicamento } from '@/types/estoque/medicamento';
import type { ModalidadeInalacao } from '@/types/internacao/inalador';
import type { ComponenteInalacao, TerapiaInalatoria } from '@/types/internacao/terapiaInalatoria';
import { frequenciaInalacao, normalizarHorariosInalacao } from '@/utils/terapiaInalatoria';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  modalidadeInalacao?: ModalidadeInalacao;
  initialData?: { detalhes_json?: TerapiaInalatoria };
}
interface LinhaComponente {
  chave: number;
  tipo: 'MEDICAMENTO' | 'DILUENTE';
  produto_id: number;
  dosagem: string;
  tipo_dosagem_id: number;
}

const estilo = {
  bg: 'bg.surface', borderColor: 'border.subtle', rounded: 'sm', h: '38px',
  color: 'fg.primary', fontVariantNumeric: 'tabular-nums',
  _focus: { borderColor: 'border.strong' },
} as const;
const destaque = { base: 'brand.600', _dark: 'brand.400' } as const;
const positivo = (valor: string) => Number.isFinite(Number(valor)) && Number(valor) > 0;
const viaInalatoria = (nome: string) => /^(INAL|INHAL)|RESPIRATOR/.test(nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase());
const condicoes: { value: TerapiaInalatoria['condicao']; label: string }[] = [
  { value: 'IMEDIATO', label: 'Imediato' }, { value: 'ATENCAO', label: 'Atenção' },
  { value: 'SE_NECESSARIO', label: 'Se Necessário' }, { value: 'ACM', label: 'ACM' },
  { value: 'CONTINUA', label: 'Contínua' },
];
const frequencias: { value: TerapiaInalatoria['frequencia_tipo']; label: string; exemplo: string; sufixo: string }[] = [
  { value: 'DE', label: 'De', exemplo: 'Ex.: 8', sufixo: 'em horas' },
  { value: 'VEZES', label: '', exemplo: 'Ex.: 3', sufixo: 'Vez(es) ao dia' },
  { value: 'AS', label: 'Às', exemplo: '00, 08, 16', sufixo: 'horas' },
  { value: 'CONTINUA', label: 'Contínua', exemplo: '', sufixo: '' },
];

function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={1.5}>
      <Text as="span" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">{label}</Text>
      {children}
    </Stack>
  );
}
function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box p={4} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm">
      <Stack gap={3.5}>
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.14em" color={destaque} textTransform="uppercase" pb={2} borderBottomWidth="1px" borderColor="border.subtle">{titulo}</Text>
        {children}
      </Stack>
    </Box>
  );
}
function Escolha({ value, onChange, items, label, placeholder, disabled = false }: {
  value: string; onChange: (valor: string) => void; items: { value: string; label: string }[];
  label: string; placeholder: string; disabled?: boolean;
}) {
  const collection = createListCollection({ items });
  return (
    <Select.Root collection={collection} value={value ? [value] : []} onValueChange={d => onChange(d.value[0] || '')}
      disabled={disabled} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }} gap={1.5}>
      <Select.Label fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">{label}</Select.Label>
      <Select.HiddenSelect />
      <Select.Control>
        <Select.Trigger aria-label={label} {...estilo} cursor="pointer"><Select.ValueText placeholder={placeholder} truncate /></Select.Trigger>
        <Select.IndicatorGroup><Select.Indicator /></Select.IndicatorGroup>
      </Select.Control>
      <Portal>
        <Select.Positioner zIndex={2000}>
          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1}
            minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto">
            {items.map(item => (
              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer"
                _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                <Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator color={destaque} />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
    </Select.Root>
  );
}
function inicial(modalidade: ModalidadeInalacao): TerapiaInalatoria {
  return {
    modalidade, frequencia_tipo: modalidade === 'OXIGENOTERAPIA' ? 'CONTINUA' : 'DE', frequencia_valor: '',
    condicao: modalidade === 'OXIGENOTERAPIA' ? 'CONTINUA' : 'ROTINA', indicacao: '', orientacao_original: '',
    somente_hoje: false, drogas_selecionadas_inalacao: [], diluente: null,
  };
}

export function InalacaoFormModal({ isOpen, onClose, onConfirm, itemNome, itemTipo, modalidadeInalacao, initialData }: Props) {
  const modalidade = modalidadeInalacao || initialData?.detalhes_json?.modalidade;
  const [dados, setDados] = useState<TerapiaInalatoria>(() => inicial(modalidade || 'OXIGENOTERAPIA'));
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [linhas, setLinhas] = useState<LinhaComponente[]>([]);
  const sequencia = useRef(0);
  const [loading, setLoading] = useState(false);
  const [erroCatalogo, setErroCatalogo] = useState('');
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const oxigenio = dados.modalidade === 'OXIGENOTERAPIA';
  const alterar = <K extends keyof TerapiaInalatoria>(chave: K, valor: TerapiaInalatoria[K]) => setDados(d => ({ ...d, [chave]: valor }));
  const atualizarLinha = (chave: number, valores: Partial<LinhaComponente>) => setLinhas(atuais => atuais.map(l => l.chave === chave ? { ...l, ...valores } : l));

  useEffect(() => {
    if (!isOpen || !modalidade) return;
    const salvo = initialData?.detalhes_json;
    const restaurado = salvo ? { ...inicial(modalidade), ...salvo, modalidade } : inicial(modalidade);
    if (restaurado.frequencia_tipo === 'CONTINUA') restaurado.condicao = 'CONTINUA';
    if (restaurado.indicacao && !restaurado.orientacao_original.includes(restaurado.indicacao)) {
      restaurado.orientacao_original = [restaurado.orientacao_original, `Indicação: ${restaurado.indicacao}`].filter(Boolean).join('\n');
    }
    restaurado.indicacao = '';
    setDados(restaurado);
    const componentes: LinhaComponente[] = restaurado.drogas_selecionadas_inalacao.map(c => ({
      chave: ++sequencia.current, tipo: 'MEDICAMENTO', produto_id: c.produto_id, dosagem: c.dosagem, tipo_dosagem_id: c.tipo_dosagem_id,
    }));
    if (restaurado.diluente) componentes.push({ chave: ++sequencia.current, tipo: 'DILUENTE', produto_id: restaurado.diluente.produto_id, dosagem: restaurado.diluente.dosagem, tipo_dosagem_id: restaurado.diluente.tipo_dosagem_id });
    setLinhas(componentes);
    setErro(''); setErroCatalogo('');
  }, [isOpen, modalidade, initialData]);

  useEffect(() => {
    if (!isOpen || modalidade !== 'NEBULIZACAO') return;
    let ignorar = false;
    setLoading(true); setErroCatalogo(''); setMedicamentos([]);
    async function carregar() {
      try {
        const registros: Medicamento[] = [];
        let paginas = 1;
        for (let pagina = 1; pagina <= paginas && !ignorar; pagina++) {
          const resposta = await medicamentoService.listar((pagina - 1) * 100, 100, undefined, undefined, undefined, true);
          registros.push(...resposta.dados); paginas = resposta.total_paginas;
        }
        if (!ignorar) setMedicamentos(registros);
      } catch { if (!ignorar) setErroCatalogo('Não foi possível carregar medicamentos e diluentes. Tente novamente.'); }
      finally { if (!ignorar) setLoading(false); }
    }
    void carregar();
    return () => { ignorar = true; };
  }, [isOpen, modalidade, tentativa]);

  const unidades = (med?: Medicamento) => (med?.dosagens || []).filter(u => u.tipo_dosagem?.ativo && Number(u.fator_conversao) > 0);
  const medicamentosInalatorios = medicamentos.filter(m => (m.vias_administracao || []).some(v => v.via_administracao?.ativo && viaInalatoria(v.via_administracao.nome)));
  const diluentes = medicamentos.filter(m => m.is_diluente && unidades(m).length > 0);

  function adicionarLinha(tipo: LinhaComponente['tipo']) {
    const chave = ++sequencia.current;
    setLinhas(atuais => [...atuais, { chave, tipo, produto_id: 0, dosagem: '', tipo_dosagem_id: 0 }]);
    setErro('');
  }
  function trocarFrequencia(tipo: TerapiaInalatoria['frequencia_tipo']) {
    setDados(d => ({ ...d, frequencia_tipo: tipo, frequencia_valor: '', condicao: tipo === 'CONTINUA' ? 'CONTINUA' : d.condicao === 'CONTINUA' ? 'ROTINA' : d.condicao }));
  }
  function trocarCondicao(condicao: TerapiaInalatoria['condicao']) {
    setDados(d => ({ ...d, condicao,
      frequencia_tipo: condicao === 'CONTINUA' ? 'CONTINUA' : d.frequencia_tipo === 'CONTINUA' ? 'DE' : d.frequencia_tipo,
      frequencia_valor: condicao === 'CONTINUA' || d.frequencia_tipo === 'CONTINUA' ? '' : d.frequencia_valor,
    }));
  }

  function confirmar(e: React.FormEvent) {
    e.preventDefault(); setErro('');
    const falhar = (mensagem: string) => setErro(mensagem);
    if (!modalidade) return falhar('Selecione a modalidade e o dispositivo no catálogo.');
    if (!frequencias.some(f => f.value === dados.frequencia_tipo)) return falhar('Selecione uma das frequências disponíveis para continuar.');
    if (!oxigenio && (loading || erroCatalogo)) return falhar('Carregue o catálogo antes de confirmar.');
    const precisaFluxo = oxigenio || (dados.fonte && dados.fonte !== 'ELETRICO');
    if (precisaFluxo && !positivo(dados.fluxo_l_min || '')) return falhar('Informe o fluxo prescrito em L/min, maior que zero.');
    if (dados.fio2 && (!positivo(dados.fio2) || Number(dados.fio2) < 21 || Number(dados.fio2) > 100)) return falhar('FiO₂ deve estar entre 21 e 100%.');
    if ((dados.spo2_min !== undefined || dados.spo2_max !== undefined) && (!Number.isInteger(dados.spo2_min) || !Number.isInteger(dados.spo2_max) || dados.spo2_min! < 1 || dados.spo2_max! > 100 || dados.spo2_min! > dados.spo2_max!)) return falhar('Informe os dois limites da meta de SpO₂, entre 1 e 100%, em ordem crescente.');
    if (dados.duracao_minutos !== undefined && (!Number.isInteger(dados.duracao_minutos) || dados.duracao_minutos <= 0)) return falhar('Informe uma duração inteira maior que zero.');
    if (oxigenio && dados.frequencia_tipo !== 'CONTINUA' && !dados.duracao_minutos) return falhar('Informe a duração de cada administração intermitente.');
    if (['DE', 'VEZES'].includes(dados.frequencia_tipo) && (!/^[1-9]\d*$/.test(dados.frequencia_valor) || (dados.frequencia_tipo === 'VEZES' && Number(dados.frequencia_valor) > 24))) return falhar('Informe uma frequência inteira positiva (vezes ao dia: até 24).');
    const horarios = dados.frequencia_tipo === 'AS' ? normalizarHorariosInalacao(dados.frequencia_valor) : dados.frequencia_valor;
    if (horarios === null) return falhar('Informe horas de 0 a 23 ou horários HH:MM distintos, separados por vírgula.');
    if (['SE_NECESSARIO', 'ACM'].includes(dados.condicao) && !dados.orientacao_original.trim()) return falhar('Descreva a indicação ou o critério de administração no campo de observações.');
    const drogas: ComponenteInalacao[] = [];
    let diluente: ComponenteInalacao | null = null;
    if (!oxigenio) {
      if (!dados.fonte) return falhar('Informe a fonte da nebulização.');
      const ids = linhas.map(l => l.produto_id);
      if (new Set(ids).size !== ids.length) return falhar('Não repita o mesmo produto entre medicamentos e diluente.');
      for (const linha of linhas) {
        const catalogo = linha.tipo === 'DILUENTE' ? diluentes : medicamentosInalatorios;
        const med = catalogo.find(m => m.produto_id === linha.produto_id);
        const unidade = unidades(med).find(u => u.tipo_dosagem_id === linha.tipo_dosagem_id);
        if (!med || !unidade || !positivo(linha.dosagem)) return falhar('Preencha o produto, uma dose positiva e a unidade cadastrada em todos os componentes.');
        const componente: ComponenteInalacao = { produto_id: med.produto_id, nome: med.produto.nome, dosagem: linha.dosagem,
          tipo_dosagem_id: unidade.tipo_dosagem_id, tipo_dosagem: unidade.tipo_dosagem!.nome,
          apresentacao: med.apresentacao || '', concentracao: med.concentracao || '' };
        if (linha.tipo === 'DILUENTE') {
          if (diluente) return falhar('Utilize apenas um diluente por preparação.');
          diluente = componente;
        } else drogas.push(componente);
      }
      if (!drogas.length) return falhar('Adicione pelo menos um medicamento à nebulização.');
    }
    const detalhes = { ...dados, frequencia_valor: horarios, drogas_selecionadas_inalacao: drogas, diluente };
    onConfirm({ item_nome: itemNome, item_tipo: itemTipo, detalhes_json: { ...detalhes, frequencia_original: frequenciaInalacao(detalhes) } });
  }

  return (
    <BaseItemFormModal isOpen={isOpen} onClose={onClose} onConfirm={confirmar}
      title={oxigenio ? 'Oxigenoterapia — O₂' : 'Nebulização com medicamentos'}
      icon={<Icon icon="lucide:wind" width={18} height={18} />} itemNome={itemNome} itemTipo="Terapia respiratória">
      <Stack gap={4}>
        {erro && <Box role="alert" p={3} bg="bg.subtle" borderWidth="1px" borderLeftWidth="3px" borderColor="rose.500" rounded="sm" color="fg.primary">{erro}</Box>}
        <Secao titulo={`01 / ${oxigenio ? 'Oferta de oxigênio' : 'Equipamento e preparo'}`}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
            {!oxigenio && <Escolha label="Fonte / equipamento *" placeholder="Selecione a fonte da nebulização" value={dados.fonte || ''}
              onChange={v => setDados(d => ({ ...d, fonte: v as TerapiaInalatoria['fonte'], fluxo_l_min: undefined }))}
              items={[{ value: 'AR_COMPRIMIDO', label: 'Ar comprimido' }, { value: 'OXIGENIO', label: 'Oxigênio' }, { value: 'ELETRICO', label: 'Nebulizador elétrico' }]} />}
            {(oxigenio || (dados.fonte && dados.fonte !== 'ELETRICO')) && <Campo label="Fluxo prescrito (L/min) *"><Input aria-label="Fluxo em litros por minuto" type="number" min="0.001" max="99999" step="any" placeholder="Ex.: 2" value={dados.fluxo_l_min || ''} onChange={e => alterar('fluxo_l_min', e.target.value || undefined)} {...estilo} /></Campo>}
            {oxigenio && <>
              <Campo label="FiO₂ (%) — quando aplicável"><Input aria-label="FiO2" type="number" min="21" max="100" step="any" placeholder="Ex.: 30" value={dados.fio2 || ''} onChange={e => alterar('fio2', e.target.value || undefined)} {...estilo} /></Campo>
              <Campo label="Meta de SpO₂ mínima (%)"><Input aria-label="Meta de saturação mínima" type="number" min="1" max="100" placeholder="Ex.: 90" value={dados.spo2_min ?? ''} onChange={e => alterar('spo2_min', e.target.value === '' ? undefined : Number(e.target.value))} {...estilo} /></Campo>
              <Campo label="Meta de SpO₂ máxima (%)"><Input aria-label="Meta de saturação máxima" type="number" min="1" max="100" placeholder="Ex.: 94" value={dados.spo2_max ?? ''} onChange={e => alterar('spo2_max', e.target.value === '' ? undefined : Number(e.target.value))} {...estilo} /></Campo>
            </>}
          </SimpleGrid>
          <Text fontSize="xs" color="fg.muted">Exemplos servem apenas para orientar o preenchimento. Valores definidos pelo prescritor conforme dispositivo e avaliação clínica, sem preenchimento automático.</Text>
        </Secao>

        {!oxigenio && <Secao titulo="02 / Medicamento e Diluente">
          <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.secondary" textTransform="uppercase">Componentes da preparação</Text>
            <Flex gap={2} wrap="wrap">
              <Button type="button" size="xs" h="32px" rounded="sm" colorPalette="brand" disabled={loading || !!erroCatalogo} onClick={() => adicionarLinha('MEDICAMENTO')}><Icon icon="lucide:plus" width={14} height={14} />Adicionar medicamento</Button>
              <Button type="button" size="xs" h="32px" rounded="sm" variant="outline" disabled={loading || !!erroCatalogo || linhas.some(l => l.tipo === 'DILUENTE')} onClick={() => adicionarLinha('DILUENTE')}><Icon icon="lucide:plus" width={14} height={14} />Adicionar diluente</Button>
            </Flex>
          </Flex>
          <Text fontSize="xs" color="fg.muted">Informe a dosagem por administração e a unidade cadastrada de cada componente. Medicamentos devem possuir via inalatória ativa. A combinação é definida pelo prescritor.</Text>
          {loading ? <Text role="status">Carregando catálogo...</Text> : erroCatalogo ? <Box role="alert"><Text>{erroCatalogo}</Text><Button type="button" size="sm" variant="outline" rounded="sm" onClick={() => setTentativa(t => t + 1)}>Tentar novamente</Button></Box> : <>
            {!linhas.length && <Box p={3} borderWidth="1px" borderStyle="dashed" borderColor="border.subtle" rounded="sm"><Text fontSize="sm" color="fg.muted">Adicione um medicamento e, se necessário, um diluente para montar a preparação.</Text></Box>}
            {linhas.map(linha => {
              const catalogo = linha.tipo === 'DILUENTE' ? diluentes : medicamentosInalatorios;
              const med = catalogo.find(m => m.produto_id === linha.produto_id);
              const opcoesUnidade = unidades(med);
              return (
                <Grid key={linha.chave} templateColumns={{ base: '1fr', sm: '2fr 1fr 1.5fr auto' }} alignItems="end" gap={2.5}
                  rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" p={3}>
                  <Campo label={linha.tipo === 'DILUENTE' ? 'Diluente *' : 'Medicamento *'}>
                    <BuscadorAutocomplete items={catalogo.map(m => ({ ...m, id: m.produto_id }))}
                      selectedId={linha.produto_id || null}
                      onClearSelection={() => atualizarLinha(linha.chave, { produto_id: 0, dosagem: '', tipo_dosagem_id: 0 })}
                      placeholder={linha.tipo === 'DILUENTE' ? 'Buscar diluente cadastrado' : 'Buscar medicamento, apresentação ou concentração'}
                      renderItem={(m: Medicamento) => [m.produto.nome, m.apresentacao, m.concentracao].filter(Boolean).join(' — ')}
                      onSelect={id => { atualizarLinha(linha.chave, { produto_id: Number(id), dosagem: '', tipo_dosagem_id: 0 }); setErro(''); }} />
                  </Campo>
                  <Campo label="Dosagem *"><Input aria-label={`Dosagem do ${linha.tipo === 'DILUENTE' ? 'diluente' : 'medicamento'}`} type="number" min="0.000001" step="any" placeholder="Ex.: 2" disabled={!med} value={linha.dosagem} onChange={e => atualizarLinha(linha.chave, { dosagem: e.target.value })} {...estilo} /></Campo>
                  <Escolha label="Unidade de dosagem *" value={linha.tipo_dosagem_id ? String(linha.tipo_dosagem_id) : ''}
                    placeholder={med && !opcoesUnidade.length ? 'Sem unidades cadastradas' : 'Selecione a unidade'} disabled={!med || !opcoesUnidade.length}
                    onChange={valor => atualizarLinha(linha.chave, { tipo_dosagem_id: Number(valor) })}
                    items={opcoesUnidade.map(u => ({ value: String(u.tipo_dosagem_id), label: u.tipo_dosagem!.nome }))} />
                  <IconButton type="button" aria-label={`Remover ${linha.tipo === 'DILUENTE' ? 'diluente' : 'medicamento'}`} variant="ghost" size="sm" h="38px" w="38px" rounded="sm" color="fg.muted"
                    _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: { base: 'rose.50', _dark: 'rose.950/50' } }}
                    onClick={() => setLinhas(atuais => atuais.filter(l => l.chave !== linha.chave))}><Icon icon="lucide:trash-2" width={16} height={16} /></IconButton>
                </Grid>
              );
            })}
          </>}
        </Secao>}

        <Secao titulo={`${oxigenio ? '02' : '03'} / Frequência de administração`}>
          <Flex gap={1.5} wrap="wrap">
            {['6', '8', '12', '24'].map(intervalo => <Button key={intervalo} type="button" size="xs" rounded="sm"
              variant={dados.frequencia_tipo === 'DE' && dados.frequencia_valor === intervalo ? 'solid' : 'outline'} colorPalette="brand"
              onClick={() => setDados(d => ({ ...d, frequencia_tipo: 'DE', frequencia_valor: intervalo, condicao: d.condicao === 'CONTINUA' ? 'ROTINA' : d.condicao }))}>{intervalo}/{intervalo}h</Button>)}
          </Flex>
          <RadioGroup.Root value={dados.frequencia_tipo} onValueChange={d => trocarFrequencia(d.value as TerapiaInalatoria['frequencia_tipo'])} colorPalette="brand" size="sm" aria-label="Frequência de administração">
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={2.5}>
              {frequencias.map(f => <Flex key={f.value} align="center" wrap="wrap" gap={2.5} p={3} rounded="sm" borderWidth="1px" borderLeftWidth="3px"
                borderColor="border.subtle" borderLeftColor={dados.frequencia_tipo === f.value ? destaque : 'border.subtle'} bg="bg.surface">
                <RadioGroup.Item value={f.value} cursor="pointer"><RadioGroup.ItemHiddenInput aria-label={f.label || 'Vez(es) ao dia'} /><RadioGroup.ItemIndicator />{f.label && <RadioGroup.ItemText fontSize="xs" fontWeight="600">{f.label}</RadioGroup.ItemText>}</RadioGroup.Item>
                {f.value !== 'CONTINUA' && <Input aria-label={`Valor da frequência ${f.value}`} type="text" size="xs" h="30px" w={f.value === 'AS' ? '32' : '16'}
                  disabled={dados.frequencia_tipo !== f.value} value={dados.frequencia_tipo === f.value ? dados.frequencia_valor : ''} placeholder={f.exemplo}
                  onChange={e => alterar('frequencia_valor', e.target.value)} bg="bg.surface" borderColor="border.subtle" rounded="sm" fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" />}
                {f.sufixo && <Text fontSize="xs" color="fg.secondary">{f.value === 'DE' ? `em ${dados.frequencia_tipo === 'DE' && dados.frequencia_valor ? dados.frequencia_valor : '…'} horas` : f.sufixo}</Text>}
              </Flex>)}
            </SimpleGrid>
          </RadioGroup.Root>
          {dados.frequencia_tipo === 'CONTINUA' && <Text role="status" fontSize="xs" color="fg.secondary">Administração contínua selecionada; não utiliza intervalo entre doses.</Text>}
          <Campo label={`Duração por administração (min)${oxigenio && dados.frequencia_tipo !== 'CONTINUA' ? ' *' : ''}`}>
            <Input aria-label="Duração por administração" type="number" min="1" placeholder="Ex.: 10" value={dados.duracao_minutos ?? ''} onChange={e => alterar('duracao_minutos', e.target.value === '' ? undefined : Number(e.target.value))} {...estilo} />
          </Campo>
        </Secao>

        <Secao titulo={`${oxigenio ? '03' : '04'} / Prioridade e Condição`}>
          <RadioGroup.Root value={dados.condicao} onValueChange={d => trocarCondicao(d.value as TerapiaInalatoria['condicao'])} colorPalette="brand" size="sm" aria-label="Condição de administração">
            <Flex gap={2} wrap="wrap">
              {condicoes.map(c => {
                const ativo = dados.condicao === c.value;
                return (
                  <RadioGroup.Item key={c.value} value={c.value} cursor="pointer" px={3} h="32px" rounded="sm" borderWidth="1px"
                    bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                    color={ativo ? 'white' : 'fg.secondary'}
                    borderColor={ativo ? 'transparent' : 'border.subtle'}
                    _hover={ativo ? { bg: { base: 'brand.700', _dark: 'brand.400' } } : { borderColor: 'border.strong', color: 'fg.primary' }}
                    _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}>
                    <RadioGroup.ItemHiddenInput />
                    <RadioGroup.ItemText fontFamily="mono" fontSize="11px" fontWeight="700">{c.label}</RadioGroup.ItemText>
                  </RadioGroup.Item>
                );
              })}
            </Flex>
          </RadioGroup.Root>
          <Flex gap={2} wrap="wrap">
            {dados.condicao !== 'ROTINA' && <Button type="button" size="xs" variant="ghost" rounded="sm" onClick={() => trocarCondicao('ROTINA')}>Limpar condição</Button>}
            <Button type="button" size="sm" rounded="sm" variant={dados.somente_hoje ? 'solid' : 'outline'} colorPalette="brand" aria-pressed={dados.somente_hoje} onClick={() => alterar('somente_hoje', !dados.somente_hoje)}><Icon icon="lucide:calendar-clock" width={14} height={14} />Somente hoje</Button>
          </Flex>
          <Campo label={`Observações / Orientações de Enfermagem${['SE_NECESSARIO', 'ACM'].includes(dados.condicao) ? ' *' : ''}`}><Textarea aria-label="Orientações de enfermagem" placeholder={['SE_NECESSARIO', 'ACM'].includes(dados.condicao) ? 'Ex.: descrever a indicação ou critério para administração, preparo e cuidados de enfermagem' : 'Ex.: descrever preparo, dispositivo, cuidados e orientações específicas'} value={dados.orientacao_original} maxLength={4000} onChange={e => alterar('orientacao_original', e.target.value)} bg="bg.surface" borderColor="border.subtle" rounded="sm" rows={3} /></Campo>
        </Secao>
      </Stack>
    </BaseItemFormModal>
  );
}
