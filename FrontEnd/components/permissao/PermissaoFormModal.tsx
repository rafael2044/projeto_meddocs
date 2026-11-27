'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  Code,
  Flex,
  Heading,
  IconButton,
  Input,
  Spinner,
  Text,
  Textarea,
  VStack,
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
        maxW="md"
        overflow="hidden"
        direction="column"
      >
        {/* Header */}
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
          <Flex align="center" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon
                icon={permissaoParaEditar ? 'lucide:key-square' : 'lucide:key-round'}
                width={20}
                height={20}
              />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {permissaoParaEditar ? 'Editar Permissão' : 'Nova Permissão'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Controle granular de segurança e acesso
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            p={2}
            h="auto"
            minW="auto"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <VStack align="stretch" p={6} gap={5}>
          <Flex
            p={3.5}
            bg={{ base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }}
            color={{ base: 'blue.800', _dark: 'blue.300' }}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
            fontSize="xs"
            align="flex-start"
            gap={2.5}
          >
            <Box
              as="span"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
              mt={0.5}
              display="inline-flex"
            >
              <Icon icon="lucide:info" width={16} height={16} />
            </Box>
            <Text lineHeight="relaxed">
              Padrão recomendado:{' '}
              <Code
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.5)' }}
                color={{ base: 'blue.700', _dark: 'blue.300' }}
                px={1.5}
                py={0.5}
                rounded="sm"
                fontFamily="mono"
                fontWeight="semibold"
                fontSize="xs"
              >
                entidade:acao
              </Code>{' '}
              (ex:{' '}
              <Code variant="plain" fontFamily="mono" fontSize="xs">
                paciente:criar
              </Code>
              ).
            </Text>
          </Flex>

          <chakra.form
            id="permissao-form"
            onSubmit={handleSubmit}
            display="flex"
            flexDirection="column"
            gap={4}
          >
            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Chave da Permissão{' '}
                <Box as="span" color="red.500">
                  *
                </Box>
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:key" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                  required
                  placeholder="ex: paciente:criar"
                  w="full"
                  pl={10}
                  pr={3.5}
                  py={2.5}
                  h="auto"
                  fontSize="sm"
                  fontFamily="mono"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    outline: 'none',
                  }}
                />
              </Box>
            </Box>

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Descrição
              </chakra.label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={3}
                placeholder="Descreva o que esta permissão autoriza no sistema..."
                w="full"
                px={3.5}
                py={2.5}
                fontSize="sm"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                resize="none"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
              />
            </Box>
          </chakra.form>
        </VStack>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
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
            px={4}
            py={2.5}
            h="auto"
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
            form="permissao-form"
            disabled={loading || !nome}
            px={5}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            _active={{ transform: 'scale(0.98)' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            gap={2}
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {permissaoParaEditar ? 'Salvar Alterações' : 'Criar Permissão'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
