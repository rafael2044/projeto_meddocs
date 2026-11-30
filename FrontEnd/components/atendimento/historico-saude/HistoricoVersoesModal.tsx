'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import type { TipoHistoricoSaude } from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { getApiErrorMessage } from '@/utils/apiError';

interface HistoricoVersoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  pacienteId: number;
  tipo: TipoHistoricoSaude | 'ALERGIA' | 'MEDICAMENTO_USO' | null;
  titulo: string;
}

function formatarDataHora(iso?: string) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('pt-BR');
}

export function HistoricoVersoesModal({
  isOpen,
  onClose,
  pacienteId,
  tipo,
  titulo,
}: HistoricoVersoesModalProps) {
  const [itens, setItens] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen || !tipo) return;
    let ativo = true;
    setCarregando(true);
    setErro('');
    historicoSaudeService
      .listarVersoes(pacienteId, tipo)
      .then((res) => {
        if (ativo) setItens(res || []);
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Erro ao carregar histórico.'));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [isOpen, pacienteId, tipo]);

  if (!isOpen || !tipo) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={135}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      color="fg.primary"
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="xl"
        maxH="85vh"
        direction="column"
        overflow="hidden"
      >
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={9}
              h={9}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:history" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Histórico — {titulo}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Registros anteriores salvos no prontuário
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            onClick={onClose}
            aria-label="Fechar"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <Box flex={1} overflowY="auto" p={5}>
          {carregando ? (
            <Flex align="center" justify="center" py={10} gap={3}>
              <Spinner size="sm" color="blue.500" />
              <Text fontSize="sm" color="fg.muted">Carregando histórico...</Text>
            </Flex>
          ) : erro ? (
            <Text fontSize="sm" color="red.500">{erro}</Text>
          ) : itens.length === 0 ? (
            <Text fontSize="sm" color="fg.muted" textAlign="center" py={8}>
              Nenhum registro histórico encontrado para esta seção.
            </Text>
          ) : (
            <Stack gap={3}>
              {itens.map((reg) => (
                <Box
                  key={reg.id}
                  p={3.5}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                >
                  <Flex justify="space-between" align="center" gap={2} mb={1.5} flexWrap="wrap">
                    <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                      {formatarDataHora(reg.criado_em)}
                      {reg.criado_por_nome ? ` · ${reg.criado_por_nome}` : ''}
                    </Text>
                    {'ativo' in reg && (
                      <Badge
                        colorPalette={reg.ativo ? 'green' : 'gray'}
                        variant="subtle"
                        rounded="full"
                        fontSize="10px"
                        px={2}
                      >
                        {reg.ativo ? 'Ativo' : 'Removido'}
                      </Badge>
                    )}
                  </Flex>

                  {tipo === 'ALERGIA' ? (
                    <Box>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        {reg.descricao} ({reg.categoria} · {reg.gravidade})
                      </Text>
                      {reg.reacao && (
                        <Text fontSize="11px" color="fg.secondary" mt={0.5}>
                          Reação: {reg.reacao}
                        </Text>
                      )}
                      {reg.observacoes && (
                        <Text fontSize="11px" color="fg.muted" mt={0.5}>
                          Obs.: {reg.observacoes}
                        </Text>
                      )}
                    </Box>
                  ) : tipo === 'MEDICAMENTO_USO' ? (
                    <Box>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        {reg.nome}
                      </Text>
                      <Text fontSize="11px" color="fg.secondary" mt={0.5}>
                        {[
                          reg.dose ? `${reg.dose}${reg.unidade ? ` ${reg.unidade}` : ''}` : null,
                          reg.via ? `Via ${reg.via}` : null,
                          reg.intervalo || null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Sem posologia informada'}
                      </Text>
                    </Box>
                  ) : (
                    <Box>
                      {Array.isArray(reg.itens) && reg.itens.length > 0 ? (
                        <Flex flexWrap="wrap" gap={1.5} mt={1}>
                          {reg.itens.map((item: string) => (
                            <Badge key={item} variant="subtle" colorPalette="blue" rounded="md" px={2} py={0.5} fontSize="11px">
                              {item}
                            </Badge>
                          ))}
                        </Flex>
                      ) : (
                        <Text fontSize="xs" color="fg.muted">Nenhum item marcado</Text>
                      )}
                      {reg.outros && (
                        <Text fontSize="11px" color="fg.secondary" mt={1.5}>
                          Outros: {reg.outros}
                        </Text>
                      )}
                    </Box>
                  )}
                </Box>
              ))}
            </Stack>
          )}
        </Box>

        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          flexShrink={0}
        >
          <Button type="button" size="sm" variant="outline" rounded="xl" onClick={onClose}>
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
