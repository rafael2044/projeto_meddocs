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

export function CancelarAltaHospitalarModal({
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
          bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' }}
          borderBottomWidth="1px"
          borderColor={{ base: 'red.200', _dark: 'red.800/60' }}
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
              bg={{ base: 'red.100', _dark: 'red.900/50' }}
              color={{ base: 'red.600', _dark: 'red.300' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:undo-2" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Cancelar Alta Hospitalar
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Reativar a mesma internação no setor e leito originais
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
          <chakra.form id="cancelar-alta-hospitalar-form" onSubmit={handleSubmit}>
            <Stack gap={5}>
              {erro && (
                <Flex
                  p={3.5}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'red.300', _dark: 'red.700' }}
                  bg={{ base: 'red.50', _dark: 'red.950/40' }}
                  color={{ base: 'red.700', _dark: 'red.300' }}
                  fontSize="xs"
                  fontWeight="semibold"
                  align="flex-start"
                  gap={2}
                >
                  <Box mt={0.5} flexShrink={0}>
                    <Icon icon="lucide:alert-triangle" width={16} height={16} />
                  </Box>
                  <Text>{erro}</Text>
                </Flex>
              )}

              {/* Dados do paciente e retorno */}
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
                    <Text color="fg.muted" fontWeight="medium">Setor de Retorno</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {registro.setor?.nome || '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Leito de Retorno</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {registro.leito?.numero ? `Leito ${registro.leito.numero}` : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Data/Hora da Alta Médica</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {formatarDataHoraExibicao(registro.data_alta_medica)}
                    </Text>
                  </Box>
                  <Box>
                    <Text color="fg.muted" fontWeight="medium">Data/Hora da Alta Hospitalar</Text>
                    <Text color="fg.primary" fontWeight="semibold" mt={0.5}>
                      {formatarDataHoraExibicao(registro.data_alta)}
                    </Text>
                  </Box>
                </Grid>
              </Box>

              {/* Aviso informativo */}
              <Flex
                p={3.5}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                bg={{ base: 'amber.50', _dark: 'amber.950/30' }}
                color={{ base: 'amber.900', _dark: 'amber.200' }}
                fontSize="xs"
                align="flex-start"
                gap={2}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon icon="lucide:info" width={16} height={16} />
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
                  fontSize="xs"
                  fontWeight="bold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Motivo do cancelamento *
                </chakra.label>
                <Textarea
                  id="motivo-cancelamento-alta"
                  required
                  rows={3}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Descreva o motivo (ex.: procedimentos pendentes a serem realizados antes da saída definitiva)..."
                  rounded="xl"
                  borderColor="border.strong"
                  bg="bg.surface"
                  color="fg.primary"
                  fontSize="sm"
                  resize="none"
                />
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
            Voltar
          </Button>
          <Button
            type="submit"
            form="cancelar-alta-hospitalar-form"
            colorPalette="red"
            size="sm"
            rounded="xl"
            px={5}
            disabled={salvando}
            gap={1.5}
          >
            {salvando ? (
              <Spinner size="xs" />
            ) : (
              <Icon icon="lucide:undo-2" width={15} height={15} />
            )}
            Confirmar Cancelamento
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
