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
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ProtectedModal } from "@/components/ProtectedModal";
import { cidService } from '@/services/cidService';
import { CID, CIDFormData } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface CidFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cidParaEditar?: CID | null;
}

export function CidFormModal({ isOpen, onClose, onSuccess, cidParaEditar }: CidFormModalProps) {
  const estadoInicial: CIDFormData = { codigo: '', descricao: '' };
  const [formData, setFormData] = useState<CIDFormData>(estadoInicial);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && cidParaEditar) {
      setFormData({ codigo: cidParaEditar.codigo, descricao: cidParaEditar.descricao });
      setErro('');
    } else if (isOpen) {
      setFormData(estadoInicial);
      setErro('');
    }
  }, [isOpen, cidParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.codigo.length < 3) return setErro('Código inválido.');
    if (formData.descricao.length < 3) return setErro('Descrição muito curta.');

    setErro('');
    setLoading(true);

    try {
      if (cidParaEditar) {
        await cidService.atualizar(cidParaEditar.id, formData);
        toast.success('CID atualizado!');
        onSuccess();
        onClose();
      } else {
        await cidService.criar(formData);
        toast.success('CID cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao processar CID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedModal onClose={onClose} permissions={["cid:criar", "cid:atualizar"]} matchAll={true}>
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
            justify="space-between"
            align="center"
            bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.5)' }}
          >
            <HStack gap={3.5}>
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
                <Icon icon="material-symbols:view-list-sharp" width={24} height={24} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {cidParaEditar ? 'Editar CID' : 'Novo CID'}
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Catálogo de Classificação Internacional de Doenças (CID-10)
                </Text>
              </Box>
            </HStack>
            <IconButton
              type="button"
              aria-label="Fechar"
              title="Fechar"
              variant="ghost"
              size="sm"
              onClick={onClose}
              color="fg.muted"
              rounded="xl"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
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
                <Box flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="cid-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Código CID <Text as="span" color="red.500">*</Text>
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                      display="inline-flex"
                    >
                      <Icon icon="lucide:hash" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={formData.codigo}
                      onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                      required
                      autoFocus
                      placeholder="Ex: J01.9"
                      w="full"
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      textTransform="uppercase"
                      fontFamily="mono"
                      _focus={{ borderColor: 'blue.500' }}
                    />
                  </Box>
                </Box>

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Descrição / Patologia <Text as="span" color="red.500">*</Text>
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top={3}
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                      display="inline-flex"
                    >
                      <Icon icon="lucide:file-text" width={16} height={16} />
                    </Box>
                    <Textarea
                      value={formData.descricao}
                      onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                      required
                      rows={4}
                      placeholder="Descreva a patologia ou condição clínica..."
                      w="full"
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      resize="none"
                      _focus={{ borderColor: 'blue.500' }}
                    />
                  </Box>
                </Box>
              </Stack>
            </chakra.form>
          </Box>

          {/* Footer */}
          <Flex
            px={6}
            py={4}
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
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
              color="fg.muted"
              rounded="xl"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="cid-form"
              disabled={loading}
              px={5}
              py={2.5}
              h="auto"
              bg="blue.600"
              color="white"
              rounded="xl"
              fontWeight="semibold"
              fontSize="sm"
              shadow="md"
              _hover={{ bg: 'blue.700' }}
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={16} height={16} />
              )}
              <Text as="span">{cidParaEditar ? 'Salvar Alterações' : 'Cadastrar CID'}</Text>
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </ProtectedModal>
  );
}
