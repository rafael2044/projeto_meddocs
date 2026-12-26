'use client';

import { Can } from '@/components/Can';
import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { internacaoService } from '@/services/internacaoService';
import type { AltaQuadro } from '@/types/internacao/internacao';
import { getApiErrorMessage } from '@/utils/apiError';

interface CancelarAltaHospitalarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  registro: AltaQuadro | null;
}

function formatarDataHoraExibicao(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function CancelarAltaHospitalarModal(props: CancelarAltaHospitalarModalProps) {
  return <Can permissions={['alta_hospitalar:pagina', 'alta_hospitalar:excluir']} matchAll><ConteudoCancelarAltaHospitalarModal {...props} /></Can>;
}

function ConteudoCancelarAltaHospitalarModal({
  isOpen,
  onClose,
  onSuccess,
  registro,
}: CancelarAltaHospitalarModalProps) {
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && registro) {
      setMotivo('');
      setErro('');
    }
  }, [isOpen, registro]);

  if (!isOpen || !registro) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setErro('Informe o motivo do cancelamento da alta hospitalar.');
      return;
    }

    setErro('');
    setSalvando(true);
    try {
      await internacaoService.cancelarAltaHospitalar(registro.id, motivo.trim());
      toast.success('Alta hospitalar cancelada! Paciente reativado no setor e leito originais.');
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível cancelar a alta hospitalar.'));
    } finally {
      setSalvando(false);
    }
  };

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissDangerAccent = { base: 'rose.600', _dark: 'rose.400' };
  const swissDangerInk = { base: 'rose.600', _dark: 'rose.500' };
  const swissDangerInkHover = { base: 'rose.700', _dark: 'rose.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={95}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissDangerAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="lg"
        maxH="92vh"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          align="flex-start"
          justify="space-between"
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
              color={swissDangerAccent}
              mb={1}
            >
              REVERSÃO • ALTA HOSPITALAR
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
              Cancelar Alta Hospitalar
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Reativar a mesma internação no setor e leito originais
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={onClose}
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box p={6} overflowY="auto" flex={1}>
          <chakra.form id="cancelar-alta-hospitalar-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={swissDangerAccent}
                  rounded="sm"
                  fontSize="xs"
                  align="flex-start"
                  gap={2.5}
                >
                  <Box mt={0.5} flexShrink={0}>
                    <Icon icon="lucide:alert-triangle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              {/* Dados do paciente e retorno */}
              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <Flex align="center" justify="space-between" gap={2} mb={3} flexWrap="wrap">
                  <Heading as="h3" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                    {registro.paciente.nome}
                  </Heading>
                  <Box
                    as="span"
                    px={2}
                    py={0.5}
                    rounded="sm"
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    color={swissFgSecondary}
                  >
                    Ficha #{registro.num_ficha}
                  </Box>
                </Flex>

                <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Setor de Retorno
                    </Text>
                    <Text fontSize="xs" color={swissFgPrimary} fontWeight="600" mt={0.5}>
                      {registro.setor?.nome || '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Leito de Retorno
                    </Text>
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      color={swissFgPrimary}
                      fontWeight="600"
                      mt={0.5}
                    >
                      {registro.leito?.numero ? `Leito ${registro.leito.numero}` : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Data/Hora da Alta Médica
                    </Text>
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      color={swissFgPrimary}
                      fontWeight="600"
                      mt={0.5}
                    >
                      {formatarDataHoraExibicao(registro.data_alta_medica)}
                    </Text>
                  </Box>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Data/Hora da Alta Hospitalar
                    </Text>
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      color={swissFgPrimary}
                      fontWeight="600"
                      mt={0.5}
                    >
                      {formatarDataHoraExibicao(registro.data_alta)}
                    </Text>
                  </Box>
                </Grid>
              </Box>

              {/* Aviso informativo */}
              <Flex
                px={3.5}
                py={2.5}
                rounded="sm"
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
                bg={{ base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.12)' }}
                color={{ base: 'amber.900', _dark: 'amber.200' }}
                fontSize="xs"
                align="flex-start"
                gap={2.5}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon icon="lucide:info" width={15} height={15} />
                </Box>
                <Text>
                  Nenhum novo registro de internação será criado. O paciente voltará ao mesmo setor e leito (desde que o leito esteja livre) e permanecerá aguardando nova confirmação da alta hospitalar.
                </Text>
              </Flex>

              {/* Motivo obrigatório */}
              <Box>
                <chakra.label
                  htmlFor="motivo-cancelamento-alta"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Motivo do cancelamento{' '}
                  <Box as="span" color={swissDangerAccent}>
                    *
                  </Box>
                </chakra.label>
                <Textarea
                  id="motivo-cancelamento-alta"
                  required
                  rows={3}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Descreva o motivo (ex.: procedimentos pendentes a serem realizados antes da saída definitiva)..."
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  fontSize="sm"
                  resize="none"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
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
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campo obrigatório
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={salvando}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Voltar
            </Button>
            <Button
              type="submit"
              form="cancelar-alta-hospitalar-form"
              disabled={salvando}
              h="36px"
              px={5}
              bg={swissDangerInk}
              _hover={{ bg: swissDangerInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {salvando ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:undo-2" width={15} height={15} />
              )}
              Confirmar Cancelamento
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
