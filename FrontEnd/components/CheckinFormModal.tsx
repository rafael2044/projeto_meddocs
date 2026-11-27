'use client';

import { useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { Box, Button, chakra, Flex, Heading, HStack, IconButton, Text } from '@chakra-ui/react';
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
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="xl"
        shadow="xl"
        w="full"
        maxW="sm"
        overflow="hidden"
      >
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
        >
          <HStack gap={2}>
            <Box color="blue.600" display="inline-flex">
              <Icon icon="lucide:check-circle" width={20} height={20} />
            </Box>
            <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
              Confirmar Presença
            </Heading>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Fechar"
            onClick={handleClose}
            color={{ base: 'slate.400', _dark: 'slate.100' }}
            _hover={{ color: 'red.500' }}
            rounded="lg"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box p={6}>
          <Flex direction="column" align="center" textAlign="center" mb={6}>
            <Flex
              w={16}
              h={16}
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              rounded="full"
              align="center"
              justify="center"
              mb={4}
            >
              <Icon icon="lucide:check-circle" width={32} height={32} />
            </Flex>
            <Text color="fg.secondary">
              Deseja confirmar a chegada de <br />
              <Box as="strong" color="fg.primary" fontSize="lg">
                {agendamento.paciente?.nome}
              </Box>
              ?
            </Text>
            <Text
              fontSize="xs"
              color="fg.muted"
              mt={2}
              textTransform="uppercase"
              fontWeight="bold"
              letterSpacing="widest"
            >
              O agendamento será movido para a abertura de ficha.
            </Text>
          </Flex>

          {erro && (
            <Flex
              mb={4}
              p={3}
              bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
              color={{ base: 'red.600', _dark: 'red.400' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
              rounded="lg"
              fontSize="sm"
              align="center"
              gap={2}
            >
              <Box flexShrink={0} display="inline-flex">
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </Flex>
          )}

          <chakra.form id="checkin-form" onSubmit={handleSubmit}>
            <Button
              type="submit"
              disabled={loading}
              w="full"
              py={3}
              h="auto"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              rounded="xl"
              fontWeight="bold"
              shadow="lg"
              opacity={loading ? 0.7 : 1}
              _active={{ transform: 'scale(0.95)' }}
            >
              {loading ? 'Processando...' : 'Confirmar Presença'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={loading}
              w="full"
              mt={2}
              py={2}
              h="auto"
              color="fg.muted"
              fontWeight="semibold"
              _hover={{ color: 'fg.primary', bg: 'transparent' }}
            >
              Cancelar
            </Button>
          </chakra.form>
        </Box>
      </Box>
    </Flex>
  );
}
