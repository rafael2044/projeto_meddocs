import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { evolucaoService } from '@/services/evolucaoService';
import { modeloEvolucaoService } from '@/services/modeloEvolucaoService';
import { usuarioService } from '@/services/usuarioService';
import { Evolucao, ModeloEvolucao } from '@/types/internacao/evolucao';
import { InfoModal } from '@/components/InfoModal';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';

interface NovaEvolucaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (novaEvolucao?: Evolucao) => void;
  internacaoId: number;
}

export function NovaEvolucaoModal({ isOpen, onClose, onSuccess, internacaoId }: NovaEvolucaoModalProps) {
  const [descricao, setDescricao] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  const [tabAtiva, setTabAtiva] = useState<'historico' | 'modelos'>('historico');

  const [loadingHistorico, setLoadingHistorico] = useState(false);
  const [historico, setHistorico] = useState<Evolucao[]>([]);

  const [loadingModelos, setLoadingModelos] = useState(false);
  const [modelos, setModelos] = useState<ModeloEvolucao[]>([]);

  const [erro, setErro] = useState('');

  async function carregarHistoricoRecente() {
    try {
      setLoadingHistorico(true);
      const res = await evolucaoService.listar(internacaoId, 0, 15); // Aumentado o limite para testar scroll
      setHistorico(res.dados);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar histórico: ' + (axiosError.response?.data.detail || axiosError.message));
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoadingHistorico(false);
    }
  }

  async function carregarModeloPorConselho() {
    try {
      setLoadingModelos(true);

      const usuario = await usuarioService.meuPerfil();

      if (usuario && usuario.profissional && usuario.profissional.conselho_id) {
        try {
          const resModelos = await modeloEvolucaoService.listar(0, 50, usuario.profissional.conselho_id);
          setModelos(resModelos.dados);
        } catch (error) {
          const axiosError = error as AxiosError<ErrorResponse>;
          toast.error('Erro ao carregar modelos: ' + (axiosError.response?.data.detail || axiosError.message));
          console.error('Erro ao carregar modelos:', error);
        }
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar modelos: ' + (axiosError.response?.data.detail || axiosError.message));
      console.error('Erro ao carregar modelos:', error);
    } finally {
      setLoadingModelos(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      carregarHistoricoRecente();
      carregarModeloPorConselho();
    }
  }, [isOpen]);

  function handleCopiarConteudo(conteudo: string) {
    if (descricao.trim()) {
      setDescricao((prev) => prev + '\n\n' + conteudo);
    } else {
      setDescricao(conteudo);
    }
  }

  function handleClose() {
    if (descricao.trim()) {
      setShowCloseConfirm(true);
    } else {
      onClose();
    }
  }

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!descricao.trim()) return setErro('A descrição é obrigatória.');
    setShowSaveConfirm(true);
  }

  async function handleConfirmSave() {
    try {
      setLoading(true);
      setErro('');

      const response = await evolucaoService.criar(internacaoId, { descricao });
      const novaEvolucaoCriada = response;

      setDescricao('');
      onSuccess(novaEvolucaoCriada);
      setShowSaveConfirm(false);
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao registrar evolução.');
      setShowSaveConfirm(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      p={{ base: 2, sm: 4 }}
      bg="rgba(0, 0, 0, 0.6)"
      backdropFilter="blur(4px)"
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        w="full"
        maxW="5xl"
        h={{ base: '95vh', lg: '750px' }}
        shadow="2xl"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Cabeçalho */}
        <Flex
          align="center"
          justify="space-between"
          p={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
          flexShrink={0}
        >
          <HStack gap={2}>
            <Box color="blue.600">
              <Icon icon="lucide:save" width={20} height={20} />
            </Box>
            <Heading as="h2" fontSize={{ base: 'md', sm: 'lg' }} fontWeight="bold" color="fg.primary">
              Registrar Evolução
            </Heading>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            onClick={handleClose}
            aria-label="Fechar registro de evolução"
            color="slate.400"
            rounded="lg"
            _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' } }}
          >
            <Icon icon="lucide:x" width={22} height={22} />
          </IconButton>
        </Flex>

        <Flex direction={{ base: 'column', lg: 'row' }} flex={1} overflow="hidden">
          {/* Lado Esquerdo: Histórico e Modelos */}
          <Flex
            direction="column"
            w={{ base: 'full', lg: 80 }}
            borderBottomWidth={{ base: '1px', lg: 0 }}
            borderRightWidth={{ base: 0, lg: '1px' }}
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(15, 23, 42, 0.5)' }}
            h={{ base: '33%', lg: 'full' }}
            flexShrink={0}
          >
            {/* Tabs */}
            <Flex p={2} gap={2} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <chakra.button
                type="button"
                onClick={() => setTabAtiva('historico')}
                flex={1}
                display="flex"
                alignItems="center"
                justifyContent="center"
                gap={2}
                py={2}
                fontSize="10px"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="widest"
                rounded="lg"
                cursor="pointer"
                transition="all 0.15s"
                bg={tabAtiva === 'historico' ? 'blue.600' : 'transparent'}
                color={tabAtiva === 'historico' ? 'white' : 'fg.muted'}
                shadow={tabAtiva === 'historico' ? 'md' : 'none'}
                _hover={tabAtiva === 'historico' ? undefined : { bg: { base: 'slate.200', _dark: 'slate.800' } }}
              >
                <Icon icon="lucide:history" width={12} height={12} />
                Histórico
              </chakra.button>
              <chakra.button
                type="button"
                onClick={() => setTabAtiva('modelos')}
                flex={1}
                display="flex"
                alignItems="center"
                justifyContent="center"
                gap={2}
                py={2}
                fontSize="10px"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="widest"
                rounded="lg"
                cursor="pointer"
                transition="all 0.15s"
                bg={tabAtiva === 'modelos' ? 'blue.600' : 'transparent'}
                color={tabAtiva === 'modelos' ? 'white' : 'fg.muted'}
                shadow={tabAtiva === 'modelos' ? 'md' : 'none'}
                _hover={tabAtiva === 'modelos' ? undefined : { bg: { base: 'slate.200', _dark: 'slate.800' } }}
              >
                <Icon icon="lucide:file-text" width={12} height={12} />
                Modelos
              </chakra.button>
            </Flex>

            {/* Listagem com Scroll Independente */}
            <Box
              flex={1}
              overflowY="auto"
              p={{ base: 3, sm: 4 }}
              bg={{ base: 'white', _dark: 'rgba(15, 23, 42, 0.4)' }}
            >
              {tabAtiva === 'historico' ? (
                <>
                  <HStack gap={2} mb={3}>
                    <Box color="slate.400">
                      <Icon icon="lucide:history" width={14} height={14} />
                    </Box>
                    <Heading as="h3" fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                      Histórico Recente
                    </Heading>
                  </HStack>
                  {loadingHistorico ? (
                    <Flex justify="center" py={8}>
                      <Spinner size="md" color="blue.500" />
                    </Flex>
                  ) : historico.length === 0 ? (
                    <Box
                      textAlign="center"
                      py={8}
                      px={4}
                      borderWidth="2px"
                      borderStyle="dashed"
                      borderColor="border.subtle"
                      rounded="xl"
                    >
                      <Text fontSize="10px" color="slate.400" fontWeight="bold" textTransform="uppercase" letterSpacing="tighter">
                        Sem evoluções anteriores.
                      </Text>
                    </Box>
                  ) : (
                    <Stack gap={2}>
                      {historico.map((evo) => (
                        <chakra.button
                          key={evo.id}
                          type="button"
                          onClick={() => handleCopiarConteudo(evo.descricao)}
                          w="full"
                          textAlign="left"
                          p={3}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg={{ base: 'white', _dark: 'slate.800' }}
                          shadow="sm"
                          cursor="pointer"
                          transition="all 0.15s"
                          _hover={{ borderColor: { base: 'blue.400', _dark: 'blue.500' } }}
                        >
                          <Text fontSize="10px" fontWeight="bold" color={{ base: 'blue.600', _dark: 'blue.400' }} mb={1}>
                            {new Date(evo.data_registro).toLocaleString('pt-BR')}
                          </Text>
                          <Text fontSize="10px" color="fg.muted" fontWeight="medium" truncate mb={2}>
                            Por: {evo.profissional?.nome}
                          </Text>
                          <HStack gap={1} fontSize="9px" color="slate.400" fontWeight="bold" textTransform="uppercase">
                            <Icon icon="lucide:copy" width={12} height={12} />
                            <Text as="span">Copiar conteúdo</Text>
                          </HStack>
                        </chakra.button>
                      ))}
                    </Stack>
                  )}
                </>
              ) : (
                <>
                  <HStack gap={2} mb={3}>
                    <Box color="slate.400">
                      <Icon icon="lucide:file-text" width={14} height={14} />
                    </Box>
                    <Heading as="h3" fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                      Modelos Disponíveis
                    </Heading>
                  </HStack>
                  {loadingModelos ? (
                    <Flex justify="center" py={8}>
                      <Spinner size="md" color="blue.500" />
                    </Flex>
                  ) : modelos.length === 0 ? (
                    <Box
                      textAlign="center"
                      py={8}
                      px={4}
                      borderWidth="2px"
                      borderStyle="dashed"
                      borderColor="border.subtle"
                      rounded="xl"
                    >
                      <Text fontSize="10px" color="slate.400" fontWeight="bold" textTransform="uppercase" letterSpacing="tighter">
                        Nenhum modelo para sua área.
                      </Text>
                    </Box>
                  ) : (
                    <Stack gap={2}>
                      {modelos.map((modelo) => (
                        <chakra.button
                          key={modelo.id}
                          type="button"
                          onClick={() => handleCopiarConteudo(modelo.conteudo)}
                          w="full"
                          textAlign="left"
                          p={3}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg={{ base: 'white', _dark: 'slate.800' }}
                          shadow="sm"
                          cursor="pointer"
                          transition="all 0.15s"
                          _hover={{ borderColor: { base: 'blue.400', _dark: 'blue.500' } }}
                        >
                          <Text fontSize="10px" fontWeight="bold" color={{ base: 'blue.600', _dark: 'blue.400' }} mb={1}>
                            {modelo.titulo}
                          </Text>
                          <Text fontSize="10px" color="fg.muted" fontWeight="medium" lineClamp={2} mb={2} fontStyle="italic">
                            &quot;{modelo.conteudo}&quot;
                          </Text>
                          <HStack gap={1} fontSize="9px" color="slate.400" fontWeight="bold" textTransform="uppercase">
                            <Icon icon="lucide:copy" width={12} height={12} />
                            <Text as="span">Usar modelo</Text>
                          </HStack>
                        </chakra.button>
                      ))}
                    </Stack>
                  )}
                </>
              )}
            </Box>
          </Flex>

          {/* Lado Direito: Formulário */}
          <chakra.form
            onSubmit={handleSubmit}
            flex={1}
            p={{ base: 4, sm: 6 }}
            display="flex"
            flexDirection="column"
            minW={0}
            bg="bg.surface"
          >
            {erro && (
              <HStack
                mb={4}
                p={3}
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'red.100', _dark: 'rgba(127, 29, 29, 0.3)' }}
                rounded="xl"
                color={{ base: 'red.600', _dark: 'red.400' }}
                fontSize="sm"
                gap={2}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <Flex direction="column" flex={1} mb={{ base: 4, sm: 6 }}>
              <Flex justify="space-between" align="center" mb={2}>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontWeight="bold"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="widest"
                >
                  Descrição da Evolução Clínica
                </Text>
                <Text as="span" fontSize="10px" color="slate.400" fontWeight="medium" textTransform="uppercase">
                  {descricao.length} caracteres
                </Text>
              </Flex>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                flex={1}
                w="full"
                p={4}
                borderWidth="1px"
                borderColor={{ base: 'slate.200', _dark: 'slate.700' }}
                rounded="xl"
                bg={{ base: 'slate.50', _dark: 'rgba(15, 23, 42, 0.5)' }}
                color="fg.primary"
                resize="none"
                fontSize="sm"
                lineHeight="relaxed"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
                placeholder="Descreva detalhadamente a evolução do paciente ou use o histórico/modelos ao lado..."
              />
            </Flex>

            <Flex
              direction={{ base: 'column-reverse', sm: 'row' }}
              justify="flex-end"
              gap={3}
              flexShrink={0}
              pt={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
            >
              <Button
                type="button"
                variant="ghost"
                onClick={handleClose}
                px={6}
                py={2.5}
                fontSize="sm"
                fontWeight="bold"
                color="fg.muted"
                rounded="xl"
                _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading || !descricao.trim()}
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                _disabled={{
                  bg: { base: 'slate.300', _dark: 'slate.800' },
                  color: 'slate.500',
                }}
                color="white"
                px={8}
                py={2.5}
                rounded="xl"
                fontSize="sm"
                fontWeight="bold"
                shadow="lg"
              >
                {loading ? (
                  <>
                    <Spinner size="xs" color="white" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Icon icon="lucide:save" width={16} height={16} />
                    Salvar Evolução
                  </>
                )}
              </Button>
            </Flex>
          </chakra.form>
        </Flex>
      </Flex>

      <InfoModal
        isOpen={showCloseConfirm}
        onClose={() => setShowCloseConfirm(false)}
        title="Descartar alterações?"
        onConfirm={() => {
          setShowCloseConfirm(false);
          setDescricao('');
          onClose();
        }}
        confirmText="Sim, descartar"
        cancelText="Continuar editando"
        confirmButtonColor="red"
        icon={
          <Box color="red.500">
            <Icon icon="lucide:alert-circle" width={48} height={48} />
          </Box>
        }
      >
        <Text>Você tem informações preenchidas. Se fechar agora, elas serão perdidas.</Text>
      </InfoModal>

      <InfoModal
        isOpen={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        title="Confirmar Registro"
        onConfirm={handleConfirmSave}
        confirmText="Sim, salvar evolução"
        cancelText="Revisar"
        isLoading={loading}
        icon={
          <Box color="blue.500">
            <Icon icon="lucide:save" width={48} height={48} />
          </Box>
        }
      >
        <Text>Deseja realmente salvar esta evolução clínica?</Text>
        <Text mt={2} fontSize="xs" color="red.500" fontWeight="bold" textTransform="uppercase" letterSpacing="tight">
          Atenção: Após salva, a evolução não poderá ser alterada ou excluída.
        </Text>
      </InfoModal>
    </Flex>
  );
}
