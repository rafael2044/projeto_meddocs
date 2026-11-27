'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import { Enfermaria } from '@/types/internacao/enfermaria';
import type { CatalogosLeito, Leito, LeitoCreate } from '@/types/internacao/leito';
import { enfermariaService } from '@/services/enfermariaService';
import { leitoService } from '@/services/leitoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface LeitoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  leitoParaEditar?: Leito | null;
}

const statusInicial = '1';

export function LeitoFormModal(props: LeitoFormModalProps) {
  return props.isOpen ? <ConteudoLeitoForm key={props.leitoParaEditar?.id ?? 'novo'} {...props} /> : null;
}

function ConteudoLeitoForm({ onClose, onSuccess, leitoParaEditar }: LeitoFormModalProps) {
  const [numero, setNumero] = useState(leitoParaEditar?.numero ?? '');
  const [tipo, setTipo] = useState(leitoParaEditar?.tipo_id.toString() ?? '');
  const [status, setStatus] = useState(leitoParaEditar?.status_id.toString() ?? statusInicial);
  const [enfermariaId, setEnfermariaId] = useState(leitoParaEditar?.enfermaria_id.toString() ?? '');
  const [quartoId, setQuartoId] = useState(leitoParaEditar?.quarto_id?.toString() ?? '');
  const [atributoId, setAtributoId] = useState(leitoParaEditar?.atributo_leito_id?.toString() ?? '');

  const [enfermarias, setEnfermarias] = useState<Enfermaria[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosLeito>();
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const resetarFormulario = () => {
    setNumero('');
    setTipo('');
    setStatus(statusInicial);
    setEnfermariaId('');
    setQuartoId('');
    setAtributoId('');
    setErro('');
  };

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([enfermariaService.listar(0, 100), leitoService.catalogos(controller.signal)])
      .then(([resposta, dados]) => {
        if (controller.signal.aborted) return;
        setEnfermarias(resposta.dados);
        setCatalogos(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os cadastros do leito.'));
        }
      });
    return () => controller.abort();
  }, []);

  const quartos = catalogos?.quartos.filter((quarto) => quarto.enfermaria_id === Number(enfermariaId));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!catalogos || !enfermariaId || !tipo || !status) return setErro('Preencha os campos obrigatórios.');

    setLoading(true);
    setErro('');

    try {
      const payload: LeitoCreate = {
        numero,
        tipo_id: Number(tipo),
        status_id: Number(status),
        enfermaria_id: Number(enfermariaId),
        quarto_id: quartoId ? Number(quartoId) : null,
        atributo_leito_id: atributoId ? Number(atributoId) : null,
      };

      if (leitoParaEditar) {
        await leitoService.atualizar(leitoParaEditar.id, payload);
        toast.success('Leito atualizado!');
        onSuccess();
        onClose();
      } else {
        await leitoService.criar(payload);
        toast.success('Leito cadastrado!');
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao processar leito.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="lg"
        maxH="90vh"
        overflow="hidden"
        direction="column"
      >
        {/* Header */}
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
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:bed" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {leitoParaEditar ? 'Editar Leito' : 'Novo Leito'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {leitoParaEditar
                  ? 'Atualize os dados e a situação do leito'
                  : 'Preencha os dados para cadastrar um novo leito'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p={6} overflowY="auto">
          <Stack gap={5}>
            {erro && (
              <HStack
                p={3.5}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={2.5}
              >
                <Box flexShrink={0} display="flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </HStack>
            )}

            <chakra.form id="leito-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Identificação / Número{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="lucide:hash" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value.toUpperCase())}
                      required
                      placeholder="Ex: 101-A"
                      pl={10}
                      pr={3.5}
                      h={10}
                      fontSize="sm"
                      fontFamily="mono"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'blue.500' }}
                    />
                  </Box>
                </Box>

                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Enfermaria / Setor{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="material-symbols:meeting-room-outline-rounded" width={16} height={16} />
                    </Box>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={enfermariaId}
                        onChange={(e) => {
                          setEnfermariaId(e.target.value);
                          setQuartoId('');
                        }}
                        aria-required="true"
                        pl={10}
                        pr={8}
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.primary"
                      >
                        <option value="">Selecione uma enfermaria...</option>
                        {enfermarias.map((enf) => (
                          <option key={enf.id} value={enf.id}>
                            {enf.nome}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>
                </Box>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Tipo de Leito{' '}
                      <Text as="span" color="red.500">
                        *
                      </Text>
                    </chakra.label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={tipo}
                        onChange={(e) => setTipo(e.target.value)}
                        aria-required="true"
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.primary"
                      >
                        <option value="">Selecione...</option>
                        {catalogos?.tipos
                          .filter((item) => item.status || item.id === leitoParaEditar?.tipo_id)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.descricao}
                            </option>
                          ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Status Atual{' '}
                      <Text as="span" color="red.500">
                        *
                      </Text>
                    </chakra.label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        aria-required="true"
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.primary"
                      >
                        <option value="">Selecione...</option>
                        {catalogos?.status
                          .filter((item) => item.status || item.id === leitoParaEditar?.status_id)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.descricao}
                            </option>
                          ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Quarto
                    </chakra.label>
                    <NativeSelect.Root disabled={!quartos?.length}>
                      <NativeSelect.Field
                        value={quartoId}
                        onChange={(event) => setQuartoId(event.target.value)}
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.primary"
                      >
                        <option value="">Sem quarto</option>
                        {quartos?.map((quarto) => (
                          <option key={quarto.id} value={quarto.id}>
                            {quarto.nome}
                            {quarto.is_isolamento ? ' (isolamento)' : ''}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Atributo do leito
                    </chakra.label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={atributoId}
                        onChange={(event) => setAtributoId(event.target.value)}
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.primary"
                      >
                        <option value="">Sem atributo</option>
                        {catalogos?.atributos
                          .filter((item) => item.status || item.id === leitoParaEditar?.atributo_leito_id)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.nome}
                            </option>
                          ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>
                </SimpleGrid>
              </Stack>
            </chakra.form>
          </Stack>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            rounded="xl"
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="leito-form"
            disabled={loading || !catalogos}
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            px={5}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {leitoParaEditar ? 'Salvar Alterações' : 'Cadastrar Leito'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
