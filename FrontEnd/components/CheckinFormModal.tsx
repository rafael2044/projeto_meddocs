'use client';

import { useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { Box, Button, chakra, Flex, Heading, HStack, IconButton, Stack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { agendamentoService } from '@/services/agendamentoService';
import { Agendamento, StatusAgendamento } from '@/types/assistencial/agendamento';

interface CheckinFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  agendamento: Agendamento | null;
}

export function CheckinFormModal({
  isOpen,
  onClose,
  onSuccess,
  agendamento,
}: CheckinFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const handleClose = () => {
    setErro('');
    setLoading(false);
    onClose();
  };

  if (!isOpen || !agendamento) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setLoading(true);

    try {
      await agendamentoService.atualizar(agendamento.id, {
        status: StatusAgendamento.EM_ANDAMENTO,
      });

      toast.success('Check-in realizado! Paciente direcionado para abertura de ficha.');
      onSuccess();
      handleClose();
    } catch (error: unknown) {
      if (error instanceof AxiosError && error.response?.status === 400) {
        setErro('Não foi possível realizar o check-in deste agendamento.');
      } else {
        setErro('Erro ao registrar a presença do paciente.');
      }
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
      <Box
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="sm"
        overflow="hidden"
      >
        <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="center">
          <HStack gap={2.5}>
            <Flex
              w={8}
              h={8}
              rounded="lg"
              bg={{ base: 'emerald.50', _dark: 'emerald.950/60' }}
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:user-check" width={16} height={16} />
            </Flex>
            <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
              Confirmar Presença
            </Heading>
          </HStack>
          <IconButton type="button" variant="ghost" size="sm" aria-label="Fechar" onClick={handleClose} color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <chakra.form id="checkin-form" onSubmit={handleSubmit}>
          <Stack p={6} gap={4} textAlign="center" align="center">
            <Flex
              w={14}
              h={14}
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              rounded="2xl"
              align="center"
              justify="center"
            >
              <Icon icon="lucide:check-circle-2" width={28} height={28} />
            </Flex>

            <Box>
              <Text fontSize="sm" color="fg.secondary">
                Confirmar a chegada de
              </Text>
              <Text fontSize="md" fontWeight="bold" color="fg.primary" mt={0.5}>
                {agendamento.paciente?.nome}
              </Text>
              <Text fontSize="xs" color="fg.muted" mt={1.5}>
                O agendamento será movido automaticamente para a fila de abertura de ficha.
              </Text>
            </Box>

            {erro && (
              <HStack
                w="full"
                p={3}
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="xl"
                fontSize="xs"
                gap={2}
                textAlign="left"
              >
                <Icon icon="lucide:alert-circle" width={15} height={15} />
                <Text>{erro}</Text>
              </HStack>
            )}
          </Stack>

          <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" gap={2.5}>
            <Button type="button" variant="outline" size="sm" h="38px" px={4} rounded="xl" borderColor="border.subtle" onClick={handleClose} disabled={loading} color="fg.secondary" fontSize="xs" cursor="pointer">
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              h="38px"
              px={4}
              rounded="xl"
              colorPalette="brand"
              bg="brand.600"
              _hover={{ bg: 'brand.700' }}
              color="white"
              fontSize="xs"
              fontWeight="semibold"
              disabled={loading}
              cursor="pointer"
              gap={1.5}
            >
              <Icon icon="lucide:check" width={15} height={15} />
              {loading ? 'Confirmando...' : 'Confirmar Presença'}
            </Button>
          </Flex>
        </chakra.form>
      </Box>
    </Flex>
  );
}
