'use client';

import { useState, FormEvent, useEffect } from 'react';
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
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { exameService } from '@/services/exameService';
import { Exame, ExameFormData } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { TipoExameSelect } from './TipoExameSelect';

interface ExameFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  exameParaEditar?: Exame | null;
}

export function ExameFormModal({ isOpen, onClose, onSuccess, exameParaEditar }: ExameFormModalProps) {
  const estadoInicial: ExameFormData = { nome: '', descricao: '', tipo_exame_id: null };
  const [formData, setFormData] = useState<ExameFormData>(estadoInicial);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && exameParaEditar) {
      setFormData({
        nome: exameParaEditar.nome,
        descricao: exameParaEditar.descricao || '',
        tipo_exame_id: exameParaEditar.tipo_exame_id || null,
      });
      setErro('');
    } else if (isOpen) {
      setFormData(estadoInicial);
      setErro('');
    }
  }, [isOpen, exameParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.length < 3) return setErro('Nome muito curto.');

    setLoading(true);
    setErro('');

    try {
      if (exameParaEditar) {
        await exameService.atualizar(exameParaEditar.id, formData);
        toast.success('Exame atualizado!');
        onSuccess();
        onClose();
      } else {
        await exameService.criar(formData);
        toast.success('Exame cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar exame.';
      setErro(mensagem);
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
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        overflow="hidden"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          bg="bg.subtle"
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="healthicons:clinical-a" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {exameParaEditar ? 'Editar Exame' : 'Novo Exame'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Catálogo de Exames Clínicos e Laboratoriais
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p={6}>
          {erro && (
            <HStack
              mb={5}
              p={3.5}
              bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
              color={{ base: 'red.600', _dark: 'red.400' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="medium"
              gap={2.5}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </HStack>
          )}

          <form id="exame-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box>
                <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Nome do Exame{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </Text>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:flask-conical" width={16} height={16} />
                  </Flex>
                  <Input
                    type="text"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required
                    autoFocus
                    placeholder="Ex: HEMOGRAMA COMPLETO"
                    w="full"
                    pl={10}
                    pr={3.5}
                    py={2.5}
                    h="auto"
                    fontSize="sm"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'white', _dark: 'slate.800' }}
                    color="fg.primary"
                    textTransform="uppercase"
                    _placeholder={{ color: 'fg.muted', textTransform: 'none' }}
                    _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                  />
                </Box>
              </Box>

              <Box>
                <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Tipo de Exame
                </Text>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="material-symbols:radiology-outline" width={16} height={16} />
                  </Flex>
                  <TipoExameSelect
                    value={String(formData.tipo_exame_id || '')}
                    onChange={(id) => setFormData({ ...formData, tipo_exame_id: id ? Number(id) : null })}
                    hasLeftIcon
                  />
                </Box>
              </Box>

              <Box>
                <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Descrição / Instruções{' '}
                  <Text as="span" color="fg.muted" fontWeight="normal">
                    (Opcional)
                  </Text>
                </Text>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3.5}
                    top={3}
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:file-text" width={16} height={16} />
                  </Flex>
                  <Textarea
                    value={formData.descricao}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    rows={4}
                    placeholder="Instruções de preparo, jejum ou observações..."
                    w="full"
                    pl={10}
                    pr={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'white', _dark: 'slate.800' }}
                    color="fg.primary"
                    resize="none"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                  />
                </Box>
              </Box>
            </Stack>
          </form>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          align="center"
          gap={2.5}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={4}
            py={2}
            h="auto"
            fontSize="sm"
            fontWeight="medium"
            color="fg.secondary"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="exame-form"
            disabled={loading}
            px={5}
            py={2.5}
            h="auto"
            bg="brand.600"
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="sm"
            shadow="md"
            _hover={{ bg: 'brand.700' }}
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            <HStack gap={2}>
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
              <Text>{exameParaEditar ? 'Salvar Alterações' : 'Cadastrar Exame'}</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
