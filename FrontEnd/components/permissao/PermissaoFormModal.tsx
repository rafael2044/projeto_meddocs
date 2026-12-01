'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  Code,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { permissaoService } from '@/services/permissaoService';
import { Permissao } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface PermissaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  permissaoParaEditar?: Permissao | null;
}

export function PermissaoFormModal({
  isOpen,
  onClose,
  onSuccess,
  permissaoParaEditar,
}: PermissaoFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (permissaoParaEditar) {
        setNome(permissaoParaEditar.nome);
        setDescricao(permissaoParaEditar.descricao || '');
      } else {
        setNome('');
        setDescricao('');
      }
    }
  }, [isOpen, permissaoParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    setLoading(true);
    try {
      if (permissaoParaEditar) {
        await permissaoService.atualizar(permissaoParaEditar.id, { nome, descricao });
        toast.success('Permissão atualizada!');
        onSuccess();
        onClose();
      } else {
        await permissaoService.criar({ nome, descricao });
        toast.success('Permissão criada!');
        onSuccess();
        setNome('');
        setDescricao('');
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao salvar permissão.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={180}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.55)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="md"
        overflow="hidden"
        direction="column"
      >
        <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="center">
          <HStack gap={3}>
            <Flex
              w={9}
              h={9}
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:key-round" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                {permissaoParaEditar ? 'Editar Permissão' : 'Nova Permissão'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Chave de acesso granular
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" onClick={onClose} aria-label="Fechar" variant="ghost" size="sm" color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <chakra.form id="permissao-form" onSubmit={handleSubmit} p={6}>
          <Stack gap={4}>
            <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="xs" color="fg.secondary">
                Padrão recomendado: <Code fontSize="xs">entidade:acao</Code> (ex.:{' '}
                <Code fontSize="xs">paciente:criar</Code>).
              </Text>
            </Box>

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Chave da permissão *
              </chakra.label>
              <Input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                required
                placeholder="ex: paciente:criar"
                h="40px"
                fontSize="sm"
                fontFamily="mono"
                rounded="lg"
                borderColor="border.input"
                bg="bg.surface"
              />
            </Box>

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Descrição
              </chakra.label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={3}
                placeholder="Descreva o que esta permissão autoriza..."
                fontSize="sm"
                rounded="lg"
                borderColor="border.input"
                bg="bg.surface"
                resize="none"
              />
            </Box>
          </Stack>
        </chakra.form>

        <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" align="center" justify="flex-end" gap={2.5}>
          <Button type="button" variant="outline" onClick={onClose} h="38px" px={4} rounded="lg" borderColor="border.input" fontSize="xs" color="fg.secondary">
            Cancelar
          </Button>
          <Button
            type="submit"
            form="permissao-form"
            disabled={loading || !nome}
            h="38px"
            px={5}
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="lg"
            fontWeight="semibold"
            fontSize="xs"
            gap={1.5}
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={15} height={15} />}
            {permissaoParaEditar ? 'Salvar alterações' : 'Criar permissão'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
