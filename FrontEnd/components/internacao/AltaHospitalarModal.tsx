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
  Input,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { internacaoService } from '@/services/internacaoService';
import type { AltaQuadro } from '@/types/internacao/internacao';
import { getApiErrorMessage } from '@/utils/apiError';

interface AltaHospitalarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  registro: AltaQuadro | null;
}

function formatarDateTimeLocalAtual() {
  const agora = new Date();
  const offsetMs = agora.getTimezoneOffset() * 60000;
  return new Date(agora.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatarDataHoraExibicao(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function AltaHospitalarModal(props: AltaHospitalarModalProps) {
  return <Can permissions={['alta_hospitalar:pagina', 'alta_hospitalar:criar']} matchAll><ConteudoAltaHospitalarModal {...props} /></Can>;
}

function ConteudoAltaHospitalarModal({
  isOpen,
  onClose,
  onSuccess,
  registro,
}: AltaHospitalarModalProps) {
  const [dataHoraSaida, setDataHoraSaida] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && registro) {
      setDataHoraSaida(formatarDateTimeLocalAtual());
      setErro('');
    }
  }, [isOpen, registro]);

  if (!isOpen || !registro) return null;

  const condicaoNome = registro.condicao_alta_opcao?.nome || registro.condicao_alta || '—';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dataHoraSaida) {
      setErro('Informe a data e hora da saída hospitalar.');
      return;
    }

    setErro('');
    setSalvando(true);
    try {
      const isoSaida = new Date(dataHoraSaida).toISOString();
      await internacaoService.realizarAltaHospitalar(registro.id, isoSaida);
      toast.success('Alta hospitalar confirmada! Paciente removido do quadro e leito liberado.');
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível confirmar a alta hospitalar.'));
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
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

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
        borderTopColor={swissAccent}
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
              color={swissAccent}
              mb={1}
            >
              INTERNAÇÃO • ALTA HOSPITALAR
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
              Confirmar Alta Hospitalar
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Saída definitiva do paciente e liberação do leito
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
          <chakra.form id="alta-hospitalar-form" onSubmit={handleSubmit}>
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
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                >
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              {/* Dados do paciente */}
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
                      Enfermaria / Setor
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
                      Leito Atual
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
                      Condição de Alta
                    </Text>
                    <Text fontSize="xs" color={swissFgPrimary} fontWeight="600" mt={0.5}>
                      {condicaoNome}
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
                      color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                      fontWeight="700"
                      mt={0.5}
                    >
                      {formatarDataHoraExibicao(registro.data_alta_medica)}
                    </Text>
                  </Box>
                  {registro.cid_alta && (
                    <Box gridColumn={{ sm: 'span 2' }}>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Diagnóstico Principal (CID)
                      </Text>
                      <Text fontSize="xs" color={swissFgPrimary} fontWeight="600" mt={0.5}>
                        <Box as="span" fontFamily="mono" fontVariantNumeric="tabular-nums">
                          {registro.cid_alta.codigo}
                        </Box>{' '}
                        - {registro.cid_alta.descricao}
                      </Text>
                    </Box>
                  )}
                </Grid>
              </Box>

              {/* Campo Data e Hora da Saída Hospitalar */}
              <Box>
                <chakra.label
                  htmlFor="data-hora-saida-hospitalar"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Data e hora da saída hospitalar{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                <Input
                  id="data-hora-saida-hospitalar"
                  type="datetime-local"
                  required
                  value={dataHoraSaida}
                  onChange={(e) => setDataHoraSaida(e.target.value)}
                  h="38px"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  fontSize="sm"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              {/* Aviso operacional */}
              <Flex
                px={3.5}
                py={2.5}
                bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                color={{ base: 'emerald.900', _dark: 'emerald.200' }}
                rounded="sm"
                fontSize="xs"
                align="flex-start"
                gap={2.5}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon icon="lucide:info" width={15} height={15} />
                </Box>
                <Text>
                  Ao confirmar, o paciente será removido do quadro de internados e o leito será liberado automaticamente.
                </Text>
              </Flex>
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
              Cancelar
            </Button>
            <Button
              type="submit"
              form="alta-hospitalar-form"
              disabled={salvando}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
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
                <Icon icon="lucide:check-circle-2" width={15} height={15} />
              )}
              Confirmar Alta Hospitalar
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
