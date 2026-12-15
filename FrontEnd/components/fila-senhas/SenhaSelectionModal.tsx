'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  SimpleGrid,
  VStack,
  HStack,
  Skeleton,
  Spinner,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { filaSenhaService } from '@/services/filaSenhaService';
import { guicheService } from '@/services/guicheService';
import { FilaSenha } from '@/types/assistencial/filaSenha';
import { Guiche } from '@/types/assistencial/guiche';
import toast from 'react-hot-toast';

interface SenhaSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSenhaCalled: (senha: FilaSenha) => void;
}

export function SenhaSelectionModal({ isOpen, onClose, onSenhaCalled }: SenhaSelectionModalProps) {
  const [senhas, setSenhas] = useState<FilaSenha[]>([]);
  const [loading, setLoading] = useState(false);
  const [guiches, setGuiches] = useState<Guiche[]>([]);
  const [guicheSelecionado, setGuicheSelecionado] = useState<number | null>(null);
  const [chamandoId, setChamandoId] = useState<number | null>(null);
  const [selecionandoGuichePara, setSelecionandoGuichePara] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      carregarSenhas();
      carregarGuiches();
      setSelecionandoGuichePara(null);
      const salvo = localStorage.getItem('guiche_selecionado_id');
      if (salvo) setGuicheSelecionado(Number(salvo));
    }
  }, [isOpen]);

  async function carregarSenhas() {
    setLoading(true);
    try {
      const dados = await filaSenhaService.listar();
      setSenhas(dados);
    } catch {
      toast.error('Erro ao carregar senhas.');
    } finally {
      setLoading(false);
    }
  }

  async function carregarGuiches() {
    try {
      const dados = await guicheService.listar(true);
      setGuiches(dados);
      const salvo = localStorage.getItem('guiche_selecionado_id');
      if (!salvo && dados.length > 0 && !guicheSelecionado) {
        setGuicheSelecionado(dados[0].id);
      }
    } catch {
      // Silencioso
    }
  }

  async function handleChamar(senha: FilaSenha) {
    if (!guicheSelecionado) {
      setSelecionandoGuichePara(senha.id);
      return;
    }

    setChamandoId(senha.id);
    try {
      const guicheNome = guiches.find((g) => g.id === guicheSelecionado)?.nome || 'Guichê';
      const senhaChamada = await filaSenhaService.chamar(senha.id, { guiche_id: guicheSelecionado });

      const chamada = {
        id: Math.random().toString(36).substring(2, 9),
        senha: senha.codigo,
        local: guicheNome,
        tipo: 'SENHA',
        horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      };
      localStorage.setItem('ultima_chamada_ficha', JSON.stringify(chamada));
      window.dispatchEvent(new CustomEvent('senha-chamada', { detail: chamada }));

      toast.success(`Senha ${senha.codigo} chamada!`);
      onSenhaCalled(senhaChamada);
    } catch (error: unknown) {
      const message =
        error instanceof Error && 'response' in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : 'Erro ao chamar senha.';
      toast.error(message || 'Erro ao chamar senha.');
    } finally {
      setChamandoId(null);
    }
  }

  function handleConfirmarGuiche(senha: FilaSenha) {
    if (!guicheSelecionado) {
      toast.error('Selecione um guichê.');
      return;
    }
    setSelecionandoGuichePara(null);
    handleChamar(senha);
  }

  if (!isOpen) return null;

  const senhasNormais = senhas.filter((s) => s.tipo_senha === 'NORMAL');
  const senhasPreferenciais = senhas.filter((s) => s.tipo_senha === 'PREFERENCIAL');

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={50}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Flex
        bg="bg.surface"
        rounded="md"
        shadow="xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          gap={4}
          flexShrink={0}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              FILA DE ATENDIMENTO • GUICHÊ
            </Text>
            <HStack gap={2.5} align="baseline" mt={0.5} flexWrap="wrap">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Senhas Aguardando
              </Heading>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                fontVariantNumeric="tabular-nums"
                bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              >
                {senhas.length} NA FILA
              </Badge>
            </HStack>
          </Box>

          <Flex align="center" gap={3}>
            {/* Seletor de Guichê Global */}
            {guiches.length > 0 && (
              <Flex
                align="center"
                gap={2}
                bg="bg.subtle"
                px={3}
                h="36px"
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="flex">
                  <Icon icon="lucide:monitor" width={14} height={14} />
                </Box>
                <Text
                  as="label"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                >
                  Guichê:
                </Text>
                {(() => {
                  const _col1 = createListCollection({
                    items: guiches.map((g) => ({ value: String(g.id), label: String(g.nome) })),
                  });
                  return (
                    <Select.Root
                      collection={_col1}
                      value={String(guicheSelecionado || '') !== '' ? [String(guicheSelecionado || '')] : []}
                      onValueChange={(details) => setGuicheSelecionado(Number(details.value[0] ?? ''))}
                      size="sm"
                      variant="ghost"
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger bg="transparent" borderWidth="0" fontSize="xs" fontWeight="700" color="fg.primary" cursor="pointer" pr={6}>
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
              </Flex>
            )}

            <IconButton
              type="button"
              aria-label="Fechar modal"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              minW="30px"
              rounded="sm"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
              onClick={onClose}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>
        </Flex>

        {/* Lista de Senhas */}
        <Box flex="1" minH={0} overflowY="auto" px={6} py={5} className="custom-scrollbar">
          {loading ? (
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} h={20} w="full" rounded="sm" />
              ))}
            </SimpleGrid>
          ) : senhas.length === 0 ? (
            <VStack py={16} color="fg.muted" gap={2}>
              <Flex w={12} h={12} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm" align="center" justify="center">
                <Icon icon="lucide:check-circle-2" width={24} height={24} />
              </Flex>
              <Text fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" fontSize="xs" color="fg.primary">
                Nenhuma senha aguardando
              </Text>
              <Text fontSize="xs" color="fg.muted">
                Gere senhas pelo botão &ldquo;Gerar Senha&rdquo; ou no Gerenciamento de Filas
              </Text>
            </VStack>
          ) : (
            <VStack gap={5} align="stretch">
              {/* Senhas Preferenciais */}
              {senhasPreferenciais.length > 0 && (
                <Box>
                  <HStack gap={2} mb={2.5}>
                    <Box w="6px" h="6px" rounded="full" bg={{ base: 'amber.600', _dark: 'amber.400' }} />
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={{ base: 'amber.700', _dark: 'amber.400' }}
                      textTransform="uppercase"
                      letterSpacing="0.12em"
                      fontVariantNumeric="tabular-nums"
                    >
                      01 / Preferencial ({senhasPreferenciais.length})
                    </Text>
                  </HStack>
                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                    {senhasPreferenciais.map((senha) => (
                      <SenhaCard
                        key={senha.id}
                        senha={senha}
                        guiches={guiches}
                        guicheSelecionado={guicheSelecionado}
                        chamandoId={chamandoId}
                        selecionandoGuichePara={selecionandoGuichePara}
                        onChamar={handleChamar}
                        onConfirmarGuiche={handleConfirmarGuiche}
                        onSelecionandoGuiche={setSelecionandoGuichePara}
                        onChangeGuiche={setGuicheSelecionado}
                      />
                    ))}
                  </SimpleGrid>
                </Box>
              )}

              {/* Senhas Normais */}
              {senhasNormais.length > 0 && (
                <Box>
                  <HStack gap={2} mb={2.5}>
                    <Box w="6px" h="6px" rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      textTransform="uppercase"
                      letterSpacing="0.12em"
                      fontVariantNumeric="tabular-nums"
                    >
                      {senhasPreferenciais.length > 0 ? '02' : '01'} / Normal ({senhasNormais.length})
                    </Text>
                  </HStack>
                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                    {senhasNormais.map((senha) => (
                      <SenhaCard
                        key={senha.id}
                        senha={senha}
                        guiches={guiches}
                        guicheSelecionado={guicheSelecionado}
                        chamandoId={chamandoId}
                        selecionandoGuichePara={selecionandoGuichePara}
                        onChamar={handleChamar}
                        onConfirmarGuiche={handleConfirmarGuiche}
                        onSelecionandoGuiche={setSelecionandoGuichePara}
                        onChangeGuiche={setGuicheSelecionado}
                      />
                    ))}
                  </SimpleGrid>
                </Box>
              )}
            </VStack>
          )}
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="36px"
            px={3.5}
            rounded="sm"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
            onClick={onClose}
          >
            Continuar sem senha
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="36px"
            px={3.5}
            rounded="sm"
            borderColor={{ base: 'brand.300', _dark: 'brand.700' }}
            bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
            fontSize="xs"
            fontWeight="semibold"
            color={{ base: 'brand.700', _dark: 'brand.300' }}
            _hover={{ bg: { base: 'brand.100', _dark: 'brand.900/60' } }}
            onClick={carregarSenhas}
          >
            <Icon icon="lucide:refresh-cw" width={14} height={14} />
            Atualizar lista
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

interface SenhaCardProps {
  senha: FilaSenha;
  guiches: Guiche[];
  guicheSelecionado: number | null;
  chamandoId: number | null;
  selecionandoGuichePara: number | null;
  onChamar: (senha: FilaSenha) => void;
  onConfirmarGuiche: (senha: FilaSenha) => void;
  onSelecionandoGuiche: (id: number | null) => void;
  onChangeGuiche: (id: number) => void;
}

function SenhaCard({
  senha,
  guiches,
  guicheSelecionado,
  chamandoId,
  selecionandoGuichePara,
  onChamar,
  onConfirmarGuiche,
  onSelecionandoGuiche,
  onChangeGuiche,
}: SenhaCardProps) {
  const isChamada = senha.status === 'CHAMADA';
  const isPreferencial = senha.tipo_senha === 'PREFERENCIAL';
  const isSelecionandoGuiche = selecionandoGuichePara === senha.id;
  const isChamando = chamandoId === senha.id;

  return (
    <Box
      position="relative"
      p={3.5}
      rounded="sm"
      borderWidth="1px"
      borderLeftWidth="3px"
      borderColor={isChamada ? { base: 'amber.300', _dark: 'amber.700' } : 'border.subtle'}
      borderLeftColor={
        isChamada || isPreferencial
          ? { base: 'amber.600', _dark: 'amber.400' }
          : { base: 'brand.600', _dark: 'brand.400' }
      }
      bg={isChamada ? { base: 'amber.50/70', _dark: 'amber.950/35' } : 'bg.surface'}
      transition="border-color 0.15s"
      _hover={{ borderColor: 'border.strong' }}
    >
      <Flex align="center" justify="space-between" gap={3}>
        {/* Info da senha */}
        <Flex align="center" gap={3} minW={0}>
          <Flex
            flexShrink={0}
            h="40px"
            w="40px"
            align="center"
            justify="center"
            rounded="sm"
            fontFamily="mono"
            fontSize="sm"
            fontWeight="700"
            borderWidth="1px"
            bg={
              isPreferencial
                ? { base: 'amber.50', _dark: 'amber.950/50' }
                : { base: 'brand.50', _dark: 'brand.950/50' }
            }
            borderColor={
              isPreferencial
                ? { base: 'amber.200', _dark: 'amber.800' }
                : { base: 'brand.200', _dark: 'brand.800' }
            }
            color={
              isPreferencial
                ? { base: 'amber.700', _dark: 'amber.300' }
                : { base: 'brand.700', _dark: 'brand.300' }
            }
          >
            {senha.codigo.split('-')[0]}
          </Flex>
          <Box minW={0}>
            <Text
              fontSize="lg"
              fontFamily="mono"
              fontWeight="700"
              fontVariantNumeric="tabular-nums"
              color="fg.primary"
              letterSpacing="-0.02em"
              lineHeight={1.1}
              mb={1}
            >
              {senha.codigo}
            </Text>
            <Flex wrap="wrap" align="center" gap={1.5}>
              <Badge
                px={1.5}
                py={0}
                rounded="sm"
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                textTransform="uppercase"
                bg={isPreferencial ? { base: 'amber.600', _dark: 'amber.500' } : { base: 'brand.600', _dark: 'brand.500' }}
                color="white"
              >
                {isPreferencial ? 'PREF' : 'NORM'}
              </Badge>
              <Badge
                px={1.5}
                py={0}
                rounded="sm"
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                textTransform="uppercase"
                bg="bg.subtle"
                color="fg.secondary"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                {senha.tipo === 'EXAME' ? 'EXAME' : 'CONSULTA'}
              </Badge>
              {isChamada && (
                <Badge
                  px={1.5}
                  py={0}
                  rounded="sm"
                  fontFamily="mono"
                  fontSize="9px"
                  fontWeight="700"
                  textTransform="uppercase"
                  bg={{ base: 'amber.600', _dark: 'amber.500' }}
                  color="white"
                >
                  CHAMADA
                </Badge>
              )}
              <Flex
                as="span"
                fontSize="10px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                color="fg.muted"
                align="center"
                gap={1}
              >
                <Icon icon="lucide:clock" width={10} height={10} />
                {new Date(senha.criado_em).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Flex>
            </Flex>
          </Box>
        </Flex>

        {/* Ação */}
        <Box flexShrink={0}>
          {isSelecionandoGuiche ? (
            <HStack gap={1.5}>
              {(() => {
                const _col2 = createListCollection({
                  items: guiches.map((g) => ({ value: String(g.id), label: String(g.nome) })),
                });
                return (
                  <Select.Root
                    collection={_col2}
                    value={String(guicheSelecionado || '') !== '' ? [String(guicheSelecionado || '')] : []}
                    onValueChange={(details) => onChangeGuiche(Number(details.value[0] ?? ''))}
                    size="xs"
                    w="120px"
                    positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                  >
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger h="32px" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" fontSize="xs" fontWeight="semibold" color="fg.primary">
                        <Select.ValueText placeholder="Selecione..." truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                          {_col2.items.map((item) => (
                            <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
              <IconButton
                type="button"
                aria-label="Confirmar guichê"
                size="xs"
                h="32px"
                w="32px"
                rounded="sm"
                bg={{ base: 'brand.600', _dark: 'brand.500' }}
                _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                color="white"
                onClick={() => onConfirmarGuiche(senha)}
              >
                <Icon icon="lucide:check" width={14} height={14} />
              </IconButton>
              <IconButton
                type="button"
                aria-label="Cancelar"
                size="xs"
                h="32px"
                w="32px"
                rounded="sm"
                variant="outline"
                borderColor="border.subtle"
                color="fg.muted"
                onClick={() => onSelecionandoGuiche(null)}
              >
                <Icon icon="lucide:x" width={14} height={14} />
              </IconButton>
            </HStack>
          ) : (
            <Button
              type="button"
              size="xs"
              h="34px"
              px={3}
              rounded="sm"
              disabled={isChamando}
              color="white"
              bg={isChamada ? { base: 'amber.600', _dark: 'amber.500' } : { base: 'brand.600', _dark: 'brand.500' }}
              _hover={{
                bg: isChamada ? { base: 'amber.700', _dark: 'amber.400' } : { base: 'brand.700', _dark: 'brand.400' },
              }}
              fontWeight="semibold"
              cursor="pointer"
              onClick={() => onChamar(senha)}
            >
              {isChamando ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon={isChamada ? 'lucide:refresh-cw' : 'lucide:bell'} width={14} height={14} />
              )}
              {isChamada ? 'Re-chamar' : 'Chamar'}
            </Button>
          )}
        </Box>
      </Flex>
    </Box>
  );
}
