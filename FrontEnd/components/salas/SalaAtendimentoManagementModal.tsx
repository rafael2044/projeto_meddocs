'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { salaAtendimentoService } from '@/services/salaAtendimentoService';
import {
  SalaAtendimento,
  TipoSalaAtendimento,
} from '@/types/assistencial/salaAtendimento';
import { SalaAtendimentoModal } from './SalaAtendimentoModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { getApiErrorMessage } from '@/utils/apiError';

interface SalaAtendimentoManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  tipoPadrao?: TipoSalaAtendimento;
}

const TIPO_LABEL: Record<TipoSalaAtendimento, { label: string; colorPalette: string }> = {
  CONSULTORIO: { label: 'Consultório', colorPalette: 'blue' },
  TRIAGEM: { label: 'Triagem', colorPalette: 'emerald' },
  EXAME: { label: 'Exame', colorPalette: 'purple' },
};

export function SalaAtendimentoManagementModal({
  isOpen,
  onClose,
  onUpdate,
  tipoPadrao = 'CONSULTORIO',
}: SalaAtendimentoManagementModalProps) {
  const [salas, setSalas] = useState<SalaAtendimento[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [salaEditando, setSalaEditando] = useState<SalaAtendimento | null>(null);
  const [salaParaExcluir, setSalaParaExcluir] = useState<SalaAtendimento | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregarSalas = async () => {
    try {
      setLoading(true);
      const data = await salaAtendimentoService.listar();
      setSalas(data);
    } catch {
      toast.error('Erro ao carregar salas e consultórios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      carregarSalas();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const confirmarExclusao = async () => {
    if (!salaParaExcluir) return;
    try {
      setExcluindo(true);
      await salaAtendimentoService.excluir(salaParaExcluir.id);
      toast.success('Sala/Consultório excluído com sucesso!');
      setSalaParaExcluir(null);
      await carregarSalas();
      onUpdate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao excluir sala/consultório.'));
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={70}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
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
          maxW="xl"
          maxH="85vh"
          overflow="hidden"
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="space-between"
            bg="bg.subtle"
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
              >
                <Icon icon="lucide:door-open" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                  Gerenciar Salas e Consultórios
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  Cadastre consultórios médicos e salas de triagem para chamada no painel
                </Text>
              </Box>
            </HStack>

            <HStack gap={2}>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setSalaEditando(null);
                  setIsFormOpen(true);
                }}
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                px={3.5}
                fontSize="xs"
                fontWeight="semibold"
                gap={1.5}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Nova Sala
              </Button>
              <IconButton
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Fechar"
                onClick={onClose}
                rounded="xl"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Lista */}
          <Box flex={1} overflowY="auto" p={5}>
            {loading ? (
              <Stack gap={3}>
                <Skeleton h="58px" rounded="xl" />
                <Skeleton h="58px" rounded="xl" />
                <Skeleton h="58px" rounded="xl" />
              </Stack>
            ) : salas.length === 0 ? (
              <Flex direction="column" align="center" justify="center" py={12} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg="bg.subtle"
                  color="fg.muted"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:door-closed" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Nenhuma sala ou consultório cadastrado
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  Clique em &quot;Nova Sala&quot; para cadastrar o primeiro consultório ou sala de triagem.
                </Text>
              </Flex>
            ) : (
              <Stack gap={2.5}>
                {salas.map((sala) => {
                  const tipoInfo = TIPO_LABEL[sala.tipo] || TIPO_LABEL.CONSULTORIO;
                  return (
                    <Flex
                      key={sala.id}
                      align="center"
                      justify="space-between"
                      gap={3}
                      p={3.5}
                      rounded="xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Box minW={0}>
                        <HStack gap={2} wrap="wrap">
                          <Text fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
                            {sala.nome}
                          </Text>
                          <Badge colorPalette={tipoInfo.colorPalette} variant="subtle" rounded="full" px={2} py={0.5} fontSize="10px">
                            {tipoInfo.label}
                          </Badge>
                          {!sala.ativo && (
                            <Badge colorPalette="red" variant="subtle" rounded="full" px={2} py={0.5} fontSize="10px">
                              Inativa
                            </Badge>
                          )}
                        </HStack>
                        {sala.descricao && (
                          <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                            {sala.descricao}
                          </Text>
                        )}
                      </Box>

                      <HStack gap={1.5} flexShrink={0}>
                        <IconButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Editar ${sala.nome}`}
                          title="Editar"
                          onClick={() => {
                            setSalaEditando(sala);
                            setIsFormOpen(true);
                          }}
                          rounded="lg"
                          color="fg.muted"
                          _hover={{ color: 'blue.600', bg: 'bg.surface' }}
                        >
                          <Icon icon="lucide:pencil" width={15} height={15} />
                        </IconButton>
                        <IconButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Excluir ${sala.nome}`}
                          title="Excluir"
                          onClick={() => setSalaParaExcluir(sala)}
                          rounded="lg"
                          color="fg.muted"
                          _hover={{ color: 'red.600', bg: 'bg.surface' }}
                        >
                          <Icon icon="lucide:trash-2" width={15} height={15} />
                        </IconButton>
                      </HStack>
                    </Flex>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Flex>
      </Flex>

      <SalaAtendimentoModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={() => {
          carregarSalas();
          onUpdate();
        }}
        salaParaEditar={salaEditando}
        tipoPadrao={tipoPadrao}
      />

      <ConfirmDeleteModal
        isOpen={!!salaParaExcluir}
        onClose={() => setSalaParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Sala / Consultório"
        itemName={salaParaExcluir?.nome || ''}
        isLoading={excluindo}
      />
    </>
  );
}
