'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  NativeSelect,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { salaAtendimentoService } from '@/services/salaAtendimentoService';
import {
  SalaAtendimento,
  TipoSalaAtendimento,
} from '@/types/assistencial/salaAtendimento';
import { getApiErrorMessage } from '@/utils/apiError';

interface SalaAtendimentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  salaParaEditar?: SalaAtendimento | null;
  tipoPadrao?: TipoSalaAtendimento;
}

export function SalaAtendimentoModal({
  isOpen,
  onClose,
  onSuccess,
  salaParaEditar,
  tipoPadrao = 'CONSULTORIO',
}: SalaAtendimentoModalProps) {
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoSalaAtendimento>(tipoPadrao);
  const [descricao, setDescricao] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErro('');
      if (salaParaEditar) {
        setNome(salaParaEditar.nome);
        setTipo(salaParaEditar.tipo);
        setDescricao(salaParaEditar.descricao || '');
        setAtivo(salaParaEditar.ativo);
      } else {
        setNome('');
        setTipo(tipoPadrao);
        setDescricao('');
        setAtivo(true);
      }
    }
  }, [isOpen, salaParaEditar, tipoPadrao]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('Informe o nome da sala ou consultório.');
      return;
    }

    try {
      setSalvando(true);
      setErro('');
      if (salaParaEditar) {
        await salaAtendimentoService.atualizar(salaParaEditar.id, {
          nome: nome.trim(),
          tipo,
          descricao: descricao.trim() || undefined,
          ativo,
        });
        toast.success('Sala/Consultório atualizado com sucesso!');
      } else {
        await salaAtendimentoService.criar({
          nome: nome.trim(),
          tipo,
          descricao: descricao.trim() || undefined,
        });
        toast.success('Sala/Consultório cadastrado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a sala/consultório.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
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
        >
          <Flex align="center" gap={3}>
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
              <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary">
                {salaParaEditar ? 'Editar Sala / Consultório' : 'Nova Sala / Consultório'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Local exibido no Painel de Atendimento ao chamar pacientes
              </Text>
            </Box>
          </Flex>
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
        </Flex>

        {/* Formulário */}
        <chakra.form onSubmit={handleSubmit} p={6}>
          <Stack gap={4}>
            {erro && (
              <Flex
                p={3}
                rounded="xl"
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                color={{ base: 'red.700', _dark: 'red.300' }}
                fontSize="xs"
                fontWeight="medium"
                align="center"
                gap={2}
              >
                <Icon icon="lucide:alert-circle" width={16} height={16} />
                <Text>{erro}</Text>
              </Flex>
            )}

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Nome da Sala / Consultório <Box as="span" color="red.500">*</Box>
              </Text>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Consultório 01, Sala de Triagem 01..."
                maxLength={80}
                required
                rounded="xl"
                fontSize="sm"
                bg="bg.surface"
                color="fg.primary"
              />
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Tipo <Box as="span" color="red.500">*</Box>
              </Text>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoSalaAtendimento)}
                  aria-required="true"
                  rounded="xl"
                  fontSize="sm"
                  h="40px"
                  bg="bg.surface"
                  color="fg.primary"
                >
                  <option value="CONSULTORIO">Consultório Médico</option>
                  <option value="TRIAGEM">Sala de Triagem</option>
                  <option value="EXAME">Sala de Exames</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Descrição (opcional)
              </Text>
              <Input
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: 1º andar - Ala A"
                maxLength={255}
                rounded="xl"
                fontSize="sm"
                bg="bg.surface"
                color="fg.primary"
              />
            </Box>

            {salaParaEditar && (
              <Flex
                align="center"
                justify="space-between"
                p={3}
                rounded="xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                    Sala Ativa
                  </Text>
                  <Text fontSize="11px" color="fg.muted">
                    Salas inativas não aparecem no seletor de chamada
                  </Text>
                </Box>
                <chakra.button
                  type="button"
                  onClick={() => setAtivo((prev) => !prev)}
                  px={3}
                  py={1}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="bold"
                  cursor="pointer"
                  bg={ativo ? 'emerald.600' : 'slate.400'}
                  color="white"
                >
                  {ativo ? 'Ativa' : 'Inativa'}
                </chakra.button>
              </Flex>
            )}

            <Flex justify="flex-end" gap={2.5} pt={2}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                disabled={salvando}
                rounded="xl"
                color="fg.secondary"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={salvando}
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                px={5}
                gap={2}
              >
                {salvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
                {salvando ? 'Salvando...' : 'Salvar'}
              </Button>
            </Flex>
          </Stack>
        </chakra.form>
      </Box>
    </Flex>
  );
}
