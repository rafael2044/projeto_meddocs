'use client';

import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { principioAtivoService } from '@/services/principioAtivoService';
import type { PrincipioAtivo } from '@/types/estoque/medicamento';
import { getApiErrorMessage } from '@/utils/apiError';

interface PrincipioAtivoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  principioParaEditar?: PrincipioAtivo | null;
}

export function PrincipioAtivoFormModal({
  isOpen,
  onClose,
  onSuccess,
  principioParaEditar = null,
}: PrincipioAtivoFormModalProps) {
  const [nome, setNome] = useState('');
  const [classeTerapeutica, setClasseTerapeutica] = useState('');
  const [descricao, setDescricao] = useState('');
  const [statusAtivo, setStatusAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErro('');
    if (principioParaEditar) {
      setNome(principioParaEditar.nome || '');
      setClasseTerapeutica(principioParaEditar.classe_terapeutica || '');
      setDescricao(principioParaEditar.descricao || '');
      setStatusAtivo(principioParaEditar.status ?? principioParaEditar.ativo ?? true);
    } else {
      setNome('');
      setClasseTerapeutica('');
      setDescricao('');
      setStatusAtivo(true);
    }
  }, [isOpen, principioParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    const nomeLimpo = nome.trim();
    if (nomeLimpo.length < 2 || nomeLimpo.length > 150) {
      setErro('O nome deve ter entre 2 e 150 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        nome: nomeLimpo,
        classe_terapeutica: classeTerapeutica.trim() || null,
        descricao: descricao.trim() || null,
        status: statusAtivo,
      };

      if (principioParaEditar) {
        await principioAtivoService.atualizar(principioParaEditar.id, payload);
        toast.success('Princípio ativo atualizado com sucesso.');
      } else {
        await principioAtivoService.criar(payload);
        toast.success('Princípio ativo cadastrado com sucesso.');
      }

      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar o princípio ativo.'));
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
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="lg"
        maxH="90vh"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:atom" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {principioParaEditar ? 'Editar Princípio Ativo' : 'Novo Princípio Ativo'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Informe os dados do princípio ativo farmacológico
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <Box p={6} overflowY="auto" flex={1}>
          <chakra.form id="principio-ativo-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <Flex
                  p={3}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  bg={{ base: 'red.50', _dark: 'red.950/30' }}
                  color={{ base: 'red.700', _dark: 'red.300' }}
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                  <Text>{erro}</Text>
                </Flex>
              )}

              <Box>
                <chakra.label
                  htmlFor="pa-nome"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Nome *
                </chakra.label>
                <Input
                  id="pa-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Dipirona Sódica, Amoxicilina..."
                  rounded="xl"
                  borderColor="border.input"
                  bg="bg.surface"
                  color="fg.primary"
                  fontSize="sm"
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-classe"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Classe Terapêutica
                </chakra.label>
                <Input
                  id="pa-classe"
                  type="text"
                  value={classeTerapeutica}
                  onChange={(e) => setClasseTerapeutica(e.target.value)}
                  placeholder="Ex.: Analgésico e Antitérmico, Antibiótico Beta-lactâmico..."
                  rounded="xl"
                  borderColor="border.input"
                  bg="bg.surface"
                  color="fg.primary"
                  fontSize="sm"
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-descricao"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Descrição
                </chakra.label>
                <Textarea
                  id="pa-descricao"
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Observações clínicas, mecanismo de ação ou informações complementares..."
                  rounded="xl"
                  borderColor="border.input"
                  bg="bg.surface"
                  color="fg.primary"
                  fontSize="sm"
                  resize="none"
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-status"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Status
                </chakra.label>
                <NativeSelect.Root size="md">
                  <NativeSelect.Field
                    id="pa-status"
                    value={statusAtivo ? 'true' : 'false'}
                    onChange={(e) => setStatusAtivo(e.target.value === 'true')}
                    rounded="xl"
                    borderColor="border.input"
                    bg="bg.surface"
                    color="fg.primary"
                    fontSize="sm"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            rounded="xl"
            onClick={onClose}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="principio-ativo-form"
            colorPalette="blue"
            size="sm"
            rounded="xl"
            px={5}
            disabled={salvando}
            gap={1.5}
          >
            {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:save" width={15} height={15} />}
            {principioParaEditar ? 'Salvar Alterações' : 'Cadastrar'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
