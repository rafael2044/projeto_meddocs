'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { salaAtendimentoService } from '@/services/salaAtendimentoService';
import {
  SalaAtendimento,
  TipoSalaAtendimento,
} from '@/types/assistencial/salaAtendimento';
import { getApiErrorMessage } from '@/utils/apiError';

interface SalaAtendimentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  salaParaEditar?: SalaAtendimento | null;
  tipoPadrao?: TipoSalaAtendimento;
}

export function SalaAtendimentoModal({
  isOpen,
  onClose,
  onSuccess,
  salaParaEditar,
  tipoPadrao = 'CONSULTORIO',
}: SalaAtendimentoModalProps) {
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoSalaAtendimento>(tipoPadrao);
  const [descricao, setDescricao] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErro('');
      if (salaParaEditar) {
        setNome(salaParaEditar.nome);
        setTipo(salaParaEditar.tipo);
        setDescricao(salaParaEditar.descricao || '');
        setAtivo(salaParaEditar.ativo);
      } else {
        setNome('');
        setTipo(tipoPadrao);
        setDescricao('');
        setAtivo(true);
      }
    }
  }, [isOpen, salaParaEditar, tipoPadrao]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('Informe o nome da sala ou consultório.');
      return;
    }

    try {
      setSalvando(true);
      setErro('');
      if (salaParaEditar) {
        await salaAtendimentoService.atualizar(salaParaEditar.id, {
          nome: nome.trim(),
          tipo,
          descricao: descricao.trim() || undefined,
          ativo,
        });
        toast.success('Sala/Consultório atualizado com sucesso!');
      } else {
        await salaAtendimentoService.criar({
          nome: nome.trim(),
          tipo,
          descricao: descricao.trim() || undefined,
        });
        toast.success('Sala/Consultório cadastrado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a sala/consultório.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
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
        maxW="md"
        maxH="90vh"
        overflow="hidden"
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
              {salaParaEditar ? 'EDIÇÃO DE LOCAL' : 'NOVO LOCAL'}
            </Text>
            <Heading
              as="h3"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.02em"
              color="fg.primary"
              mt={0.5}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {salaParaEditar ? 'Editar Sala / Consultório' : 'Nova Sala / Consultório'}
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Local exibido no Painel de Atendimento ao chamar pacientes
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

        {/* Formulário */}
        <Box flex={1} minH={0} overflowY="auto" px={6} py={5} className="custom-scrollbar">
          <chakra.form id="sala-atendimento-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  p={3}
                  rounded="sm"
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  fontSize="xs"
                  fontWeight="medium"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text>{erro}</Text>
                </HStack>
              )}

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                  color="fg.muted"
                  mb={1.5}
                >
                  Nome da Sala / Consultório{' '}
                  <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Box>
                </Text>
                <Input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Consultório 01, Sala de Triagem 01..."
                  maxLength={80}
                  required
                  h="38px"
                  rounded="sm"
                  fontSize="sm"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  color="fg.primary"
                  _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                />
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                  color="fg.muted"
                  mb={1.5}
                >
                  Tipo{' '}
                  <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Box>
                </Text>
                {(() => {
                  const _col1 = createListCollection({
                    items: [
                      { value: 'CONSULTORIO', label: 'Consultório Médico' },
                      { value: 'TRIAGEM', label: 'Sala de Triagem' },
                      { value: 'EXAME', label: 'Sala de Exames' },
                    ],
                  });
                  return (
                    <Select.Root
                      collection={_col1}
                      value={String(tipo ?? '') !== '' ? [String(tipo)] : []}
                      onValueChange={(details) => setTipo((details.value[0] ?? '') as TipoSalaAtendimento)}
                      size="sm"
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger aria-required="true" rounded="sm" fontSize="sm" h="38px" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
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
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                  color="fg.muted"
                  mb={1.5}
                >
                  Descrição (opcional)
                </Text>
                <Input
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: 1º andar - Ala A"
                  maxLength={255}
                  h="38px"
                  rounded="sm"
                  fontSize="sm"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  color="fg.primary"
                  _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                />
              </Box>

              {salaParaEditar && (
                <Flex
                  align="center"
                  justify="space-between"
                  p={3}
                  rounded="sm"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Box>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                      Sala Ativa
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Salas inativas não aparecem no seletor de chamada
                    </Text>
                  </Box>
                  <chakra.button
                    type="button"
                    onClick={() => setAtivo((prev) => !prev)}
                    px={2.5}
                    py={1}
                    rounded="sm"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.06em"
                    cursor="pointer"
                    bg={ativo ? { base: 'emerald.600', _dark: 'emerald.500' } : 'bg.muted'}
                    color={ativo ? 'white' : 'fg.secondary'}
                  >
                    {ativo ? 'Ativa' : 'Inativa'}
                  </chakra.button>
                </Flex>
              )}
            </Stack>
          </chakra.form>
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
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" color="fg.muted">
            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="700">
              *
            </Text>{' '}
            Campos obrigatórios
          </Text>

          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              px={3.5}
              onClick={onClose}
              disabled={salvando}
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="sala-atendimento-form"
              size="sm"
              h="36px"
              px={4}
              disabled={salvando}
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
              color="white"
              rounded="sm"
              fontSize="xs"
              fontWeight="semibold"
              gap={1.5}
            >
              {salvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
