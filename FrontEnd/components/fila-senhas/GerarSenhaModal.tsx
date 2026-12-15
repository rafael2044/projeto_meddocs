'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Separator,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { filaSenhaService } from '@/services/filaSenhaService';
import { guicheService } from '@/services/guicheService';
import {
  FilaSenha,
  TipoSenha,
  TipoSenhaPrioridade,
} from '@/types/assistencial/filaSenha';
import { Guiche } from '@/types/assistencial/guiche';
import { SenhaPrintModal } from '@/components/fila-senhas/SenhaPrintModal';
import { GuicheManagementModal } from '@/components/guiches/GuicheManagementModal';
import { Can } from '@/components/Can';
import { getApiErrorMessage } from '@/utils/apiError';

interface GerarSenhaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSenhaGerada?: (senha: FilaSenha) => void;
}

const GUICHE_ID_KEY = 'guiche_selecionado_id';
const GUICHE_FIXADO_KEY = 'estacao_meddocs_guiche_fixado';

export function GerarSenhaModal({
  isOpen,
  onClose,
  onSenhaGerada,
}: GerarSenhaModalProps) {
  const [tipoSenha, setTipoSenha] = useState<TipoSenha>(TipoSenha.ATENDIMENTO);
  const [gerandoPrioridade, setGerandoPrioridade] = useState<TipoSenhaPrioridade | null>(null);
  const [ultimaSenha, setUltimaSenha] = useState<FilaSenha | null>(null);
  const [senhaParaImprimir, setSenhaParaImprimir] = useState<FilaSenha | null>(null);

  const [guiches, setGuiches] = useState<Guiche[]>([]);
  const [guicheSelecionadoId, setGuicheSelecionadoId] = useState<string>('');
  const [guicheFixado, setGuicheFixado] = useState(false);
  const [isGuicheManageOpen, setIsGuicheManageOpen] = useState(false);

  const carregarGuiches = useCallback(async () => {
    try {
      const dados = await guicheService.listar(true);
      setGuiches(dados);

      const salvoId = localStorage.getItem(GUICHE_ID_KEY);
      const salvoFixado = localStorage.getItem(GUICHE_FIXADO_KEY) === 'true';

      if (salvoId && dados.some((g) => String(g.id) === salvoId)) {
        setGuicheSelecionadoId(salvoId);
        setGuicheFixado(salvoFixado);
      } else if (dados.length > 0) {
        setGuicheSelecionadoId(String(dados[0].id));
        setGuicheFixado(false);
      } else {
        setGuicheSelecionadoId('');
        setGuicheFixado(false);
      }
    } catch {
      // Silencioso caso o usuário não tenha permissão de listar guichês
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      carregarGuiches();
    }
  }, [isOpen, carregarGuiches]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !senhaParaImprimir && !isGuicheManageOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, senhaParaImprimir, isGuicheManageOpen]);

  if (!isOpen) return null;

  const handleSelectGuiche = (novoId: string) => {
    setGuicheSelecionadoId(novoId);
    if (novoId) {
      localStorage.setItem(GUICHE_ID_KEY, novoId);
      window.dispatchEvent(new CustomEvent('guiche-estacao-atualizado', { detail: { id: Number(novoId) } }));
    } else {
      localStorage.removeItem(GUICHE_ID_KEY);
      localStorage.removeItem(GUICHE_FIXADO_KEY);
      setGuicheFixado(false);
    }
  };

  const handleToggleFixarGuiche = () => {
    const guiche = guiches.find((g) => String(g.id) === guicheSelecionadoId);
    if (!guiche) {
      toast.error('Selecione um guichê antes de fixar neste computador.');
      return;
    }
    const proximo = !guicheFixado;
    setGuicheFixado(proximo);
    localStorage.setItem(GUICHE_ID_KEY, String(guiche.id));
    localStorage.setItem(GUICHE_FIXADO_KEY, String(proximo));
    window.dispatchEvent(new CustomEvent('guiche-estacao-atualizado', { detail: { id: guiche.id } }));

    if (proximo) {
      toast.success(`"${guiche.nome}" fixado neste PC (mantido mesmo após logout).`);
    } else {
      toast('Guichê desfixado. Agora você pode alterar o guichê deste PC.');
    }
  };

  const handleGerarSenha = async (prioridade: TipoSenhaPrioridade) => {
    try {
      setGerandoPrioridade(prioridade);
      const nova = await filaSenhaService.criar({
        tipo: tipoSenha,
        tipo_senha: prioridade,
      });
      setUltimaSenha(nova);
      setSenhaParaImprimir(nova);
      onSenhaGerada?.(nova);
      const label = tipoSenha === TipoSenha.EXAME ? 'Exame' : 'Consulta';
      toast.success(`Senha ${nova.codigo} (${label}) gerada!`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao gerar senha.'));
    } finally {
      setGerandoPrioridade(null);
    }
  };

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={70}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        onClick={onClose}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="lg"
          maxH="90vh"
          overflow="hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho Editorial */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="flex-start"
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <Box>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                ESTAÇÃO &amp; SENHAS • RECEPÇÃO
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                mt={0.5}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Gerar Senha &amp; Guichê
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Emissão rápida de senhas e configuração do guichê desta estação
              </Text>
            </Box>

            <IconButton
              type="button"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              minW="30px"
              aria-label="Fechar"
              onClick={onClose}
              rounded="sm"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Corpo */}
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5} className="custom-scrollbar">
            <Stack gap={5}>
              {/* 01 / Tipo de Atendimento */}
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={2}
                >
                  01 / Tipo de Atendimento
                </Text>
                <SimpleGrid columns={2} gap={2} bg="bg.subtle" p={1} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                  <chakra.button
                    type="button"
                    onClick={() => setTipoSenha(TipoSenha.ATENDIMENTO)}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={2}
                    h="36px"
                    px={3}
                    rounded="sm"
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={tipoSenha === TipoSenha.ATENDIMENTO ? { base: 'brand.600', _dark: 'brand.500' } : 'transparent'}
                    color={tipoSenha === TipoSenha.ATENDIMENTO ? 'white' : 'fg.secondary'}
                    _hover={tipoSenha === TipoSenha.ATENDIMENTO ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
                  >
                    <Icon icon="lucide:stethoscope" width={15} height={15} />
                    Consulta
                  </chakra.button>

                  <chakra.button
                    type="button"
                    onClick={() => setTipoSenha(TipoSenha.EXAME)}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={2}
                    h="36px"
                    px={3}
                    rounded="sm"
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={tipoSenha === TipoSenha.EXAME ? { base: 'brand.600', _dark: 'brand.500' } : 'transparent'}
                    color={tipoSenha === TipoSenha.EXAME ? 'white' : 'fg.secondary'}
                    _hover={tipoSenha === TipoSenha.EXAME ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
                  >
                    <Icon icon="lucide:flask-conical" width={15} height={15} />
                    Exame
                  </chakra.button>
                </SimpleGrid>
              </Box>

              {/* 02 / Prioridade */}
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={2}
                >
                  02 / Prioridade (gerar e imprimir)
                </Text>
                <SimpleGrid columns={2} gap={3}>
                  <Button
                    type="button"
                    onClick={() => handleGerarSenha(TipoSenhaPrioridade.NORMAL)}
                    disabled={gerandoPrioridade !== null}
                    h="auto"
                    py={4}
                    px={4}
                    rounded="sm"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    color="white"
                    display="flex"
                    flexDirection="column"
                    gap={1}
                  >
                    <HStack gap={2}>
                      {gerandoPrioridade === TipoSenhaPrioridade.NORMAL ? (
                        <Spinner size="xs" color="white" />
                      ) : (
                        <Icon icon="lucide:user" width={16} height={16} />
                      )}
                      <Text fontSize="sm" fontWeight="bold">
                        Normal
                      </Text>
                    </HStack>
                    <Text fontSize="11px" opacity={0.85} fontWeight="normal">
                      {tipoSenha === TipoSenha.EXAME ? 'Exame Normal' : 'Consulta Normal'}
                    </Text>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => handleGerarSenha(TipoSenhaPrioridade.PREFERENCIAL)}
                    disabled={gerandoPrioridade !== null}
                    h="auto"
                    py={4}
                    px={4}
                    rounded="sm"
                    bg={{ base: 'amber.600', _dark: 'amber.500' }}
                    _hover={{ bg: { base: 'amber.700', _dark: 'amber.400' } }}
                    color="white"
                    display="flex"
                    flexDirection="column"
                    gap={1}
                  >
                    <HStack gap={2}>
                      {gerandoPrioridade === TipoSenhaPrioridade.PREFERENCIAL ? (
                        <Spinner size="xs" color="white" />
                      ) : (
                        <Icon icon="lucide:star" width={16} height={16} />
                      )}
                      <Text fontSize="sm" fontWeight="bold">
                        Preferencial
                      </Text>
                    </HStack>
                    <Text fontSize="11px" opacity={0.9} fontWeight="normal">
                      {tipoSenha === TipoSenha.EXAME ? 'Exame Prioritário' : 'Consulta Prioritária'}
                    </Text>
                  </Button>
                </SimpleGrid>
              </Box>

              {/* Última senha gerada */}
              {ultimaSenha && (
                <Flex
                  align="center"
                  justify="space-between"
                  p={3.5}
                  rounded="sm"
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                >
                  <HStack gap={3}>
                    <Badge
                      px={2.5}
                      py={1}
                      rounded="sm"
                      fontFamily="mono"
                      fontSize="sm"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      bg={{ base: 'emerald.600', _dark: 'emerald.500' }}
                      color="white"
                    >
                      {ultimaSenha.codigo}
                    </Badge>
                    <Box>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        Última senha gerada
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        {ultimaSenha.tipo === TipoSenha.EXAME ? 'Exame' : 'Consulta'} •{' '}
                        {ultimaSenha.tipo_senha === TipoSenhaPrioridade.PREFERENCIAL ? 'Preferencial' : 'Normal'}
                      </Text>
                    </Box>
                  </HStack>
                  <Button
                    type="button"
                    size="xs"
                    h="30px"
                    variant="outline"
                    onClick={() => setSenhaParaImprimir(ultimaSenha)}
                    rounded="sm"
                    borderColor={{ base: 'emerald.400', _dark: 'emerald.700' }}
                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                    gap={1.5}
                  >
                    <Icon icon="lucide:printer" width={13} height={13} />
                    Reimprimir
                  </Button>
                </Flex>
              )}

              <Separator borderColor="border.subtle" />

              {/* 03 / Guichê fixo desta máquina */}
              <Box>
                <Flex align="center" justify="space-between" mb={2}>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    03 / Guichê desta máquina
                  </Text>
                  {guicheFixado && (
                    <Badge
                      rounded="sm"
                      px={2}
                      py={0.5}
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                      color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                    >
                      Fixado neste PC
                    </Badge>
                  )}
                </Flex>

                <Flex align="center" gap={2}>
                  <Box position="relative" flex={1}>
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color={guicheFixado ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}
                      zIndex={1}
                    >
                      <Icon icon={guicheFixado ? 'lucide:pin' : 'lucide:monitor'} width={15} height={15} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({
                        items:
                          guiches.length === 0
                            ? [{ value: '', label: 'Nenhum guichê cadastrado' }]
                            : [
                                { value: '', label: 'Selecione o guichê...' },
                                ...guiches.map((g) => ({ value: String(g.id), label: String(g.nome) })),
                              ],
                      });
                      return (
                        <Select.Root
                          collection={_col1}
                          value={[String(guicheSelecionadoId ?? '')]}
                          onValueChange={(details) => handleSelectGuiche(details.value[0] ?? '')}
                          disabled={guicheFixado || guiches.length === 0}
                          size="sm"
                          positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger
                              pl={9}
                              pr={8}
                              h="38px"
                              rounded="sm"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg={guicheFixado ? { base: 'emerald.50', _dark: 'emerald.950/35' } : 'bg.surface'}
                              color="fg.primary"
                              borderColor={guicheFixado ? { base: 'emerald.400', _dark: 'emerald.700' } : 'border.subtle'}
                            >
                              <Select.ValueText placeholder="Selecione o guichê..." truncate />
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
                  </Box>

                  <IconButton
                    type="button"
                    size="sm"
                    h="38px"
                    w="38px"
                    minW="38px"
                    rounded="sm"
                    variant={guicheFixado ? 'solid' : 'outline'}
                    bg={guicheFixado ? { base: 'emerald.600', _dark: 'emerald.500' } : 'bg.surface'}
                    color={guicheFixado ? 'white' : 'fg.muted'}
                    borderColor={guicheFixado ? { base: 'emerald.600', _dark: 'emerald.500' } : 'border.subtle'}
                    _hover={{
                      bg: guicheFixado ? { base: 'emerald.700', _dark: 'emerald.400' } : 'bg.subtle',
                      color: guicheFixado ? 'white' : 'fg.primary',
                    }}
                    onClick={handleToggleFixarGuiche}
                    disabled={!guicheSelecionadoId}
                    aria-label={guicheFixado ? 'Desfixar guichê deste PC' : 'Fixar guichê neste PC'}
                    title={
                      guicheFixado
                        ? 'Fixado neste PC (mantido após logout). Clique para desfixar.'
                        : 'Fixar este guichê neste PC'
                    }
                  >
                    <Icon icon={guicheFixado ? 'lucide:pin-off' : 'lucide:pin'} width={15} height={15} />
                  </IconButton>

                  <Can permission="guiche:criar">
                    <IconButton
                      type="button"
                      size="sm"
                      h="38px"
                      w="38px"
                      minW="38px"
                      rounded="sm"
                      variant="outline"
                      bg="bg.surface"
                      color="fg.muted"
                      borderColor="border.subtle"
                      _hover={{ bg: 'bg.subtle', color: 'fg.primary', borderColor: 'border.strong' }}
                      onClick={() => setIsGuicheManageOpen(true)}
                      aria-label="Gerenciar guichês"
                      title="Cadastrar / Gerenciar Guichês"
                    >
                      <Icon icon="lucide:settings" width={15} height={15} />
                    </IconButton>
                  </Can>
                </Flex>
                <Text fontSize="11px" color="fg.muted" mt={1.5}>
                  Ao fixar, o guichê permanece salvo neste computador mesmo após trocar de usuário.
                </Text>
              </Box>
            </Stack>
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            flexShrink={0}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
              onClick={onClose}
            >
              Fechar
            </Button>
          </Flex>
        </Flex>
      </Flex>

      {senhaParaImprimir && (
        <SenhaPrintModal
          senha={senhaParaImprimir}
          isOpen={!!senhaParaImprimir}
          onClose={() => setSenhaParaImprimir(null)}
        />
      )}

      <GuicheManagementModal
        isOpen={isGuicheManageOpen}
        onClose={() => {
          setIsGuicheManageOpen(false);
          carregarGuiches();
        }}
      />
    </>
  );
}
