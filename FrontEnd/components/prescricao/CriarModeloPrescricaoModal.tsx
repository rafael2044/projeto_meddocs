'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { modeloPrescricaoService } from '@/services/modeloPrescricaoService';
import { ItemTipo } from '@/types/internacao/prescricao';

interface CriarModeloPrescricaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  itens: any[];
  orientacoesGerais: string;
}

export function CriarModeloPrescricaoModal({ isOpen, onClose, onSuccess, itens, orientacoesGerais }: CriarModeloPrescricaoModalProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSalvar() {
    if (!nome.trim()) {
      toast.error('Informe um nome para o modelo.');
      return;
    }

    if (itens.length === 0) {
      toast.error('Adicione pelo menos um item à prescrição antes de criar um modelo.');
      return;
    }

    try {
      setLoading(true);

      const itensFormatados = itens.map(it => ({
        item_tipo: it.item_tipo || it.itemTipo,
        produto_id: it.produto_id || null,
        exame_id: it.exame_id || null,
        procedimento_id: it.procedimento_id || null,
        monitorizacao_id: it.monitorizacao_id || null,
        especialidade_id: it.especialidade_id || null,
        inalador_id: it.inalador_id || null,
        hemocomponente_id: it.hemocomponente_id || null,
        item_nome: it.item_nome || it.medicamento_nome || '',
        detalhes_json: it.detalhes_json || null,
      }));

      await modeloPrescricaoService.criar({
        nome: nome.trim(),
        orientacoes_gerais: orientacoesGerais || undefined,
        itens: itensFormatados,
      });

      toast.success('Modelo de prescrição criado com sucesso!');
      setNome('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Erro ao criar modelo:', error);
      toast.error('Erro ao criar modelo de prescrição.');
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.7)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        borderWidth="1px"
        borderColor="border.subtle"
        overflow="hidden"
      >
        <Box bg="blue.600" p={4} color="white">
          <HStack gap={3}>
            <Icon icon="lucide:bookmark-plus" width={32} height={32} />
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="black" textTransform="uppercase" letterSpacing="tight">
                Criar Modelo
              </Heading>
              <Text fontSize="xs" opacity={0.8}>Salvar prescrição como modelo</Text>
            </Box>
          </HStack>
        </Box>

        <Box p={6}>
          <Box
            mb={4}
            p={4}
            bg={{ base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' }}
            borderWidth="1px"
            borderColor={{ base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
            rounded="xl"
          >
            <HStack align="flex-start" gap={3}>
              <Box color="amber.600" mt={0.5} flexShrink={0}>
                <Icon icon="lucide:info" width={20} height={20} />
              </Box>
              <Box>
                <Text fontSize="sm" fontWeight="bold" color={{ base: 'amber.800', _dark: 'amber.200' }}>
                  Sobre os Modelos
                </Text>
                <Text fontSize="xs" color={{ base: 'amber.700', _dark: 'amber.300' }} mt={1}>
                  A prescrição que você está criando será salva como um modelo pessoal. Você poderá utilizá-la como base para futuras prescrições.
                </Text>
              </Box>
            </HStack>
          </Box>

          <Box>
            <Text
              as="label"
              display="block"
              fontSize="0.625rem"
              fontWeight="black"
              color="fg.muted"
              textTransform="uppercase"
              letterSpacing="widest"
              mb={2}
            >
              Nome do Modelo
            </Text>
            <Input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Prescrição Padrão Pós-Operatório"
              px={4}
              py={3}
              bg={{ base: 'slate.50', _dark: 'slate.800' }}
              borderColor="border.subtle"
              rounded="xl"
              fontSize="sm"
              fontWeight="bold"
              color="fg.primary"
              maxLength={150}
              autoFocus
            />
            <Text fontSize="0.625rem" color="fg.muted" mt={1} ml={1}>
              {nome.length}/150 caracteres
            </Text>
          </Box>

          <Box mt={4} p={3} bg={{ base: 'slate.50', _dark: 'slate.800' }} rounded="xl">
            <Text
              fontSize="0.625rem"
              fontWeight="black"
              color="fg.muted"
              textTransform="uppercase"
              letterSpacing="widest"
              mb={2}
            >
              Resumo do Modelo
            </Text>
            <HStack gap={2}>
              <Box color="fg.muted">
                <Icon icon="lucide:file-text" width={16} height={16} />
              </Box>
              <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                {itens.length} {itens.length === 1 ? 'item' : 'itens'} será incluído no modelo
              </Text>
            </HStack>
          </Box>
        </Box>

        <Flex
          p={4}
          bg={{ base: 'slate.50', _dark: 'slate.950' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          gap={2}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={4}
            py={2.5}
            fontSize="sm"
            fontWeight="bold"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSalvar}
            disabled={!nome.trim() || loading}
            px={6}
            py={2.5}
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            fontSize="sm"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="widest"
            shadow="lg"
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:save" width={16} height={16} />
            )}
            Criar Modelo
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}
