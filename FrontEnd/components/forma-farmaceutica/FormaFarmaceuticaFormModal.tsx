'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { formaFarmaceuticaService, type FormaFarmaceutica } from '@/services/formaFarmaceuticaService';
import { getApiErrorMessage } from '@/utils/apiError';

interface FormaFarmaceuticaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  formaParaEditar?: FormaFarmaceutica | null;
  zIndex?: number;
}

export function FormaFarmaceuticaFormModal({
  isOpen,
  onClose,
  onSuccess,
  formaParaEditar = null,
  zIndex = 60,
}: FormaFarmaceuticaFormModalProps) {
  const tituloId = useId();
  const [nome, setNome] = useState('');
  const [permiteReconstituicao, setPermiteReconstituicao] = useState(false);
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setNome('');
      setPermiteReconstituicao(false);
      setAtivo(true);
      setErro('');
      return;
    }
    setNome(formaParaEditar?.nome ?? '');
    setPermiteReconstituicao(formaParaEditar?.permite_reconstituicao ?? false);
    setAtivo(formaParaEditar?.ativo ?? true);
    setErro('');
  }, [isOpen, formaParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (salvando || !nome.trim()) return;

    setSalvando(true);
    setErro('');
    try {
      const dados = { nome: nome.trim(), permite_reconstituicao: permiteReconstituicao };
      if (formaParaEditar) {
        await formaFarmaceuticaService.atualizar(formaParaEditar.id, { ...dados, ativo });
        toast.success('Forma farmacêutica atualizada com sucesso.');
      } else {
        await formaFarmaceuticaService.criar(dados);
        toast.success('Forma farmacêutica cadastrada com sucesso.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a forma farmacêutica.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={zIndex}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        onSubmit={handleSubmit}
        display="flex"
        flexDirection="column"
        w="full"
        maxW="md"
        maxH="90vh"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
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
              <Icon icon="lucide:tablets" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" id={tituloId} fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {formaParaEditar ? 'Editar Forma Farmacêutica' : 'Nova Forma Farmacêutica'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {formaParaEditar
                  ? 'Atualize os dados da forma farmacêutica'
                  : 'Cadastro de forma usada em medicamentos'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex="1" overflowY="auto" minH={0} p={6}>
          <Stack gap={4}>
            {erro && (
              <Flex
                role="alert"
                p={3.5}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap={2}
              >
                <Box flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </Flex>
            )}

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Nome{' '}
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
                  <Icon icon="lucide:tablets" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  autoFocus
                  required
                  maxLength={100}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Comprimido, Pó Liófilo para Injeção..."
                  pl={10}
                  pr={3.5}
                  py={2.5}
                  h="auto"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
                />
              </Box>
            </Box>

            <chakra.label
              display="flex"
              alignItems="center"
              gap={2.5}
              p={3}
              rounded="xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              cursor="pointer"
            >
              <chakra.input
                type="checkbox"
                role="switch"
                checked={permiteReconstituicao}
                onChange={(e) => setPermiteReconstituicao(e.target.checked)}
                w={4}
                h={4}
                accentColor="var(--chakra-colors-blue-600)"
              />
              <Text as="span">Permite reconstituição</Text>
            </chakra.label>

            {formaParaEditar && (
              <chakra.label
                display="flex"
                alignItems="center"
                gap={2.5}
                p={3}
                rounded="xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
              >
                <chakra.input
                  type="checkbox"
                  role="switch"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                  w={4}
                  h={4}
                  accentColor="var(--chakra-colors-blue-600)"
                />
                <Text as="span">Forma farmacêutica ativa</Text>
              </chakra.label>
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
          align="center"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={salvando}
            px={4}
            h={9}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={salvando || !nome.trim()}
            px={5}
            h={9}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
          >
            {salvando ? (
              <Spinner size="xs" color="white" />
            ) : formaParaEditar ? (
              <HStack gap={1.5}>
                <Icon icon="lucide:check" width={15} height={15} />
                <Text as="span">Salvar Alterações</Text>
              </HStack>
            ) : (
              <HStack gap={1.5}>
                <Icon icon="lucide:plus" width={15} height={15} />
                <Text as="span">Cadastrar</Text>
              </HStack>
            )}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
