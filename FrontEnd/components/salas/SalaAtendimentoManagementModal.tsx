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
  CONSULTORIO: { label: 'Consultório', colorPalette: 'brand' },
  TRIAGEM: { label: 'Triagem', colorPalette: 'emerald' },
  EXAME: { label: 'Exame', colorPalette: 'amber' },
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
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="xl"
          maxH="85vh"
          overflow="hidden"
        >
          {/* Cabeçalho Editorial */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="flex-start"
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <Box>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                ESTAÇÃO DE CHAMADA • PAINEL
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                mt={0.5}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Gerenciar Salas e Consultórios
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Cadastre consultórios médicos e salas de triagem para chamada no painel
              </Text>
            </Box>

            <HStack gap={2} flexShrink={0}>
              <Button
                type="button"
                size="sm"
                h="34px"
                px={3}
                rounded="sm"
                bg={{ base: 'brand.600', _dark: 'brand.500' }}
                _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                onClick={() => {
                  setSalaEditando(null);
                  setIsFormOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Nova Sala
              </Button>
              <IconButton
                type="button"
                variant="ghost"
                size="xs"
                h="30px"
                w="30px"
                minW="30px"
                aria-label="Fechar"
                onClick={onClose}
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Lista */}
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5} className="custom-scrollbar">
            {loading ? (
              <Stack gap={2.5}>
                <Skeleton h="54px" rounded="sm" />
                <Skeleton h="54px" rounded="sm" />
                <Skeleton h="54px" rounded="sm" />
              </Stack>
            ) : salas.length === 0 ? (
              <Flex direction="column" align="center" justify="center" py={12} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="sm"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  color="fg.muted"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:door-closed" width={22} height={22} />
                </Flex>
                <Text fontSize="xs" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.primary">
                  Nenhuma sala ou consultório cadastrado
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  Clique em &quot;Nova Sala&quot; para cadastrar o primeiro consultório ou sala de triagem.
                </Text>
              </Flex>
            ) : (
              <Stack gap={2}>
                {salas.map((sala) => {
                  const tipoInfo = TIPO_LABEL[sala.tipo] || TIPO_LABEL.CONSULTORIO;
                  return (
                    <Flex
                      key={sala.id}
                      align="center"
                      justify="space-between"
                      gap={3}
                      p={3.5}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ borderColor: 'border.strong' }}
                      transition="border-color 0.15s"
                    >
                      <Box minW={0}>
                        <HStack gap={2} wrap="wrap">
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                            {sala.nome}
                          </Text>
                          <Badge
                            colorPalette={tipoInfo.colorPalette}
                            variant="subtle"
                            rounded="sm"
                            fontFamily="mono"
                            px={1.5}
                            py={0}
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                          >
                            {tipoInfo.label}
                          </Badge>
                          {!sala.ativo && (
                            <Badge
                              colorPalette="rose"
                              variant="subtle"
                              rounded="sm"
                              fontFamily="mono"
                              px={1.5}
                              py={0}
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="uppercase"
                            >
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

                      <HStack gap={1} flexShrink={0}>
                        <IconButton
                          type="button"
                          variant="ghost"
                          size="xs"
                          h="30px"
                          w="30px"
                          minW="30px"
                          aria-label={`Editar ${sala.nome}`}
                          title="Editar"
                          onClick={() => {
                            setSalaEditando(sala);
                            setIsFormOpen(true);
                          }}
                          rounded="sm"
                          color="fg.muted"
                          _hover={{ color: { base: 'brand.600', _dark: 'brand.400' }, bg: 'bg.surface' }}
                        >
                          <Icon icon="lucide:pencil" width={14} height={14} />
                        </IconButton>
                        <IconButton
                          type="button"
                          variant="ghost"
                          size="xs"
                          h="30px"
                          w="30px"
                          minW="30px"
                          aria-label={`Excluir ${sala.nome}`}
                          title="Excluir"
                          onClick={() => setSalaParaExcluir(sala)}
                          rounded="sm"
                          color="fg.muted"
                          _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: 'bg.surface' }}
                        >
                          <Icon icon="lucide:trash-2" width={14} height={14} />
                        </IconButton>
                      </HStack>
                    </Flex>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="space-between"
            align="center"
            flexShrink={0}
          >
            <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted">
              {salas.length} {salas.length === 1 ? 'LOCAL CADASTRADO' : 'LOCAIS CADASTRADOS'}
            </Text>
            <Button
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
              onClick={onClose}
            >
              Fechar
            </Button>
          </Flex>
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
