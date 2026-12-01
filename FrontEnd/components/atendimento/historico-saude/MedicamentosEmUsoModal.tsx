'use client';

import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import type {
  PacienteMedicamentoUsoInput,
  ResumoHistoricoSaude,
} from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { api } from '@/services/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { PacienteCabecalhoResumo } from './PacienteCabecalhoResumo';

interface MedicamentosEmUsoModalProps {
  isOpen: boolean;
  onClose: () => void;
  pacienteId: number;
  paciente: any;
  onSaved: (resumo: ResumoHistoricoSaude) => void;
}

const UNIDADES_FALLBACK = ['mg', 'mcg', 'g', 'mL', 'UI', 'comprimido(s)', 'cápsula(s)', 'gotas', 'ampola(s)', 'jato(s)'];
const VIAS_FALLBACK = ['Oral', 'Sublingual', 'Intravenosa (IV)', 'Intramuscular (IM)', 'Subcutânea (SC)', 'Tópica', 'Inalatória', 'Oftálmica', 'Retal'];

export function MedicamentosEmUsoModal({
  isOpen,
  onClose,
  pacienteId,
  paciente,
  onSaved,
}: MedicamentosEmUsoModalProps) {
  const [nome, setNome] = useState('');
  const [dose, setDose] = useState('');
  const [unidade, setUnidade] = useState('');
  const [via, setVia] = useState('');
  const [intervalo, setIntervalo] = useState('');

  const [unidades, setUnidades] = useState<string[]>(UNIDADES_FALLBACK);
  const [vias, setVias] = useState<string[]>(VIAS_FALLBACK);

  const [lista, setLista] = useState<PacienteMedicamentoUsoInput[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNome('');
    setDose('');
    setUnidade('');
    setVia('');
    setIntervalo('');
    setLista([]);

    Promise.allSettled([
      api.get('/api/v1/tipos-dosagem/', { params: { skip: 0, limit: 100 } }),
      api.get('/api/v1/vias-administracao/', { params: { skip: 0, limit: 100 } }),
    ]).then(([resU, resV]) => {
      if (resU.status === 'fulfilled') {
        const dados = Array.isArray(resU.value.data) ? resU.value.data : resU.value.data?.dados || [];
        const nomes = dados.map((d: any) => d.sigla || d.nome).filter(Boolean);
        if (nomes.length > 0) setUnidades(nomes);
      }
      if (resV.status === 'fulfilled') {
        const dados = Array.isArray(resV.value.data) ? resV.value.data : resV.value.data?.dados || [];
        const nomes = dados.map((d: any) => d.nome).filter(Boolean);
        if (nomes.length > 0) setVias(nomes);
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const montarAtual = (): PacienteMedicamentoUsoInput | null => {
    if (!nome.trim()) return null;
    return {
      nome: nome.trim(),
      dose: dose.trim() || null,
      unidade: unidade || null,
      via: via || null,
      intervalo: intervalo.trim() || null,
    };
  };

  const handleAdicionar = () => {
    const item = montarAtual();
    if (!item) {
      toast.error('Informe o nome do medicamento.');
      return;
    }
    setLista((prev) => [...prev, item]);
    setNome('');
    setDose('');
    setUnidade('');
    setVia('');
    setIntervalo('');
  };

  const handleSalvar = async () => {
    const atual = montarAtual();
    const itensEnviar = atual ? [...lista, atual] : [...lista];
    if (itensEnviar.length === 0) {
      toast.error('Informe ao menos um medicamento em uso.');
      return;
    }

    setSalvando(true);
    try {
      const resumo = await historicoSaudeService.salvarMedicamentosUso(pacienteId, itensEnviar);
      toast.success('Medicamentos em uso registrados com sucesso.');
      onSaved(resumo);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao salvar medicamentos em uso.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={130}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      color="fg.primary"
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="3xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:pill" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Adicionar Medicamento em Uso
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Medicamentos de uso contínuo ou recente informados pelo paciente
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={4}>
            <PacienteCabecalhoResumo paciente={paciente} />

            <Grid templateColumns={{ base: '1fr', md: 'repeat(5, 1fr)' }} gap={3}>
              <GridItem colSpan={{ base: 1, md: 2 }}>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Medicamento <Text as="span" color="red.500">*</Text>
                </Text>
                <Input
                  size="sm"
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  placeholder="Ex.: Losartana"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </GridItem>
              <GridItem>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Dose
                </Text>
                <Input
                  size="sm"
                  type="number"
                  min="0"
                  step="any"
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  placeholder="Ex.: 50"
                  value={dose}
                  onChange={(e) => setDose(e.target.value)}
                />
              </GridItem>
              <GridItem>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Unidade
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Ex.: mg" }, ...unidades.map((u) => ({ value: String(u), label: String(u) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((unidade) ?? '')]} onValueChange={(details) => setUnidade((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                          <Select.ValueText placeholder="Ex.: mg" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  );
                })()}
              </GridItem>
              <GridItem>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Via
                </Text>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Ex.: Oral" }, ...vias.map((v) => ({ value: String(v), label: String(v) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((via) ?? '')]} onValueChange={(details) => setVia((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                          <Select.ValueText placeholder="Ex.: Oral" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col2.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  );
                })()}
              </GridItem>
            </Grid>

            <Flex align="flex-end" gap={3} direction={{ base: 'column', sm: 'row' }}>
              <Box flex={1} w="full">
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Intervalo
                </Text>
                <Input
                  size="sm"
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  placeholder="Ex.: 1x/dia, 8/8h"
                  value={intervalo}
                  onChange={(e) => setIntervalo(e.target.value)}
                />
              </Box>
              <Button
                type="button"
                size="sm"
                variant="outline"
                rounded="xl"
                gap={1.5}
                disabled={!nome.trim()}
                onClick={handleAdicionar}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Adicionar à lista
              </Button>
            </Flex>

            {lista.length > 0 && (
              <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                  Medicamentos a salvar ({lista.length})
                </Text>
                {lista.map((item, idx) => (
                  <Flex
                    key={`${item.nome}-${idx}`}
                    align="center"
                    justify="space-between"
                    gap={2}
                    p={2.5}
                    rounded="xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box minW={0}>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        {item.nome}
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        {[
                          item.dose ? `${item.dose}${item.unidade ? ` ${item.unidade}` : ''}` : null,
                          item.via ? `Via ${item.via}` : null,
                          item.intervalo || null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Posologia não informada'}
                      </Text>
                    </Box>
                    <IconButton
                      type="button"
                      size="xs"
                      variant="ghost"
                      colorPalette="red"
                      rounded="lg"
                      aria-label="Remover"
                      onClick={() => setLista((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Icon icon="lucide:trash-2" width={14} height={14} />
                    </IconButton>
                  </Flex>
                ))}
              </Stack>
            )}
          </Stack>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            disabled={salvando}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            colorPalette="blue"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            disabled={salvando}
            onClick={handleSalvar}
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
