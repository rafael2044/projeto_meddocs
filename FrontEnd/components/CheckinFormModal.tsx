'use client';

import { useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { Box, Button, chakra, Flex, Heading, HStack, IconButton, Spinner, Stack, Text } from '@chakra-ui/react';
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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={180}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="md"
        maxH="90vh"
        direction="column"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              RECEPÇÃO • CHECK-IN
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Confirmar Presença
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Registro de chegada para abertura de ficha assistencial
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            aria-label="Fechar"
            onClick={handleClose}
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="checkin-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  w="full"
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                  textAlign="left"
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
              >
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Paciente agendado
                </Text>
                <Text fontSize="md" fontWeight="600" color={swissFgPrimary}>
                  {agendamento.paciente?.nome || agendamento.nome_paciente}
                </Text>
                <Text fontSize="xs" color={swissFgMuted} mt={2}>
                  O agendamento será movido automaticamente para a fila de abertura de ficha.
                </Text>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          justify="flex-end"
          align="center"
          gap={2}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            h="36px"
            px={4}
            rounded="sm"
            bg={swissSurface}
            borderColor={swissBorder}
            onClick={handleClose}
            disabled={loading}
            color={swissFgSecondary}
            fontSize="xs"
            fontWeight="600"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="checkin-form"
            h="36px"
            px={5}
            rounded="sm"
            bg={swissInk}
            _hover={{ bg: swissInkHover }}
            color="white"
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            disabled={loading}
            cursor="pointer"
            gap={1.5}
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
            {loading ? 'Confirmando...' : 'Confirmar Presença'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
