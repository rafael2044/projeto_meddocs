'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
  RadioGroup,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import type {
  CategoriaAlergia,
  GravidadeAlergia,
  PacienteAlergiaInput,
  ResumoHistoricoSaude,
} from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { api } from '@/services/api';
import { getApiErrorMessage } from '@/utils/apiError';
import { PacienteCabecalhoResumo } from './PacienteCabecalhoResumo';

interface AlergiasModalProps {
  isOpen: boolean;
  onClose: () => void;
  pacienteId: number;
  paciente: any;
  negaAlergiasInicial?: boolean;
  onSaved: (resumo: ResumoHistoricoSaude) => void;
}

const CATEGORIAS: { valor: CategoriaAlergia; label: string }[] = [
  { valor: 'MEDICAMENTO', label: 'Medicamentos' },
  { valor: 'ALIMENTO', label: 'Alimentos' },
  { valor: 'MATERIAL', label: 'Material' },
  { valor: 'AMBIENTAL', label: 'Ambiental' },
];

const GRAVIDADES: { valor: GravidadeAlergia; label: string; colorPalette: string }[] = [
  { valor: 'LEVE', label: 'Leve', colorPalette: 'green' },
  { valor: 'MODERADA', label: 'Moderada', colorPalette: 'amber' },
  { valor: 'GRAVE', label: 'Grave', colorPalette: 'red' },
];

export function AlergiasModal({
  isOpen,
  onClose,
  pacienteId,
  paciente,
  negaAlergiasInicial,
  onSaved,
}: AlergiasModalProps) {
  const [negaAlergias, setNegaAlergias] = useState(false);
  const [categoria, setCategoria] = useState<CategoriaAlergia>('MEDICAMENTO');
  const [digitarManual, setDigitarManual] = useState(false);

  const [principiosAtivos, setPrincipiosAtivos] = useState<{ id: number; nome: string }[]>([]);
  const [buscaPa, setBuscaPa] = useState('');
  const [mostrarListaPa, setMostrarListaPa] = useState(false);
  const [paSelecionado, setPaSelecionado] = useState<{ id: number; nome: string } | null>(null);
  const [descricaoManual, setDescricaoManual] = useState('');

  const [gravidade, setGravidade] = useState<GravidadeAlergia>('LEVE');
  const [reacao, setReacao] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [lista, setLista] = useState<PacienteAlergiaInput[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNegaAlergias(Boolean(negaAlergiasInicial));
    setCategoria('MEDICAMENTO');
    setDigitarManual(false);
    setBuscaPa('');
    setPaSelecionado(null);
    setDescricaoManual('');
    setGravidade('LEVE');
    setReacao('');
    setObservacoes('');
    setLista([]);

    api
      .get('/api/v1/principios-ativos/', { params: { skip: 0, limit: 200 } })
      .then((res) => {
        const dados = Array.isArray(res.data) ? res.data : res.data?.dados || [];
        setPrincipiosAtivos(dados);
      })
      .catch(() => {});
  }, [isOpen, negaAlergiasInicial]);

  if (!isOpen) return null;

  const usarPrincipioAtivo = categoria === 'MEDICAMENTO' && !digitarManual;
  const paFiltrados = buscaPa.trim()
    ? principiosAtivos
        .filter((pa) => pa.nome.toLowerCase().includes(buscaPa.trim().toLowerCase()))
        .slice(0, 25)
    : principiosAtivos.slice(0, 25);

  const montarItemAtual = (): PacienteAlergiaInput | null => {
    const desc = usarPrincipioAtivo
      ? (paSelecionado?.nome || buscaPa.trim())
      : descricaoManual.trim();
    if (!desc) return null;
    return {
      categoria,
      principio_ativo_id: usarPrincipioAtivo ? paSelecionado?.id ?? null : null,
      descricao: desc,
      gravidade,
      reacao: reacao.trim() || null,
      observacoes: observacoes.trim() || null,
    };
  };

  const handleAdicionarNaLista = () => {
    const item = montarItemAtual();
    if (!item) {
      toast.error(
        usarPrincipioAtivo
          ? 'Selecione um princípio ativo ou marque "Outros (Digitar manualmente)".'
          : 'Informe a substância/alergia.',
      );
      return;
    }
    setLista((prev) => [...prev, item]);
    setPaSelecionado(null);
    setBuscaPa('');
    setDescricaoManual('');
    setGravidade('LEVE');
    setReacao('');
    setObservacoes('');
  };

  const handleSalvar = async () => {
    setSalvando(true);
    try {
      if (negaAlergias) {
        const resumo = await historicoSaudeService.salvarAlergias(pacienteId, {
          nega_alergias: true,
        });
        toast.success('Ausência de alergias registrada.');
        onSaved(resumo);
        onClose();
        return;
      }

      const itemAtual = montarItemAtual();
      const itensEnviar = itemAtual ? [...lista, itemAtual] : [...lista];
      if (itensEnviar.length === 0) {
        toast.error('Adicione ao menos uma alergia ou marque "Paciente nega alergias".');
        setSalvando(false);
        return;
      }

      const resumo = await historicoSaudeService.salvarAlergias(pacienteId, {
        nega_alergias: false,
        itens: itensEnviar,
      });
      toast.success('Alergias registradas com sucesso.');
      onSaved(resumo);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao salvar alergias.'));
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
        maxW="2xl"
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
              bg={{ base: 'amber.100', _dark: 'amber.900/30' }}
              color={{ base: 'amber.600', _dark: 'amber.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:triangle-alert" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Alergias
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Registre alergias conhecidas ou confirme ausência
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

            {/* Paciente nega alergias */}
            <chakra.label
              display="flex"
              alignItems="flex-start"
              gap={2.5}
              p={3.5}
              rounded="xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor={negaAlergias ? { base: 'emerald.400', _dark: 'emerald.600' } : 'border.subtle'}
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(negaAlergias)} onCheckedChange={(details) => setNegaAlergias(Boolean(details.checked))} mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <Box>
                <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                  Paciente nega alergias
                </Text>
                <Text fontSize="11px" color="fg.muted">
                  Registra a ausência de alergias conhecidas no prontuário.
                </Text>
              </Box>
            </chakra.label>

            {!negaAlergias && (
              <Stack gap={4}>
                {/* Categoria */}
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                    Categoria <Text as="span" color="red.500">*</Text>
                  </Text>
                  <Flex flexWrap="wrap" gap={4}>
                    {CATEGORIAS.map((cat) => (
                      <chakra.label
                        key={cat.valor}
                        display="inline-flex"
                        alignItems="center"
                        gap={2}
                        cursor="pointer"
                        fontSize="sm"
                        color="fg.primary"
                      >
                        <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={categoria === cat.valor ? String('on') : ''} onValueChange={() => {
                            setCategoria(cat.valor);
                            setPaSelecionado(null);
                            setBuscaPa('');
                          }} name="categoria_alergia"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                        {cat.label}
                      </chakra.label>
                    ))}
                  </Flex>
                </Box>

                {categoria === 'MEDICAMENTO' && (
                  <chakra.label
                    display="inline-flex"
                    alignItems="center"
                    gap={2}
                    cursor="pointer"
                    fontSize="xs"
                    fontWeight="medium"
                    color="fg.primary"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(digitarManual)} onCheckedChange={(details) => {
                        setDigitarManual(Boolean(details.checked));
                        setPaSelecionado(null);
                      }}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    Outros{' '}
                    <Text as="span" color="fg.muted">
                      (Digitar manualmente)
                    </Text>
                  </chakra.label>
                )}

                {/* Princípio ativo ou texto manual */}
                {usarPrincipioAtivo ? (
                  <Box position="relative">
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Selecione um princípio ativo <Text as="span" color="red.500">*</Text>
                    </Text>
                    <Input
                      size="sm"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      placeholder="Buscar princípio ativo..."
                      value={buscaPa}
                      onFocus={() => setMostrarListaPa(true)}
                      onBlur={() => setTimeout(() => setMostrarListaPa(false), 180)}
                      onChange={(e) => {
                        setBuscaPa(e.target.value);
                        setPaSelecionado(null);
                        setMostrarListaPa(true);
                      }}
                    />
                    {mostrarListaPa && paFiltrados.length > 0 && (
                      <Box
                        position="absolute"
                        zIndex={20}
                        w="full"
                        mt={1}
                        maxH="44"
                        overflowY="auto"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        rounded="xl"
                        boxShadow="lg"
                      >
                        {paFiltrados.map((pa) => (
                          <chakra.button
                            key={pa.id}
                            type="button"
                            w="full"
                            textAlign="left"
                            px={3}
                            py={2}
                            fontSize="xs"
                            color="fg.primary"
                            _hover={{ bg: 'bg.subtle' }}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setPaSelecionado(pa);
                              setBuscaPa(pa.nome);
                              setMostrarListaPa(false);
                            }}
                          >
                            {pa.nome}
                          </chakra.button>
                        ))}
                      </Box>
                    )}
                  </Box>
                ) : (
                  <Box>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Descrição da Alergia <Text as="span" color="red.500">*</Text>
                    </Text>
                    <Input
                      size="sm"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      placeholder="Ex.: Dipirona, Camarão, Látex, Poeira..."
                      value={descricaoManual}
                      onChange={(e) => setDescricaoManual(e.target.value)}
                    />
                  </Box>
                )}

                {/* Gravidade */}
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Gravidade <Text as="span" color="red.500">*</Text>
                  </Text>
                  {(() => {
                    const _col1 = createListCollection({ items: [...GRAVIDADES.map((g) => ({ value: String(g.valor), label: String(g.label) }))] });
                    return (
                      <Select.Root collection={_col1} value={String((gravidade) ?? '') !== '' ? [String(gravidade)] : []} onValueChange={(details) => setGravidade((details.value[0] ?? '') as GravidadeAlergia)} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                            <Select.ValueText placeholder='Selecione...' truncate />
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
                </Box>

                {/* Reação */}
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Reação
                  </Text>
                  <Textarea
                    rows={2}
                    rounded="xl"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    fontSize="sm"
                    placeholder="Descreva a reação"
                    value={reacao}
                    onChange={(e) => setReacao(e.target.value)}
                  />
                </Box>

                {/* Observações */}
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Observações
                  </Text>
                  <Textarea
                    rows={2}
                    rounded="xl"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    fontSize="sm"
                    placeholder="Notas adicionais"
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                  />
                </Box>

                <Flex justify="flex-end">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    rounded="xl"
                    gap={1.5}
                    onClick={handleAdicionarNaLista}
                  >
                    <Icon icon="lucide:plus" width={14} height={14} />
                    Adicionar à Lista
                  </Button>
                </Flex>

                {lista.length > 0 && (
                  <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
                    <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                      Alergias a registrar ({lista.length})
                    </Text>
                    {lista.map((item, idx) => (
                      <Flex
                        key={`${item.descricao}-${idx}`}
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
                          <HStack gap={2}>
                            <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                              {item.descricao}
                            </Text>
                            <Badge
                              colorPalette={
                                GRAVIDADES.find((g) => g.valor === item.gravidade)?.colorPalette || 'gray'
                              }
                              variant="subtle"
                              rounded="full"
                              fontSize="10px"
                              px={2}
                            >
                              {item.gravidade}
                            </Badge>
                          </HStack>
                          {item.reacao && (
                            <Text fontSize="11px" color="fg.muted" truncate>
                              Reação: {item.reacao}
                            </Text>
                          )}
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
