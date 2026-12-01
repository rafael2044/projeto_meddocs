'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  IconButton,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import { fichaExameService } from '@/services/fichaExameService';
import { usuarioService } from '@/services/usuarioService';

import { LaudoExame, LaudoExameFormData } from '@/types/assistencial/fichaExame';
import { Usuario } from '@/types/accounts/auth';

interface LaudoExameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  fichaExameId: number;
  laudoExistente?: LaudoExame | null;
}

export function LaudoExameModal({ isOpen, onClose, onSuccess, fichaExameId, laudoExistente }: LaudoExameModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [meuPerfil, setMeuPerfil] = useState<Usuario | null>(null);
  const [conteudo, setConteudo] = useState('');

  const isEdicao = !!laudoExistente;

  useEffect(() => {
    if (isOpen) {
      usuarioService.meuPerfil().then(res => setMeuPerfil(res)).catch(console.error);

      if (laudoExistente) {
        setConteudo(laudoExistente.conteudo || '');
      } else {
        setConteudo('');
      }
      setErro('');
    }
  }, [isOpen, laudoExistente]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const profissionalId = meuPerfil?.profissional_id;
    if (!profissionalId) return setErro('Profissional nao identificado no perfil.');

    setLoading(true);
    setErro('');

    try {
      const payload: LaudoExameFormData = {
        profissional_id: profissionalId,
        conteudo: conteudo || undefined
      };

      if (isEdicao && laudoExistente) {
        await fichaExameService.atualizar_laudo(laudoExistente.id, payload);
        toast.success('Laudo atualizado com sucesso!');
      } else {
        await fichaExameService.criar_laudo(fichaExameId, payload);
        toast.success('Laudo emitido com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail || 'Erro ao salvar laudo.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p="4"
    >
      <Flex
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <Flex
          px="6"
          py="5"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap="3">
            <Flex
              p="2"
              bg="brand.100"
              _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
              color="brand.600"
              rounded="lg"
              align="center"
              justify="center"
            >
              <Icon icon="mdi:file-text-outline" width={32} height={32} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary">
                {isEdicao ? 'Editar Laudo' : 'Emitir Laudo'}
              </Heading>
              <Text
                fontSize="xs"
                color="fg.muted"
                textTransform="uppercase"
                fontWeight="black"
                letterSpacing="widest"
                mt="0.5"
              >
                Laudo de Exame
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            color="fg.muted"
            _hover={{ color: 'red.500', bg: 'bg.muted' }}
            rounded="xl"
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={24} height={24} />
          </IconButton>
        </Flex>

        <Box p="6" overflowY="auto" flex="1">
          {erro && (
            <Flex
              mb="6"
              p="4"
              bg="red.50"
              _dark={{ bg: 'red.900/30', color: 'red.400', borderColor: 'red.800/50' }}
              color="red.600"
              borderWidth="1px"
              borderColor="red.200"
              rounded="xl"
              fontSize="sm"
              fontWeight="bold"
              align="center"
              gap="2"
            >
              <Icon icon="lucide:x" width={16} height={16} />
              <Text>{erro}</Text>
            </Flex>
          )}

          <chakra.form id="laudo-form" onSubmit={handleSubmit}>
            <Stack gap="6">
              {/* Profissional Logado */}
              {meuPerfil?.profissional && (
                <Box
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  p="4"
                >
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontWeight="black"
                    color="fg.muted"
                    textTransform="uppercase"
                    mb="1.5"
                    ml="1"
                  >
                    Profissional Responsavel
                  </Text>
                  <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                    Dr(a). {meuPerfil.profissional.nome}
                  </Text>
                  {meuPerfil.profissional.registro_conselho && (
                    <Text fontSize="10px" color="fg.muted" mt="0.5">
                      {meuPerfil.profissional.registro_conselho}
                    </Text>
                  )}
                </Box>
              )}

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontWeight="black"
                  color="fg.muted"
                  textTransform="uppercase"
                  mb="1.5"
                  ml="1"
                >
                  Conteudo do Laudo
                </Text>
                <Textarea
                  value={conteudo}
                  onChange={e => setConteudo(e.target.value)}
                  rows={20}
                  placeholder="Escreva o conteudo do laudo aqui..."
                  px="4"
                  py="2.5"
                  borderColor="border.input"
                  color="fg.primary"
                  bg="bg.surface"
                  rounded="xl"
                  fontSize="sm"
                  resize="vertical"
                  fontFamily="mono"
                  _focus={{
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        <Flex
          px="6"
          py="5"
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          gap="3"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            color="fg.muted"
            _hover={{ color: 'fg.primary' }}
            px="6"
            py="2.5"
            h="auto"
            fontWeight="black"
            fontSize="10px"
            textTransform="uppercase"
            letterSpacing="widest"
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="laudo-form"
            disabled={loading || !meuPerfil?.profissional_id}
            colorPalette="brand"
            rounded="xl"
            px="8"
            py="2.5"
            h="auto"
            fontWeight="black"
            fontSize="10px"
            textTransform="uppercase"
            letterSpacing="0.2em"
            shadow="md"
          >
            {loading ? <Spinner size="xs" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {isEdicao ? 'Atualizar Laudo' : 'Emitir Laudo'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
