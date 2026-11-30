'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import type {
  ResumoHistoricoSaude,
  TipoHistoricoSaude,
} from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { getApiErrorMessage } from '@/utils/apiError';
import { CHECKLIST_CONFIG } from './HistoricoSaudeConstantes';
import { ChecklistHistoricoModal } from './ChecklistHistoricoModal';
import { AlergiasModal } from './AlergiasModal';
import { MedicamentosEmUsoModal } from './MedicamentosEmUsoModal';
import { HistoricoVersoesModal } from './HistoricoVersoesModal';

interface HistoricoSaudeCardsProps {
  pacienteId: number;
  paciente: any;
  readOnly?: boolean;
}

export function HistoricoSaudeCards({
  pacienteId,
  paciente,
  readOnly = false,
}: HistoricoSaudeCardsProps) {
  const [resumo, setResumo] = useState<ResumoHistoricoSaude | null>(null);
  const [carregando, setCarregando] = useState(true);

  const [checklistAberto, setChecklistAberto] = useState<TipoHistoricoSaude | null>(null);
  const [alergiasAberto, setAlergiasAberto] = useState(false);
  const [medsAberto, setMedsAberto] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState<{
    tipo: TipoHistoricoSaude | 'ALERGIA' | 'MEDICAMENTO_USO';
    titulo: string;
  } | null>(null);

  useEffect(() => {
    if (!pacienteId) return;
    let ativo = true;
    setCarregando(true);
    historicoSaudeService
      .obterResumo(pacienteId)
      .then((res) => {
        if (ativo) setResumo(res);
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [pacienteId]);

  const removerAlergia = async (itemId: number) => {
    try {
      const novo = await historicoSaudeService.removerAlergia(pacienteId, itemId);
      setResumo(novo);
      toast.success('Alergia removida.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao remover alergia.'));
    }
  };

  const removerMedicamento = async (itemId: number) => {
    try {
      const novo = await historicoSaudeService.removerMedicamentoUso(pacienteId, itemId);
      setResumo(novo);
      toast.success('Medicamento removido.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao remover medicamento.'));
    }
  };

  if (carregando) {
    return (
      <Flex align="center" justify="center" py={8} gap={2.5}>
        <Spinner size="sm" color="blue.500" />
        <Text fontSize="xs" color="fg.muted">
          Carregando histórico de saúde do paciente...
        </Text>
      </Flex>
    );
  }

  const obterRegistroChecklist = (tipo: TipoHistoricoSaude) => {
    if (!resumo) return null;
    if (tipo === 'CONDICAO_PRE_EXISTENTE') return resumo.condicoes_pre_existentes;
    if (tipo === 'ANTECEDENTE_FAMILIAR') return resumo.antecedentes_familiares;
    if (tipo === 'VULNERABILIDADE') return resumo.vulnerabilidades;
    return resumo.vacinas;
  };

  const renderCardChecklist = (tipo: TipoHistoricoSaude) => {
    const cfg = CHECKLIST_CONFIG[tipo];
    const reg = obterRegistroChecklist(tipo);
    const itens = reg?.itens || [];
    const outros = reg?.outros;

    return (
      <Box
        key={tipo}
        rounded="xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={4}
        shadow="xs"
      >
        <Flex align="center" justify="space-between" gap={2} mb={2.5}>
          <HStack gap={2} minW={0}>
            <Box color={cfg.corIcone} flexShrink={0} display="inline-flex">
              <Icon icon={cfg.icone} width={16} height={16} />
            </Box>
            <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
              {cfg.titulo}
            </Text>
          </HStack>
          <HStack gap={1} flexShrink={0}>
            <IconButton
              type="button"
              size="xs"
              variant="ghost"
              rounded="lg"
              color="fg.muted"
              aria-label={`Histórico de ${cfg.titulo}`}
              title="Histórico"
              onClick={() => setHistoricoAberto({ tipo, titulo: cfg.titulo })}
            >
              <Icon icon="lucide:history" width={14} height={14} />
            </IconButton>
            {!readOnly && (
              <IconButton
                type="button"
                size="xs"
                variant="ghost"
                rounded="lg"
                color="fg.muted"
                aria-label={`Editar ${cfg.titulo}`}
                title={`Adicionar / Editar ${cfg.titulo}`}
                onClick={() => setChecklistAberto(tipo)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
              </IconButton>
            )}
          </HStack>
        </Flex>

        {itens.length === 0 && !outros ? (
          <Text fontSize="11px" color="fg.muted" textAlign="center" py={2}>
            {cfg.vazioTexto}
          </Text>
        ) : (
          <Stack gap={1.5}>
            {itens.length > 0 && (
              <Flex flexWrap="wrap" gap={1.5}>
                {itens.map((it) => (
                  <Badge
                    key={it}
                    variant="subtle"
                    colorPalette="blue"
                    rounded="md"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                  >
                    {it}
                  </Badge>
                ))}
              </Flex>
            )}
            {outros && (
              <Text fontSize="11px" color="fg.secondary">
                {outros}
              </Text>
            )}
          </Stack>
        )}
      </Box>
    );
  };

  const alergias = resumo?.alergias || [];
  const medicamentos = resumo?.medicamentos_uso || [];

  return (
    <>
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={3.5}>
        {/* 1. Condições Pré-existentes */}
        {renderCardChecklist('CONDICAO_PRE_EXISTENTE')}

        {/* 2. Alergias */}
        <Box
          rounded="xl"
          borderWidth="1px"
          borderColor={
            alergias.length > 0
              ? { base: 'amber.300', _dark: 'amber.700' }
              : 'border.subtle'
          }
          bg="bg.surface"
          p={4}
          shadow="xs"
        >
          <Flex align="center" justify="space-between" gap={2} mb={2.5}>
            <HStack gap={2} minW={0}>
              <Box color="amber.500" flexShrink={0} display="inline-flex">
                <Icon icon="lucide:triangle-alert" width={16} height={16} />
              </Box>
              <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                Alergias
              </Text>
            </HStack>
            <HStack gap={1} flexShrink={0}>
              <IconButton
                type="button"
                size="xs"
                variant="ghost"
                rounded="lg"
                color="fg.muted"
                aria-label="Histórico de Alergias"
                title="Histórico"
                onClick={() => setHistoricoAberto({ tipo: 'ALERGIA', titulo: 'Alergias' })}
              >
                <Icon icon="lucide:history" width={14} height={14} />
              </IconButton>
              {!readOnly && (
                <IconButton
                  type="button"
                  size="xs"
                  variant="ghost"
                  rounded="lg"
                  color="fg.muted"
                  aria-label="Adicionar Alergia"
                  title="Adicionar Alergia"
                  onClick={() => setAlergiasAberto(true)}
                >
                  <Icon icon="lucide:plus" width={14} height={14} />
                </IconButton>
              )}
            </HStack>
          </Flex>

          {resumo?.nega_alergias ? (
            <Badge colorPalette="green" variant="subtle" rounded="md" px={2.5} py={1} fontSize="11px">
              Paciente nega alergias conhecidas
            </Badge>
          ) : alergias.length === 0 ? (
            <Text fontSize="11px" color="fg.muted" textAlign="center" py={2}>
              Nenhuma alergia registrada
            </Text>
          ) : (
            <Stack gap={1.5}>
              {alergias.map((al) => (
                <Flex
                  key={al.id}
                  align="center"
                  justify="space-between"
                  gap={1.5}
                  px={2}
                  py={1}
                  rounded="lg"
                  bg={{ base: 'amber.50', _dark: 'amber.900/20' }}
                >
                  <Box minW={0}>
                    <Text fontSize="11px" fontWeight="bold" color="fg.primary" truncate>
                      {al.descricao}
                    </Text>
                    <Text fontSize="10px" color="fg.muted" truncate>
                      {al.categoria} · {al.gravidade}
                      {al.reacao ? ` · ${al.reacao}` : ''}
                    </Text>
                  </Box>
                  {!readOnly && (
                    <IconButton
                      type="button"
                      size="2xs"
                      variant="ghost"
                      colorPalette="red"
                      aria-label="Remover alergia"
                      onClick={() => removerAlergia(al.id)}
                    >
                      <Icon icon="lucide:x" width={12} height={12} />
                    </IconButton>
                  )}
                </Flex>
              ))}
            </Stack>
          )}
        </Box>

        {/* 3. Medicamentos em uso */}
        <Box
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          p={4}
          shadow="xs"
        >
          <Flex align="center" justify="space-between" gap={2} mb={2.5}>
            <HStack gap={2} minW={0}>
              <Box color="blue.500" flexShrink={0} display="inline-flex">
                <Icon icon="lucide:pill" width={16} height={16} />
              </Box>
              <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                Medicamentos em uso
              </Text>
            </HStack>
            <HStack gap={1} flexShrink={0}>
              <IconButton
                type="button"
                size="xs"
                variant="ghost"
                rounded="lg"
                color="fg.muted"
                aria-label="Histórico de Medicamentos"
                title="Histórico"
                onClick={() =>
                  setHistoricoAberto({ tipo: 'MEDICAMENTO_USO', titulo: 'Medicamentos em uso' })
                }
              >
                <Icon icon="lucide:history" width={14} height={14} />
              </IconButton>
              {!readOnly && (
                <IconButton
                  type="button"
                  size="xs"
                  variant="ghost"
                  rounded="lg"
                  color="fg.muted"
                  aria-label="Adicionar Medicamento"
                  title="Adicionar Medicamento"
                  onClick={() => setMedsAberto(true)}
                >
                  <Icon icon="lucide:plus" width={14} height={14} />
                </IconButton>
              )}
            </HStack>
          </Flex>

          {medicamentos.length === 0 ? (
            <Text fontSize="11px" color="fg.muted" textAlign="center" py={2}>
              Nenhum medicamento registrado
            </Text>
          ) : (
            <Stack gap={1.5}>
              {medicamentos.map((med) => (
                <Flex
                  key={med.id}
                  align="center"
                  justify="space-between"
                  gap={1.5}
                  px={2}
                  py={1}
                  rounded="lg"
                  bg="bg.subtle"
                >
                  <Box minW={0}>
                    <Text fontSize="11px" fontWeight="bold" color="fg.primary" truncate>
                      {med.nome}
                    </Text>
                    <Text fontSize="10px" color="fg.muted" truncate>
                      {[
                        med.dose ? `${med.dose}${med.unidade ? ` ${med.unidade}` : ''}` : null,
                        med.via || null,
                        med.intervalo || null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Uso contínuo'}
                    </Text>
                  </Box>
                  {!readOnly && (
                    <IconButton
                      type="button"
                      size="2xs"
                      variant="ghost"
                      colorPalette="red"
                      aria-label="Remover medicamento"
                      onClick={() => removerMedicamento(med.id)}
                    >
                      <Icon icon="lucide:x" width={12} height={12} />
                    </IconButton>
                  )}
                </Flex>
              ))}
            </Stack>
          )}
        </Box>

        {/* 4. Antecedentes Familiares */}
        {renderCardChecklist('ANTECEDENTE_FAMILIAR')}

        {/* 5. Vulnerabilidades */}
        {renderCardChecklist('VULNERABILIDADE')}

        {/* 6. Vacinas */}
        {renderCardChecklist('VACINA')}
      </SimpleGrid>

      {/* Modais */}
      <ChecklistHistoricoModal
        isOpen={Boolean(checklistAberto)}
        onClose={() => setChecklistAberto(null)}
        tipo={checklistAberto}
        pacienteId={pacienteId}
        paciente={paciente}
        itensIniciais={checklistAberto ? obterRegistroChecklist(checklistAberto)?.itens : []}
        outrosInicial={checklistAberto ? obterRegistroChecklist(checklistAberto)?.outros : ''}
        onSaved={(novo) => setResumo(novo)}
      />

      <AlergiasModal
        isOpen={alergiasAberto}
        onClose={() => setAlergiasAberto(false)}
        pacienteId={pacienteId}
        paciente={paciente}
        negaAlergiasInicial={resumo?.nega_alergias}
        onSaved={(novo) => setResumo(novo)}
      />

      <MedicamentosEmUsoModal
        isOpen={medsAberto}
        onClose={() => setMedsAberto(false)}
        pacienteId={pacienteId}
        paciente={paciente}
        onSaved={(novo) => setResumo(novo)}
      />

      <HistoricoVersoesModal
        isOpen={Boolean(historicoAberto)}
        onClose={() => setHistoricoAberto(null)}
        pacienteId={pacienteId}
        tipo={historicoAberto?.tipo ?? null}
        titulo={historicoAberto?.titulo ?? ''}
      />
    </>
  );
}
