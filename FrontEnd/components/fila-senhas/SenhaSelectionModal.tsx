'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import {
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
      // Restaurar guiche do localStorage (configurado na página de gerenciamento)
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
      // Se não tem guiche salvo no localStorage, usar o primeiro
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
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        rounded="3xl"
        boxShadow="2xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Header */}
        <Flex
          px={8}
          py={5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          bg={{ base: 'blue.50', _dark: 'bg.subtle' }}
          flexShrink={0}
        >
          <Flex align="center" gap={4}>
            <Flex p={3} bg="blue.600" rounded="2xl" boxShadow="md" color="white" align="center" justify="center">
              <Icon icon="lucide:hash" width={24} height={24} />
            </Flex>
            <Box>
              <Heading size="lg" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                Senhas Aguardando
              </Heading>
              <Text fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mt={0.5}>
                {senhas.length} senha{senhas.length !== 1 ? 's' : ''} na fila
              </Text>
            </Box>
          </Flex>

          <Flex align="center" gap={4}>
            {/* Seletor de Guichê Global */}
            {guiches.length > 0 && (
              <Flex
                align="center"
                gap={3}
                bg="bg.surface"
                px={4}
                py={2}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Box color="fg.muted" display="flex">
                  <Icon icon="lucide:monitor" width={16} height={16} />
                </Box>
                <Text as="label" fontSize="9px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                  Guichê:
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [...guiches.map((g) => ({ value: String(g.id), label: String(g.nome) }))] });
                  return (
                    <Select.Root collection={_col1} value={String((guicheSelecionado || '') ?? '') !== '' ? [String(guicheSelecionado || '')] : []} onValueChange={(details) => setGuicheSelecionado(Number((details.value[0] ?? '')))} size="sm" variant="ghost" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger bg="transparent" borderWidth="0" fontSize="sm" fontWeight="bold" color="fg.primary" cursor="pointer" pr={6}>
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
              </Flex>
            )}

            <IconButton
              type="button"
              aria-label="Fechar modal"
              variant="ghost"
              size="sm"
              rounded="xl"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.surface' }}
              onClick={onClose}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>
        </Flex>

        {/* Lista de Senhas */}
        <Box flex="1" overflowY="auto" p={6}>
          {loading ? (
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} h={24} w="full" rounded="2xl" />
              ))}
            </SimpleGrid>
          ) : senhas.length === 0 ? (
            <VStack py={24} color="fg.muted" gap={0}>
              <Flex p={4} bg="bg.subtle" rounded="3xl" mb={4} opacity={0.5}>
                <Icon icon="lucide:check-circle-2" width={48} height={48} />
              </Flex>
              <Text fontWeight="black" textTransform="uppercase" letterSpacing="widest" fontSize="sm">
                Nenhuma senha aguardando
              </Text>
              <Text fontSize="xs" color="fg.muted" mt={2}>
                Gere senhas na página de Gerenciamento de Filas
              </Text>
            </VStack>
          ) : (
            <VStack gap={6} align="stretch">
              {/* Senhas Preferenciais */}
              {senhasPreferenciais.length > 0 && (
                <Box>
                  <HStack gap={2} mb={3}>
                    <Box w={2} h={2} rounded="full" bg="amber.500" />
                    <Text fontSize="10px" fontWeight="black" color={{ base: 'amber.600', _dark: 'amber.400' }} textTransform="uppercase" letterSpacing="widest">
                      Preferencial ({senhasPreferenciais.length})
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
                  <HStack gap={2} mb={3}>
                    <Box w={2} h={2} rounded="full" bg="blue.500" />
                    <Text fontSize="10px" fontWeight="black" color={{ base: 'blue.600', _dark: 'blue.400' }} textTransform="uppercase" letterSpacing="widest">
                      Normal ({senhasNormais.length})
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

        {/* Footer */}
        <Flex
          px={8}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            fontSize="10px"
            fontWeight="black"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'transparent' }}
            textTransform="uppercase"
            letterSpacing="widest"
            px={0}
          >
            Fechar e continuar sem senha
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={carregarSenhas}
            px={4}
            py={2}
            h="auto"
            fontSize="10px"
            fontWeight="black"
            color="blue.600"
            _hover={{ color: 'blue.700', bg: { base: 'blue.50', _dark: 'blue.950' } }}
            rounded="xl"
            textTransform="uppercase"
            letterSpacing="widest"
            gap={2}
          >
            <Icon icon="lucide:refresh-cw" width={14} height={14} />
            Atualizar lista
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

// Componente do card de senha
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
  const isSelecionandoGuiche = selecionandoGuichePara === senha.id;
  const isChamando = chamandoId === senha.id;

  return (
    <Box
      position="relative"
      p={4}
      rounded="2xl"
      borderWidth="1px"
      transition="all 0.2s"
      boxShadow="sm"
      _hover={{
        boxShadow: 'md',
        borderColor: isChamada
          ? { base: 'amber.300', _dark: 'amber.700' }
          : { base: 'blue.300', _dark: 'blue.700' },
      }}
      bg={isChamada ? { base: 'amber.50', _dark: 'amber.950' } : 'bg.surface'}
      borderColor={isChamada ? { base: 'amber.200', _dark: 'amber.800' } : 'border.subtle'}
    >
      {/* Indicador lateral */}
      <Box
        position="absolute"
        left={0}
        top={3}
        bottom={3}
        w={1}
        rounded="full"
        bg={
          isChamada
            ? 'amber.400'
            : senha.tipo_senha === 'PREFERENCIAL'
            ? 'amber.500'
            : 'blue.500'
        }
      />

      <Flex align="center" justify="space-between" gap={4} pl={3}>
        {/* Info da senha */}
        <Flex align="center" gap={3} minW={0}>
          <Flex
            flexShrink={0}
            h={11}
            w={11}
            align="center"
            justify="center"
            rounded="xl"
            fontSize="lg"
            fontWeight="black"
            bg={
              senha.tipo_senha === 'PREFERENCIAL'
                ? { base: 'amber.100', _dark: 'amber.950' }
                : { base: 'blue.100', _dark: 'blue.950' }
            }
            color={
              senha.tipo_senha === 'PREFERENCIAL'
                ? { base: 'amber.600', _dark: 'amber.400' }
                : { base: 'blue.600', _dark: 'blue.400' }
            }
          >
            {senha.codigo.split('-')[0]}
          </Flex>
          <Box minW={0}>
            <Text fontSize="xl" fontWeight="black" color="fg.primary" letterSpacing="tight" lineHeight="none" mb={1.5}>
              {senha.codigo}
            </Text>
            <Flex wrap="wrap" align="center" gap={1.5}>
              <Box
                as="span"
                fontSize="7px"
                fontWeight="black"
                px={1.5}
                py={0.5}
                rounded="md"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={senha.tipo_senha === 'PREFERENCIAL' ? 'amber.500' : 'blue.500'}
                color="white"
              >
                {senha.tipo_senha === 'PREFERENCIAL' ? 'PREF' : 'NORM'}
              </Box>
              <Box
                as="span"
                fontSize="7px"
                fontWeight="black"
                px={1.5}
                py={0.5}
                rounded="md"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={
                  senha.tipo === 'EXAME'
                    ? { base: 'purple.100', _dark: 'purple.950' }
                    : 'bg.subtle'
                }
                color={
                  senha.tipo === 'EXAME'
                    ? { base: 'purple.600', _dark: 'purple.400' }
                    : 'fg.muted'
                }
              >
                {senha.tipo === 'EXAME' ? 'EXAME' : 'CONSULTA'}
              </Box>
              {isChamada && (
                <Box
                  as="span"
                  fontSize="7px"
                  fontWeight="black"
                  px={1.5}
                  py={0.5}
                  rounded="md"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  bg="amber.500"
                  color="white"
                  animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                >
                  CHAMADA
                </Box>
              )}
              <Flex as="span" fontSize="9px" fontWeight="bold" color="fg.muted" align="center" gap={0.5}>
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
            <HStack gap={2}>
              {(() => {
                const _col2 = createListCollection({ items: [...guiches.map((g) => ({ value: String(g.id), label: String(g.nome) }))] });
                return (
                  <Select.Root collection={_col2} value={String((guicheSelecionado || '') ?? '') !== '' ? [String(guicheSelecionado || '')] : []} onValueChange={(details) => onChangeGuiche(Number((details.value[0] ?? '')))} size="xs" w="120px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger bg="bg.surface" borderWidth="1px" borderColor="border.input" rounded="lg" fontSize="xs" fontWeight="bold" color="fg.primary">
                        <Select.ValueText placeholder='Selecione...' truncate />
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
              <IconButton
                type="button"
                aria-label="Confirmar guichê"
                size="sm"
                rounded="lg"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                onClick={() => onConfirmarGuiche(senha)}
              >
                <Icon icon="lucide:check" width={16} height={16} />
              </IconButton>
              <IconButton
                type="button"
                aria-label="Cancelar"
                size="sm"
                rounded="lg"
                bg="bg.muted"
                color="fg.muted"
                onClick={() => onSelecionandoGuiche(null)}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </HStack>
          ) : (
            <IconButton
              type="button"
              aria-label={isChamada ? 'Re-chamar senha' : 'Chamar senha'}
              title={isChamada ? 'Re-chamar senha' : 'Chamar senha'}
              onClick={() => onChamar(senha)}
              disabled={isChamando}
              p={3}
              h="auto"
              w="auto"
              rounded="xl"
              borderWidth="1px"
              boxShadow="md"
              color="white"
              bg={isChamada ? 'amber.500' : 'blue.600'}
              borderColor={isChamada ? 'amber.600' : 'blue.700'}
              _hover={{ bg: isChamada ? 'amber.600' : 'blue.700' }}
            >
              {isChamando ? (
                <Spinner size="sm" />
              ) : (
                <Icon icon={isChamada ? 'lucide:refresh-cw' : 'lucide:bell'} width={20} height={20} />
              )}
            </IconButton>
          )}
        </Box>
      </Flex>
    </Box>
  );
}
