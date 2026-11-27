'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  VStack,
  HStack,
  Skeleton,
} from '@chakra-ui/react';
import { guicheService } from '@/services/guicheService';
import { Guiche } from '@/types/assistencial/guiche';
import { GuicheModal } from './GuicheModal';

interface GuicheManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GuicheManagementModal({ isOpen, onClose }: GuicheManagementModalProps) {
  const [guiches, setGuiches] = useState<Guiche[]>([]);
  const [loading, setLoading] = useState(false);
  const [isGuicheModalOpen, setIsGuicheModalOpen] = useState(false);
  const [guicheParaEditar, setGuicheParaEditar] = useState<Guiche | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      carregarGuiches();
    }
  }, [isOpen]);

  async function carregarGuiches() {
    setLoading(true);
    try {
      const dados = await guicheService.listar();
      setGuiches(dados);
    } catch {
      toast.error('Erro ao carregar guichês.');
    } finally {
      setLoading(false);
    }
  }

  const handleNovoGuiche = () => {
    setGuicheParaEditar(null);
    setIsGuicheModalOpen(true);
  };

  const handleEditarGuiche = (guiche: Guiche) => {
    setGuicheParaEditar(guiche);
    setIsGuicheModalOpen(true);
  };

  const handleExcluirGuiche = async (id: number) => {
    try {
      await guicheService.excluir(id);
      setGuiches((prev) => prev.filter((g) => g.id !== id));
      setConfirmDeleteId(null);
      toast.success('Guichê excluído com sucesso!');
    } catch (error: unknown) {
      const message =
        error instanceof Error && 'response' in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : 'Erro ao excluir guichê.';
      toast.error(message || 'Erro ao excluir guichê.');
    }
  };

  const handleGuicheSaved = () => {
    carregarGuiches();
  };

  if (!isOpen) return null;

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={50}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(4px)"
        p={4}
      >
        <Flex
          bg="bg.surface"
          rounded="3xl"
          boxShadow="2xl"
          w="full"
          maxW="2xl"
          maxH="85vh"
          direction="column"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* Header */}
          <Flex
            px={8}
            py={6}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="space-between"
            bg="bg.subtle"
            flexShrink={0}
          >
            <Flex align="center" gap={4}>
              <Flex
                p={2.5}
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                rounded="xl"
                align="center"
                justify="center"
              >
                <Icon icon="lucide:settings" width={24} height={24} />
              </Flex>
              <Box>
                <Heading size="md" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                  Gerenciar Guichês
                </Heading>
                <Text fontSize="9px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="0.2em">
                  {guiches.length} guichê(s) cadastrado(s)
                </Text>
              </Box>
            </Flex>
            <HStack gap={3}>
              <Button
                type="button"
                onClick={handleNovoGuiche}
                px={4}
                py={2.5}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                boxShadow="md"
                gap={2}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Novo Guichê
              </Button>
              <IconButton
                type="button"
                aria-label="Fechar modal"
                variant="ghost"
                size="sm"
                rounded="xl"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                onClick={onClose}
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Lista de Guichês */}
          <Box flex="1" overflowY="auto" p={6}>
            {loading ? (
              <VStack gap={4} align="stretch">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} h={20} w="full" rounded="2xl" />
                ))}
              </VStack>
            ) : guiches.length === 0 ? (
              <VStack py={20} color="fg.muted" gap={0}>
                <Box mb={4} opacity={0.2}>
                  <Icon icon="lucide:monitor" width={64} height={64} />
                </Box>
                <Text fontWeight="black" textTransform="uppercase" letterSpacing="widest" fontSize="xs">
                  Nenhum guichê cadastrado
                </Text>
                <Text fontSize="10px" color="fg.muted" mt={2}>
                  Clique em &quot;Novo Guichê&quot; para cadastrar
                </Text>
              </VStack>
            ) : (
              <VStack gap={3} align="stretch">
                {guiches.map((guiche) => (
                  <Flex
                    key={guiche.id}
                    p={5}
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="2xl"
                    align="center"
                    justify="space-between"
                    _hover={{ borderColor: 'blue.500', boxShadow: 'md' }}
                    transition="all 0.2s"
                    boxShadow="sm"
                  >
                    <Flex align="center" gap={4}>
                      <Flex
                        h={12}
                        w={12}
                        align="center"
                        justify="center"
                        rounded="xl"
                        bg={
                          guiche.ativo
                            ? { base: 'emerald.100', _dark: 'emerald.950' }
                            : 'bg.muted'
                        }
                        color={
                          guiche.ativo
                            ? { base: 'emerald.600', _dark: 'emerald.400' }
                            : 'fg.muted'
                        }
                      >
                        <Icon icon="lucide:monitor" width={24} height={24} />
                      </Flex>
                      <Box>
                        <Text
                          fontSize="md"
                          fontWeight="black"
                          color="fg.primary"
                          textTransform="uppercase"
                          letterSpacing="tight"
                          lineHeight="none"
                          mb={1}
                        >
                          {guiche.nome}
                        </Text>
                        <HStack gap={2}>
                          <Box
                            as="span"
                            fontSize="8px"
                            fontWeight="black"
                            px={1.5}
                            py={0.5}
                            rounded="sm"
                            textTransform="uppercase"
                            letterSpacing="widest"
                            bg={guiche.ativo ? 'emerald.500' : 'slate.400'}
                            color="white"
                          >
                            {guiche.ativo ? 'ATIVO' : 'INATIVO'}
                          </Box>
                          {guiche.descricao && (
                            <Text as="span" fontSize="10px" fontWeight="bold" color="fg.muted">
                              {guiche.descricao}
                            </Text>
                          )}
                        </HStack>
                      </Box>
                    </Flex>

                    <HStack gap={2}>
                      <IconButton
                        type="button"
                        aria-label="Editar guichê"
                        title="Editar guichê"
                        size="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        color="fg.muted"
                        _hover={{
                          color: 'blue.600',
                          borderColor: 'blue.300',
                          bg: { base: 'blue.50', _dark: 'blue.950' },
                        }}
                        boxShadow="sm"
                        onClick={() => handleEditarGuiche(guiche)}
                      >
                        <Icon icon="lucide:pencil" width={16} height={16} />
                      </IconButton>

                      {confirmDeleteId === guiche.id ? (
                        <HStack gap={1}>
                          <IconButton
                            type="button"
                            aria-label="Confirmar exclusão"
                            title="Confirmar exclusão"
                            size="sm"
                            rounded="xl"
                            bg="red.500"
                            _hover={{ bg: 'red.600' }}
                            color="white"
                            onClick={() => handleExcluirGuiche(guiche.id)}
                          >
                            <Icon icon="lucide:check" width={16} height={16} />
                          </IconButton>
                          <IconButton
                            type="button"
                            aria-label="Cancelar"
                            title="Cancelar"
                            size="sm"
                            rounded="xl"
                            bg="bg.muted"
                            color="fg.muted"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            <Icon icon="lucide:x" width={16} height={16} />
                          </IconButton>
                        </HStack>
                      ) : (
                        <IconButton
                          type="button"
                          aria-label="Excluir guichê"
                          title="Excluir guichê"
                          size="sm"
                          rounded="xl"
                          bg="bg.surface"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          color="fg.muted"
                          _hover={{
                            color: 'red.600',
                            borderColor: 'red.300',
                            bg: { base: 'red.50', _dark: 'red.950' },
                          }}
                          boxShadow="sm"
                          onClick={() => setConfirmDeleteId(guiche.id)}
                        >
                          <Icon icon="lucide:trash-2" width={16} height={16} />
                        </IconButton>
                      )}
                    </HStack>
                  </Flex>
                ))}
              </VStack>
            )}
          </Box>

          {/* Footer */}
          <Flex
            px={8}
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            flexShrink={0}
          >
            <Button
              type="button"
              onClick={onClose}
              px={6}
              py={2.5}
              h="auto"
              bg="bg.muted"
              color="fg.secondary"
              rounded="xl"
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              _hover={{ opacity: 0.85 }}
            >
              Fechar
            </Button>
          </Flex>
        </Flex>
      </Flex>

      {/* Modal de Cadastro/Edição */}
      <GuicheModal
        isOpen={isGuicheModalOpen}
        onClose={() => setIsGuicheModalOpen(false)}
        onGuicheSaved={handleGuicheSaved}
        guicheParaEditar={guicheParaEditar}
      />
    </>
  );
}
