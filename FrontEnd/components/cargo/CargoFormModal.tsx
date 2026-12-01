'use client';

import { useState, FormEvent, useEffect } from 'react';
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
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { roleService } from '@/services/roleService';
import { Role } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export interface CargoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  roleParaEditar?: Role | null;
}

interface RoleFormData {
  nome: string;
  descricao: string;
}

export function CargoFormModal({
  isOpen,
  onClose,
  onSuccess,
  roleParaEditar,
}: CargoFormModalProps) {
  const [formData, setFormData] = useState<RoleFormData>({ nome: '', descricao: '' });
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setErro('');
    if (isOpen && roleParaEditar) {
      setFormData({
        nome: roleParaEditar.nome,
        descricao: roleParaEditar.descricao || '',
      });
    } else if (isOpen) {
      setFormData({ nome: '', descricao: '' });
    }
  }, [isOpen, roleParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.trim().length < 3) return setErro('Nome do cargo muito curto.');

    setLoading(true);
    setErro('');

    try {
      if (roleParaEditar) await roleService.atualizar(roleParaEditar.id, formData);
      else await roleService.criar(formData);

      toast.success(roleParaEditar ? 'Cargo atualizado!' : 'Cargo cadastrado!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar cargo.');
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
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="lg"
        overflow="hidden"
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
              <Icon icon="lucide:shield" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                {roleParaEditar ? 'Editar Cargo' : 'Novo Cargo'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Perfis de acesso e grupos de permissões
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" onClick={onClose} aria-label="Fechar" variant="ghost" size="sm" color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <chakra.form id="role-form" onSubmit={handleSubmit} p={6}>
          <Stack gap={4}>
            {erro && (
              <HStack
                p={3}
                bg={{ base: 'red.50', _dark: 'rgba(239, 68, 68, 0.14)' }}
                color={{ base: 'red.700', _dark: 'red.300' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(239, 68, 68, 0.3)' }}
                rounded="lg"
                fontSize="xs"
                gap={2}
              >
                <Icon icon="lucide:alert-circle" width={15} height={15} />
                <Text>{erro}</Text>
              </HStack>
            )}

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Nome do cargo *
              </chakra.label>
              <Input
                type="text"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value.replace(/\s+/g, '_') })}
                required
                placeholder="Ex.: MEDICO, RECEPCAO, ENFERMAGEM"
                h="40px"
                fontSize="sm"
                fontFamily="mono"
                rounded="lg"
                borderColor="border.input"
                bg="bg.surface"
              />
              <Text fontSize="11px" color="fg.muted" mt={1}>
                Espaços são convertidos automaticamente em <Code fontSize="11px">_</Code>.
              </Text>
            </Box>

            <Box>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Descrição (opcional)
              </chakra.label>
              <Textarea
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                rows={4}
                placeholder="Descreva as responsabilidades e escopo deste cargo..."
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
          <Button type="button" onClick={onClose} variant="outline" h="38px" px={4} rounded="lg" borderColor="border.input" fontSize="xs" color="fg.secondary">
            Cancelar
          </Button>
          <Button
            type="submit"
            form="role-form"
            disabled={loading}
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
            {roleParaEditar ? 'Salvar alterações' : 'Cadastrar cargo'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

export { CargoFormModal as RoleFormModal };
