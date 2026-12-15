'use client';

import { ReactNode, useEffect, useState } from 'react';
import { Box, Button, Heading, SimpleGrid, Text, VStack, chakra } from '@chakra-ui/react';
import { atendimentoService } from '@/services/atendimentoService';
import { Atendimento } from '@/types/assistencial/atendimento';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  CLASSIFICACAO_RISCO_MAP,
  PRIORIDADES_LEGAIS,
  TIPOS_TRIAGEM,
} from '@/components/atendimento/historico-saude/HistoricoSaudeConstantes';

function CampoClinico({ titulo, children }: { titulo: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <Box as="section">
      <Heading
        as="h4"
        mb={1}
        fontFamily="mono"
        fontSize="10px"
        fontWeight="700"
        letterSpacing="0.08em"
        textTransform="uppercase"
        color="fg.muted"
      >
        {titulo}
      </Heading>
      <Box
        whiteSpace="pre-wrap"
        wordBreak="break-word"
        fontSize="12px"
        lineHeight="relaxed"
        color="fg.primary"
      >
        {children}
      </Box>
    </Box>
  );
}

const desfechos = {
  ALTA_MELHORADA: 'Alta melhorada',
  REAVALIACAO: 'Reavaliação',
  INTERNACAO: 'Internação',
};

export function HistoricoClinicoDetalhe({ atendimentoId }: { atendimentoId: number }) {
  const [atendimento, setAtendimento] = useState<Atendimento>();
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ignorar = false;
    setAtendimento(undefined);
    setErro('');
    atendimentoService
      .get_by_id(atendimentoId)
      .then((dados) => {
        if (!ignorar) setAtendimento(dados);
      })
      .catch((error) => {
        if (!ignorar) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os detalhes da ficha.'));
        }
      });
    return () => {
      ignorar = true;
    };
  }, [atendimentoId, tentativa]);

  if (erro) {
    return (
      <VStack
        role="alert"
        align="start"
        gap={2}
        p={3}
        rounded="sm"
        fontSize="12px"
        bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
        borderWidth="1px"
        borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
        borderLeftWidth="3px"
        borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
        color={{ base: 'rose.700', _dark: 'rose.300' }}
      >
        <Text fontWeight="600">{erro}</Text>
        <Button
          type="button"
          variant="plain"
          size="xs"
          p={0}
          h="auto"
          fontWeight="600"
          textDecoration="underline"
          color="inherit"
          cursor="pointer"
          onClick={() => setTentativa((atual) => atual + 1)}
        >
          Tentar novamente
        </Button>
      </VStack>
    );
  }

  if (!atendimento) {
    return (
      <Text
        role="status"
        fontFamily="mono"
        fontSize="11px"
        fontWeight="600"
        letterSpacing="0.08em"
        textTransform="uppercase"
        color="fg.muted"
      >
        Carregando detalhes da ficha...
      </Text>
    );
  }

  const sinais = [
    { titulo: 'Pressão arterial', valor: atendimento.pressao_arterial, unidade: 'mmHg' },
    { titulo: 'PAM', valor: atendimento.pam, unidade: 'mmHg' },
    { titulo: 'Temperatura', valor: atendimento.temperatura, unidade: '°C' },
    { titulo: 'Saturação de oxigênio', valor: atendimento.saturacao_oxigenio, unidade: '%' },
    { titulo: 'Frequência cardíaca', valor: atendimento.frequencia_card, unidade: 'bpm' },
    { titulo: 'Frequência respiratória', valor: atendimento.frequencia_respiratoria, unidade: 'irpm' },
    { titulo: 'Peso', valor: atendimento.peso, unidade: 'kg' },
    { titulo: 'Altura', valor: atendimento.altura, unidade: 'cm' },
    { titulo: 'Glicemia', valor: atendimento.glicemia, unidade: 'mg/dL' },
    { titulo: 'Escala de dor', valor: atendimento.escala_de_dor },
    { titulo: 'Glasgow', valor: atendimento.glasgow_total != null ? `${atendimento.glasgow_total}/15` : null },
  ].filter(({ valor }) => valor != null && valor !== '');
  const riscoInfo = atendimento.classificacao_risco
    ? CLASSIFICACAO_RISCO_MAP[atendimento.classificacao_risco]
    : null;
  const prioridadeInfo =
    atendimento.prioridade_legal && atendimento.prioridade_legal !== 'NENHUMA'
      ? PRIORIDADES_LEGAIS.find((p) => p.valor === atendimento.prioridade_legal)
      : null;
  const tipoTriagemInfo = atendimento.tipo_triagem
    ? TIPOS_TRIAGEM.find((t) => t.valor === atendimento.tipo_triagem)
    : null;
  const obs = atendimento.dados_obstetricos;
  const laudo = atendimento.laudo_aih;

  return (
    <VStack
      align="stretch"
      gap={3.5}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      {sinais.length > 0 && (
        <Box as="section">
          <Heading
            as="h4"
            mb={2}
            fontFamily="mono"
            fontSize="10px"
            fontWeight="700"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color="fg.muted"
          >
            Sinais vitais e dor
          </Heading>
          <SimpleGrid as="dl" columns={{ base: 2, sm: 3 }} gap={2}>
            {sinais.map(({ titulo, valor, unidade }) => (
              <Box
                key={titulo}
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                p={2.5}
                textAlign="left"
              >
                <chakra.dt
                  fontFamily="mono"
                  fontSize="9px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  {titulo}
                </chakra.dt>
                <chakra.dd
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontSize="12px"
                  fontWeight="700"
                  color="fg.primary"
                  mt={0.5}
                >
                  {valor}
                  {unidade && ` ${unidade}`}
                </chakra.dd>
              </Box>
            ))}
          </SimpleGrid>
        </Box>
      )}
      <CampoClinico titulo="Especialidade">{atendimento.especialidade?.nome}</CampoClinico>
      <CampoClinico titulo="Modelo de triagem">{tipoTriagemInfo?.label}</CampoClinico>
      <CampoClinico titulo="Classificação de risco">
        {riscoInfo ? `${riscoInfo.label} (${riscoInfo.tempo})` : null}
      </CampoClinico>
      <CampoClinico titulo="Fluxograma de triagem">{atendimento.fluxograma_triagem}</CampoClinico>
      <CampoClinico titulo="Prioridade legal">
        {prioridadeInfo ? `${prioridadeInfo.label}${prioridadeInfo.lei ? ` (${prioridadeInfo.lei})` : ''}` : null}
      </CampoClinico>
      {obs && (
        <CampoClinico titulo="Avaliação obstétrica">
          {[
            obs.idade_gestacional_semanas != null
              ? `IG: ${obs.idade_gestacional_semanas}s${obs.idade_gestacional_dias ? ` ${obs.idade_gestacional_dias}d` : ''}`
              : null,
            obs.gestacoes != null || obs.partos != null || obs.abortos != null
              ? `G${obs.gestacoes ?? 0} P${obs.partos ?? 0} A${obs.abortos ?? 0}`
              : null,
            obs.bcf != null ? `BCF: ${obs.bcf} bpm` : null,
            obs.dinamica_uterina ? `DU: ${obs.dinamica_uterina}` : null,
            obs.movimentos_fetais ? `MF: ${obs.movimentos_fetais}` : null,
            obs.perda_liquido ? 'Perda de líquido' : null,
            obs.sangramento_vaginal ? 'Sangramento vaginal' : null,
            obs.cefaleia_escotomas ? 'Cefaleia/Escotomas' : null,
            obs.edema_importante ? 'Edema importante' : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </CampoClinico>
      )}
      <CampoClinico titulo="Queixa principal">{atendimento.queixa_principal}</CampoClinico>
      <CampoClinico titulo="Anamnese">{atendimento.anamnese}</CampoClinico>
      <CampoClinico titulo="Diagnóstico (CID)">
        {atendimento.cid && `${atendimento.cid.codigo} – ${atendimento.cid.descricao}`}
      </CampoClinico>
      <CampoClinico titulo="Conduta">{atendimento.conduta}</CampoClinico>
      <CampoClinico titulo="Desfecho">
        {atendimento.desfecho && desfechos[atendimento.desfecho]}
      </CampoClinico>
      {!!atendimento.produtos?.length && (
        <CampoClinico titulo="Medicações e produtos prescritos">
          <chakra.ul listStyleType="disc" pl={4} display="flex" flexDirection="column" gap={1}>
            {atendimento.produtos.map((produto) => (
              <chakra.li key={produto.id}>
                <chakra.strong>{produto.nome}</chakra.strong>
                {[produto.dosagem, produto.tipo_dosagem].filter(Boolean).length > 0 &&
                  ` · ${[produto.dosagem, produto.tipo_dosagem].filter(Boolean).join(' ')}`}
                {produto.via && ` · ${produto.via}`}
                {produto.observacoes && <Text>{produto.observacoes}</Text>}
              </chakra.li>
            ))}
          </chakra.ul>
        </CampoClinico>
      )}
      {!!atendimento.exames?.length && (
        <CampoClinico titulo="Exames solicitados">
          <chakra.ul listStyleType="disc" pl={4} display="flex" flexDirection="column" gap={1}>
            {atendimento.exames.map((exame) => (
              <chakra.li key={exame.id}>
                {exame.nome}
                {exame.observacoes && <Text>{exame.observacoes}</Text>}
              </chakra.li>
            ))}
          </chakra.ul>
        </CampoClinico>
      )}
      {!!atendimento.procedimentos?.length && (
        <CampoClinico titulo="Procedimentos realizados">
          <chakra.ul listStyleType="disc" pl={4} display="flex" flexDirection="column" gap={1}>
            {atendimento.procedimentos.map((procedimento) => (
              <chakra.li key={procedimento.id}>
                {procedimento.nome}
                {procedimento.observacoes && <Text>{procedimento.observacoes}</Text>}
              </chakra.li>
            ))}
          </chakra.ul>
        </CampoClinico>
      )}
      {laudo && (
        <Box as="section" borderTopWidth="1px" borderColor="border.subtle" pt={3.5}>
          <VStack align="stretch" gap={2.5}>
            <Heading
              as="h4"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.12em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              Laudo de internação (AIH)
            </Heading>
            <CampoClinico titulo="Sinais e sintomas">{laudo.sinais_sintomas}</CampoClinico>
            <CampoClinico titulo="Justificativa da internação">{laudo.condicoes_justificam}</CampoClinico>
            <CampoClinico titulo="Resultados de provas diagnósticas">{laudo.resultados_provas}</CampoClinico>
            <CampoClinico titulo="Procedimento solicitado">{laudo.procedimento?.nome}</CampoClinico>
            <CampoClinico titulo="Clínica">{laudo.clinica?.nome}</CampoClinico>
            <CampoClinico titulo="Caráter da internação">{laudo.carater?.nome}</CampoClinico>
          </VStack>
        </Box>
      )}
    </VStack>
  );
}
