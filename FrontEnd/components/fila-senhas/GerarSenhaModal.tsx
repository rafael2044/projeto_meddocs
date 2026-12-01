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
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
        onClick={onClose}
      >
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="lg"
          overflow="hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="space-between"
            bg="bg.subtle"
          >
            <HStack gap={3}>
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
              >
                <Icon icon="lucide:ticket" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                  Gerar Senha &amp; Guichê
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  Emissão rápida de senhas e configuração do guichê desta estação
                </Text>
              </Box>
            </HStack>

            <IconButton
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Fechar"
              onClick={onClose}
              rounded="xl"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            >
              <Icon icon="lucide:x" width={18} height={18} />
            </IconButton>
          </Flex>

          {/* Corpo */}
          <Stack p={6} gap={5}>
            {/* Seletor de Tipo (Consulta / Exame) */}
            <Box>
              <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                1. Tipo de Atendimento
              </Text>
              <SimpleGrid columns={2} gap={2.5} bg="bg.subtle" p={1.5} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                <chakra.button
                  type="button"
                  onClick={() => setTipoSenha(TipoSenha.ATENDIMENTO)}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  gap={2}
                  py={2.5}
                  px={3}
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="bold"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={tipoSenha === TipoSenha.ATENDIMENTO ? 'blue.600' : 'transparent'}
                  color={tipoSenha === TipoSenha.ATENDIMENTO ? 'white' : 'fg.secondary'}
                  shadow={tipoSenha === TipoSenha.ATENDIMENTO ? 'xs' : 'none'}
                  _hover={tipoSenha === TipoSenha.ATENDIMENTO ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
                >
                  <Icon icon="lucide:stethoscope" width={16} height={16} />
                  Consulta
                </chakra.button>

                <chakra.button
                  type="button"
                  onClick={() => setTipoSenha(TipoSenha.EXAME)}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  gap={2}
                  py={2.5}
                  px={3}
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="bold"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={tipoSenha === TipoSenha.EXAME ? 'purple.600' : 'transparent'}
                  color={tipoSenha === TipoSenha.EXAME ? 'white' : 'fg.secondary'}
                  shadow={tipoSenha === TipoSenha.EXAME ? 'xs' : 'none'}
                  _hover={tipoSenha === TipoSenha.EXAME ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
                >
                  <Icon icon="lucide:flask-conical" width={16} height={16} />
                  Exame
                </chakra.button>
              </SimpleGrid>
            </Box>

            {/* Botões Normal / Preferencial */}
            <Box>
              <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                2. Prioridade (clique para gerar e imprimir)
              </Text>
              <SimpleGrid columns={2} gap={3}>
                <Button
                  type="button"
                  onClick={() => handleGerarSenha(TipoSenhaPrioridade.NORMAL)}
                  disabled={gerandoPrioridade !== null}
                  h="auto"
                  py={4}
                  px={4}
                  rounded="xl"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  shadow="sm"
                  display="flex"
                  flexDirection="column"
                  gap={1}
                >
                  <HStack gap={2}>
                    {gerandoPrioridade === TipoSenhaPrioridade.NORMAL ? (
                      <Spinner size="xs" color="white" />
                    ) : (
                      <Icon icon="lucide:user" width={18} height={18} />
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
                  rounded="xl"
                  bg="amber.500"
                  _hover={{ bg: 'amber.600' }}
                  color="white"
                  shadow="sm"
                  display="flex"
                  flexDirection="column"
                  gap={1}
                >
                  <HStack gap={2}>
                    {gerandoPrioridade === TipoSenhaPrioridade.PREFERENCIAL ? (
                      <Spinner size="xs" color="white" />
                    ) : (
                      <Icon icon="lucide:star" width={18} height={18} />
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

            {/* Última senha gerada nesta sessão */}
            {ultimaSenha && (
              <Flex
                align="center"
                justify="space-between"
                p={3.5}
                rounded="xl"
                bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.5)' }}
              >
                <HStack gap={3}>
                  <Badge
                    colorPalette="emerald"
                    variant="solid"
                    fontSize="sm"
                    fontWeight="black"
                    px={3}
                    py={1}
                    rounded="lg"
                    fontFamily="mono"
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
                  variant="outline"
                  onClick={() => setSenhaParaImprimir(ultimaSenha)}
                  rounded="lg"
                  borderColor="emerald.500"
                  color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  gap={1.5}
                >
                  <Icon icon="lucide:printer" width={14} height={14} />
                  Reimprimir
                </Button>
              </Flex>
            )}

            <Separator borderColor="border.subtle" />

            {/* Guichê fixo desta máquina */}
            <Box>
              <Flex align="center" justify="space-between" mb={2}>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Guichê atual desta máquina
                </Text>
                {guicheFixado && (
                  <Badge colorPalette="emerald" variant="subtle" rounded="full" px={2} py={0.5} fontSize="10px">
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
                    color={guicheFixado ? 'emerald.600' : 'fg.muted'}
                    _dark={{ color: guicheFixado ? 'emerald.400' : 'fg.muted' }}
                    zIndex={1}
                  >
                    <Icon icon={guicheFixado ? 'lucide:pin' : 'lucide:monitor'} width={15} height={15} />
                  </Box>
                  {(() => {
                    const _col1 = createListCollection({ items: [...(guiches.length === 0 ? [{ value: '', label: "Nenhum guichê cadastrado" }] : [{ value: '', label: "Selecione o guichê..." }, ...guiches.map((g) => ({ value: String(g.id), label: String(g.nome) }))])] });
                    return (
                      <Select.Root collection={_col1} value={[String((guicheSelecionadoId) ?? '')]} onValueChange={(details) => handleSelectGuiche((details.value[0] ?? ''))} disabled={guicheFixado || guiches.length === 0} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger pl={9} pr={8} h="40px" rounded="xl" fontSize="xs" fontWeight="semibold" bg={guicheFixado ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' } : 'bg.subtle'} color="fg.primary" borderColor={guicheFixado ? 'emerald.500' : 'border.subtle'}>
                            <Select.ValueText placeholder="Selecione o guichê..." truncate />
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

                <IconButton
                  type="button"
                  size="sm"
                  h="40px"
                  w="40px"
                  rounded="xl"
                  variant={guicheFixado ? 'solid' : 'outline'}
                  bg={guicheFixado ? 'emerald.600' : 'bg.subtle'}
                  color={guicheFixado ? 'white' : 'fg.muted'}
                  borderColor={guicheFixado ? 'emerald.600' : 'border.subtle'}
                  _hover={{
                    bg: guicheFixado ? 'emerald.700' : 'bg.muted',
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
                  <Icon icon={guicheFixado ? 'lucide:pin-off' : 'lucide:pin'} width={16} height={16} />
                </IconButton>

                <Can permission="guiche:criar">
                  <IconButton
                    type="button"
                    size="sm"
                    h="40px"
                    w="40px"
                    rounded="xl"
                    variant="outline"
                    bg="bg.subtle"
                    color="fg.muted"
                    borderColor="border.subtle"
                    _hover={{ bg: 'bg.muted', color: 'fg.primary' }}
                    onClick={() => setIsGuicheManageOpen(true)}
                    aria-label="Gerenciar guichês"
                    title="Cadastrar / Gerenciar Guichês"
                  >
                    <Icon icon="lucide:settings" width={16} height={16} />
                  </IconButton>
                </Can>
              </Flex>
              <Text fontSize="11px" color="fg.muted" mt={1.5}>
                Ao fixar, o guichê permanece salvo neste computador mesmo após trocar de usuário.
              </Text>
            </Box>
          </Stack>
        </Box>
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
