'use client';

import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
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

export function AltaHospitalarModal({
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={95}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.65)"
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
        maxW="lg"
        maxH="92vh"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'emerald.100', _dark: 'emerald.900/30' }}
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:log-out" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Confirmar Alta Hospitalar
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Saída definitiva do paciente e liberação do leito
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box p={6} overflowY="auto" flex={1}>
          <chakra.form id="alta-hospitalar-form" onSubmit={handleSubmit}>
            <Stack gap={5}>
              {erro && (
                <Flex
                  p={3.5}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  bg={{ base: 'red.50', _dark: 'red.950/30' }}
                  color={{ base: 'red.700', _dark: 'red.300' }}
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                  <Text>{erro}</Text>
                </Flex>
              )}

              {/* Dados do paciente */}
              <Box
                p={4}
                rounded="xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" justify="space-between" gap={2} mb={3} flexWrap="wrap">
                  <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                    {registro.paciente.nome}
                  </Heading>
                  <Badge colorPalette="blue" variant="subtle" rounded="md" px={2} py={0.5} fontSize="11px">
                    Ficha #{registro.num_ficha}
                  </Badge>
                </Flex>

                <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3} fontSize="xs">
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Enfermaria / Setor</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {registro.setor?.nome || '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Leito Atual</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {registro.leito?.numero ? `Leito ${registro.leito.numero}` : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Condição de Alta</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {condicaoNome}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Data/Hora da Alta Médica</Text>
                    <Text color={{ base: 'emerald.700', _dark: 'emerald.400' }} fontWeight="bold" mt={0.5}>
                      {formatarDataHoraExibicao(registro.data_alta_medica)}
                    </Text>
                  </Box>
                  {registro.cid_alta && (
                    <Box gridColumn={{ sm: 'span 2' }}>
                      <Text color="fg.muted" fontWeight="medium">Diagnóstico Principal (CID)</Text>
                      <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                        {registro.cid_alta.codigo} - {registro.cid_alta.descricao}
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
                  fontSize="xs"
                  fontWeight="bold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Data e hora da saída hospitalar *
                </chakra.label>
                <Input
                  id="data-hora-saida-hospitalar"
                  type="datetime-local"
                  required
                  value={dataHoraSaida}
                  onChange={(e) => setDataHoraSaida(e.target.value)}
                  rounded="xl"
                  borderColor="border.strong"
                  bg="bg.surface"
                  color="fg.primary"
                  fontSize="sm"
                />
                <Text fontSize="11px" color="fg.muted" mt={1.5}>
                  Ao confirmar, o paciente será removido do quadro de internados e o leito será liberado automaticamente.
                </Text>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            rounded="xl"
            onClick={onClose}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="alta-hospitalar-form"
            colorPalette="emerald"
            size="sm"
            rounded="xl"
            px={5}
            disabled={salvando}
            gap={1.5}
          >
            {salvando ? (
              <Spinner size="xs" />
            ) : (
              <Icon icon="lucide:check-circle-2" width={16} height={16} />
            )}
            Confirmar Alta Hospitalar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
