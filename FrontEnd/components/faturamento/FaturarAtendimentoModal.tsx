'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { faturamentoService } from '@/services/faturamentoService';
import { FaturamentoFicha, FaturamentoItem } from '@/types/financeiro/faturamento';
import { Procedimento } from '@/types/assistencial/procedimento';
import { getApiErrorMessage } from '@/utils/apiError';

const moeda = (valor: number) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const inputProps = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.input',
  bg: 'bg.surface',
  px: 3,
  py: 2,
  fontSize: 'sm',
  _focus: { borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' },
  _disabled: { cursor: 'not-allowed', bg: 'bg.subtle', opacity: 0.7 },
};

export function FaturarAtendimentoModal({
  atendimentoId,
  onClose,
  onFinalizado,
}: {
  atendimentoId: number;
  onClose: () => void;
  onFinalizado: () => void;
}) {
  const [ficha, setFicha] = useState<FaturamentoFicha | null>(null);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [itens, setItens] = useState<FaturamentoItem[]>([]);
  const [competencia, setCompetencia] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [novoProcedimento, setNovoProcedimento] = useState('');
  const [descricaoAvulsa, setDescricaoAvulsa] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    Promise.all([faturamentoService.ficha(atendimentoId), faturamentoService.procedimentos(1, 5000)])
      .then(([dados, catalogo]) => {
        setFicha(dados);
        setItens(dados.itens);
        setCompetencia(dados.competencia.slice(0, 7));
        setObservacoes(dados.observacoes || '');
        setProcedimentos(catalogo.dados);
      })
      .catch((error) => setErro(getApiErrorMessage(error, 'Não foi possível carregar a ficha.')));
  }, [atendimentoId]);

  const somenteLeitura = ficha?.status === 'FATURAMENTO_FINALIZADO';

  const total = useMemo(
    () => itens.reduce((s, item) => s + Number(item.quantidade || 0) * Number(item.valor_unitario || 0), 0),
    [itens],
  );

  const atualizar = (index: number, patch: Partial<FaturamentoItem>) =>
    setItens((lista) => lista.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const adicionarCatalogo = () => {
    const procedimento = procedimentos.find((item) => item.id === Number(novoProcedimento));
    if (!procedimento) return;
    setItens((lista) => [
      ...lista,
      {
        procedimento_id: procedimento.id,
        profissional_id: ficha?.profissional_id,
        descricao: procedimento.nome,
        quantidade: 1,
        valor_unitario: Number(procedimento.valor),
        valor_total: Number(procedimento.valor),
        origem: 'ADICIONAL',
      },
    ]);
    setNovoProcedimento('');
  };

  const adicionarAvulso = () => {
    if (!descricaoAvulsa.trim()) return;
    setItens((lista) => [
      ...lista,
      {
        profissional_id: ficha?.profissional_id,
        descricao: descricaoAvulsa.trim(),
        quantidade: 1,
        valor_unitario: 0,
        valor_total: 0,
        origem: 'ADICIONAL',
      },
    ]);
    setDescricaoAvulsa('');
  };

  async function finalizar(event: FormEvent) {
    event.preventDefault();
    if (somenteLeitura) {
      onClose();
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await faturamentoService.finalizar(atendimentoId, competencia, itens, observacoes);
      toast.success('Ficha faturada e atendimento finalizado.');
      onFinalizado();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível finalizar o faturamento.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={200}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Flex
        maxH="92vh"
        w="full"
        maxW="6xl"
        direction="column"
        overflow="hidden"
        rounded="3xl"
        bg="bg.surface"
        shadow="2xl"
        color="fg.primary"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          px={6}
          py={5}
        >
          <HStack gap={3}>
            <Flex
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              p={2.5}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon={somenteLeitura ? 'lucide:receipt-text' : 'lucide:clipboard-check'} width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="xl" fontWeight="black" color="fg.primary">
                {somenteLeitura ? 'Dados do faturamento' : 'Faturar ficha'} {ficha ? `#${ficha.num_ficha}` : ''}
              </Heading>
              <Text
                fontSize="0.625rem"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                color="fg.muted"
              >
                {somenteLeitura ? 'Lançamento finalizado — somente leitura' : 'Revisão dos procedimentos executados'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            rounded="xl"
            size="sm"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {!ficha && !erro ? (
          <Box p={12} textAlign="center" fontSize="sm" fontWeight="bold" color="fg.muted">
            Carregando ficha...
          </Box>
        ) : (
          <chakra.form onSubmit={finalizar} flex="1" overflowY="auto" p={6}>
            {erro && (
              <Box
                mb={4}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={3}
                fontSize="sm"
                fontWeight="bold"
                color={{ base: 'red.600', _dark: 'red.400' }}
              >
                {erro}
              </Box>
            )}

            {ficha && (
              <>
                <SimpleGrid
                  as="section"
                  mb={6}
                  columns={{ base: 1, sm: 4 }}
                  gap={4}
                  rounded="2xl"
                  bg="bg.subtle"
                  p={5}
                >
                  <Box>
                    <Text as="small" fontSize="xs" fontWeight="black" textTransform="uppercase" color="fg.muted">
                      Paciente
                    </Text>
                    <Text fontWeight="bold" color="fg.primary">
                      {ficha.paciente_nome}
                    </Text>
                  </Box>
                  <Box>
                    <Text as="small" fontSize="xs" fontWeight="black" textTransform="uppercase" color="fg.muted">
                      Profissional
                    </Text>
                    <Text fontWeight="bold" color="fg.primary">
                      {ficha.profissional_nome}
                    </Text>
                  </Box>
                  <chakra.label display="block">
                    <Text
                      as="small"
                      display="block"
                      mb={1}
                      fontSize="xs"
                      fontWeight="black"
                      textTransform="uppercase"
                      color="fg.muted"
                    >
                      Competência
                    </Text>
                    <Input
                      required
                      disabled={somenteLeitura}
                      type="month"
                      value={competencia}
                      onChange={(e) => setCompetencia(e.target.value)}
                      {...inputProps}
                    />
                  </chakra.label>
                  <Box>
                    <Text as="small" fontSize="xs" fontWeight="black" textTransform="uppercase" color="fg.muted">
                      Total da ficha
                    </Text>
                    <Text fontSize="xl" fontWeight="black" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                      {moeda(total)}
                    </Text>
                    {somenteLeitura && ficha.fechado_em && (
                      <Text as="small" fontSize="xs" color="fg.muted">
                        Fechado em {new Date(ficha.fechado_em).toLocaleString('pt-BR')}
                      </Text>
                    )}
                  </Box>
                </SimpleGrid>

                <Box mb={4} overflowX="auto" rounded="2xl" borderWidth="1px" borderColor="border.subtle">
                  <Table.Root size="sm" minW="850px">
                    <Table.Header bg="bg.subtle">
                      <Table.Row bg="transparent">
                        <Table.ColumnHeader p={3} fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                          Origem
                        </Table.ColumnHeader>
                        <Table.ColumnHeader p={3} fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                          Procedimento
                        </Table.ColumnHeader>
                        <Table.ColumnHeader w="28" p={3} fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                          Quantidade
                        </Table.ColumnHeader>
                        <Table.ColumnHeader w="40" p={3} fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                          Valor unitário
                        </Table.ColumnHeader>
                        <Table.ColumnHeader w="36" p={3} textAlign="right" fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                          Subtotal
                        </Table.ColumnHeader>
                        {!somenteLeitura && <Table.ColumnHeader w="14" p={3} />}
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {itens.map((item, index) => (
                        <Table.Row key={`${item.id || item.procedimento_id || 'avulso'}-${index}`}>
                          <Table.Cell p={3} borderColor="border.subtle">
                            <Badge
                              colorPalette={item.origem === 'CLINICO' ? 'emerald' : 'blue'}
                              variant="subtle"
                              rounded="full"
                              px={2}
                              py={1}
                              fontSize="0.5625rem"
                              fontWeight="black"
                              textTransform="uppercase"
                            >
                              {item.origem === 'CLINICO' ? 'Clínico' : 'Adicional'}
                            </Badge>
                          </Table.Cell>
                          <Table.Cell p={3} borderColor="border.subtle">
                            <Text fontWeight="bold" color="fg.primary">
                              {item.descricao}
                            </Text>
                            {item.codigo_procedimento && (
                              <Text as="small" fontSize="xs" color="fg.muted">
                                {item.codigo_procedimento}
                              </Text>
                            )}
                          </Table.Cell>
                          <Table.Cell p={3} borderColor="border.subtle">
                            <Input
                              disabled={somenteLeitura}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={item.quantidade}
                              onChange={(e) => atualizar(index, { quantidade: Number(e.target.value) })}
                              {...inputProps}
                            />
                          </Table.Cell>
                          <Table.Cell p={3} borderColor="border.subtle">
                            <Input
                              disabled={somenteLeitura}
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.valor_unitario}
                              onChange={(e) => atualizar(index, { valor_unitario: Number(e.target.value) })}
                              {...inputProps}
                            />
                          </Table.Cell>
                          <Table.Cell
                            p={3}
                            textAlign="right"
                            fontWeight="black"
                            fontVariantNumeric="tabular-nums"
                            borderColor="border.subtle"
                          >
                            {moeda(Number(item.quantidade) * Number(item.valor_unitario))}
                          </Table.Cell>
                          {!somenteLeitura && (
                            <Table.Cell p={3} borderColor="border.subtle">
                              <IconButton
                                type="button"
                                aria-label="Remover item"
                                variant="ghost"
                                colorPalette="red"
                                size="sm"
                                onClick={() => setItens((lista) => lista.filter((_, i) => i !== index))}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </Table.Cell>
                          )}
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                  {itens.length === 0 && (
                    <Text p={8} textAlign="center" fontSize="sm" fontWeight="bold" color="fg.muted">
                      Nenhum procedimento registrado. A ficha possui valor zero.
                    </Text>
                  )}
                </Box>

                {!somenteLeitura && (
                  <SimpleGrid
                    as="section"
                    mb={6}
                    columns={{ base: 1, md: 2 }}
                    gap={3}
                    rounded="2xl"
                    borderWidth="1px"
                    borderStyle="dashed"
                    borderColor={{ base: 'brand.300', _dark: 'brand.800' }}
                    bg={{ base: 'brand.50/50', _dark: 'brand.950/30' }}
                    p={4}
                  >
                    <Box>
                      <Text
                        mb={1}
                        fontSize="0.625rem"
                        fontWeight="black"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Adicionar do catálogo
                      </Text>
                      <Flex gap={2}>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...procedimentos
                              .filter((p) => p.ativo).map((p) => ({ value: String(p.id), label: `${p.nome}— ${moeda(Number(p.valor))}` }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((novoProcedimento) ?? '')]} onValueChange={(details) => setNovoProcedimento((details.value[0] ?? ''))} flex="1" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger rounded="xl" borderColor="border.input" bg="bg.surface" fontSize="sm">
                                  <Select.ValueText placeholder="Selecione..." truncate />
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
                        <Button
                          type="button"
                          onClick={adicionarCatalogo}
                          colorPalette="brand"
                          rounded="xl"
                          px={4}
                          aria-label="Adicionar procedimento do catálogo"
                        >
                          <Icon icon="lucide:plus" width={16} height={16} />
                        </Button>
                      </Flex>
                    </Box>

                    <Box>
                      <Text
                        mb={1}
                        fontSize="0.625rem"
                        fontWeight="black"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Procedimento avulso
                      </Text>
                      <Flex gap={2}>
                        <Input
                          value={descricaoAvulsa}
                          onChange={(e) => setDescricaoAvulsa(e.target.value)}
                          placeholder="Descrição do procedimento"
                          {...inputProps}
                        />
                        <Button
                          type="button"
                          onClick={adicionarAvulso}
                          colorPalette="brand"
                          rounded="xl"
                          px={4}
                          aria-label="Adicionar procedimento avulso"
                        >
                          <Icon icon="lucide:plus" width={16} height={16} />
                        </Button>
                      </Flex>
                    </Box>
                  </SimpleGrid>
                )}

                <chakra.label display="block">
                  <Text
                    as="span"
                    mb={1}
                    display="block"
                    fontSize="0.625rem"
                    fontWeight="black"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Observações do faturamento
                  </Text>
                  <Textarea
                    disabled={somenteLeitura}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    rows={2}
                    {...inputProps}
                  />
                </chakra.label>
              </>
            )}

            <Flex as="footer" mt={6} justify="flex-end" gap={3}>
              {somenteLeitura ? (
                <Button
                  type="button"
                  onClick={onClose}
                  colorPalette="slate"
                  rounded="xl"
                  px={6}
                  py={3}
                  h="auto"
                  fontSize="0.625rem"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="widest"
                >
                  Fechar
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={onClose}
                    px={5}
                    py={3}
                    h="auto"
                    fontSize="0.625rem"
                    fontWeight="black"
                    textTransform="uppercase"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={!ficha || salvando}
                    colorPalette="emerald"
                    rounded="xl"
                    px={6}
                    py={3}
                    h="auto"
                    fontSize="0.625rem"
                    fontWeight="black"
                    textTransform="uppercase"
                    letterSpacing="widest"
                  >
                    {salvando ? 'Finalizando...' : 'Finalizar faturamento'}
                  </Button>
                </>
              )}
            </Flex>
          </chakra.form>
        )}
      </Flex>
    </Flex>
  );
}
