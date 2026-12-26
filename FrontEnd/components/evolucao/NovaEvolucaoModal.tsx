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
import { Evolucao, ModeloEvolucao, TipoEvolucao } from '@/types/internacao/evolucao';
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
  tipo?: TipoEvolucao;
}

export function NovaEvolucaoModal({ isOpen, onClose, onSuccess, internacaoId, tipo }: NovaEvolucaoModalProps) {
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
      const res = await evolucaoService.listar(internacaoId, 0, 15, undefined, undefined, undefined, undefined, tipo);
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
  }, [isOpen, internacaoId, tipo]);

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

      const response = await evolucaoService.criar(internacaoId, { descricao, ...(tipo ? { tipo } : {}) });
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
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="md"
        w="full"
        maxW="5xl"
        h={{ base: '95vh', lg: '750px' }}
        shadow="xl"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          align="flex-start"
          justify="space-between"
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          flexShrink={0}
        >
          <Box>
            <Text
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={0.5}
            >
              PRONTUÁRIO ASSISTENCIAL • NOVA EVOLUÇÃO
            </Text>
            <Heading
              as="h2"
              fontSize="20px"
              fontWeight="700"
              letterSpacing="-0.02em"
              color="fg.primary"
              lineHeight="1.2"
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {tipo === 'ENFERMAGEM' ? 'Registrar Evolução de Enfermagem' : 'Registrar Evolução'}
            </Heading>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            w="30px"
            h="30px"
            onClick={handleClose}
            aria-label="Fechar registro de evolução"
            color="fg.muted"
            rounded="sm"
            cursor="pointer"
            _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        <Flex direction={{ base: 'column', lg: 'row' }} flex={1} minH={0} overflow="hidden">
          {/* Lado Esquerdo: Histórico e Modelos */}
          <Flex
            direction="column"
            w={{ base: 'full', lg: 80 }}
            borderBottomWidth={{ base: '1px', lg: 0 }}
            borderRightWidth={{ base: 0, lg: '1px' }}
            borderColor="border.subtle"
            bg="bg.subtle"
            h={{ base: '33%', lg: 'full' }}
            minH={0}
            flexShrink={0}
          >
            {/* Tabs */}
            <Flex p={2} gap={1.5} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <chakra.button
                type="button"
                onClick={() => setTabAtiva('historico')}
                flex={1}
                display="flex"
                alignItems="center"
                justifyContent="center"
                gap={1.5}
                h="32px"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.08em"
                rounded="sm"
                cursor="pointer"
                transition="all 0.15s"
                bg={tabAtiva === 'historico' ? 'brand.600' : 'transparent'}
                color={tabAtiva === 'historico' ? 'white' : 'fg.muted'}
                _hover={tabAtiva === 'historico' ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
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
                gap={1.5}
                h="32px"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.08em"
                rounded="sm"
                cursor="pointer"
                transition="all 0.15s"
                bg={tabAtiva === 'modelos' ? 'brand.600' : 'transparent'}
                color={tabAtiva === 'modelos' ? 'white' : 'fg.muted'}
                _hover={tabAtiva === 'modelos' ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
              >
                <Icon icon="lucide:file-text" width={12} height={12} />
                Modelos
              </chakra.button>
            </Flex>

            {/* Listagem com Scroll Independente */}
            <Box
              flex={1}
              minH={0}
              overflowY="auto"
              p={{ base: 3, sm: 4 }}
              bg="bg.canvas"
            >
              {tabAtiva === 'historico' ? (
                <>
                  <HStack gap={2} mb={3}>
                    <Box color="fg.muted">
                      <Icon icon="lucide:history" width={13} height={13} />
                    </Box>
                    <Heading as="h3" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.1em">
                      Histórico Recente
                    </Heading>
                  </HStack>
                  {loadingHistorico ? (
                    <Flex justify="center" py={8}>
                      <Spinner size="md" color="brand.600" />
                    </Flex>
                  ) : historico.length === 0 ? (
                    <Box
                      textAlign="center"
                      py={8}
                      px={4}
                      borderWidth="1px"
                      borderStyle="dashed"
                      borderColor="border.subtle"
                      rounded="sm"
                    >
                      <Text fontFamily="mono" fontSize="10px" color="fg.muted" fontWeight="700" textTransform="uppercase">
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
                          rounded="sm"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          cursor="pointer"
                          transition="border-color 0.15s"
                          _hover={{ borderColor: 'brand.500' }}
                        >
                          <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="10px" fontWeight="700" color={{ base: 'brand.700', _dark: 'brand.300' }} mb={1}>
                            {new Date(evo.data_registro).toLocaleString('pt-BR')}
                          </Text>
                          <Text fontSize="11px" color="fg.muted" fontWeight="500" truncate mb={2}>
                            Por: {evo.profissional?.nome}
                          </Text>
                          <HStack gap={1} fontFamily="mono" fontSize="9px" color="fg.muted" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">
                            <Icon icon="lucide:copy" width={11} height={11} />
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
                    <Box color="fg.muted">
                      <Icon icon="lucide:file-text" width={13} height={13} />
                    </Box>
                    <Heading as="h3" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.1em">
                      Modelos Disponíveis
                    </Heading>
                  </HStack>
                  {loadingModelos ? (
                    <Flex justify="center" py={8}>
                      <Spinner size="md" color="brand.600" />
                    </Flex>
                  ) : modelos.length === 0 ? (
                    <Box
                      textAlign="center"
                      py={8}
                      px={4}
                      borderWidth="1px"
                      borderStyle="dashed"
                      borderColor="border.subtle"
                      rounded="sm"
                    >
                      <Text fontFamily="mono" fontSize="10px" color="fg.muted" fontWeight="700" textTransform="uppercase">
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
                          rounded="sm"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          cursor="pointer"
                          transition="border-color 0.15s"
                          _hover={{ borderColor: 'brand.500' }}
                        >
                          <Text fontSize="12px" fontWeight="700" color={{ base: 'brand.700', _dark: 'brand.300' }} mb={1}>
                            {modelo.titulo}
                          </Text>
                          <Text fontSize="11px" color="fg.muted" fontWeight="400" lineClamp={2} mb={2} fontStyle="italic">
                            &quot;{modelo.conteudo}&quot;
                          </Text>
                          <HStack gap={1} fontFamily="mono" fontSize="9px" color="fg.muted" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">
                            <Icon icon="lucide:copy" width={11} height={11} />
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
            minH={0}
            bg="bg.surface"
          >
            {erro && (
              <HStack
                mb={4}
                p={3}
                bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                rounded="sm"
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                fontSize="12px"
                fontWeight="600"
                gap={2}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <Flex direction="column" flex={1} minH={0} mb={{ base: 4, sm: 5 }}>
              <Flex justify="space-between" align="center" mb={2}>
                <Text
                  as="label"
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                >
                  {tipo === 'ENFERMAGEM' ? 'Descrição da Evolução de Enfermagem' : 'Descrição da Evolução Clínica'}{' '}
                  <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                </Text>
                <Text as="span" fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="10px" color="fg.muted" fontWeight="600" textTransform="uppercase">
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
                borderColor="border.subtle"
                rounded="sm"
                bg="bg.subtle"
                color="fg.primary"
                resize="none"
                fontSize="13px"
                lineHeight="relaxed"
                _focus={{
                  borderColor: 'brand.600',
                  bg: 'bg.surface',
                  outline: 'none',
                }}
                placeholder="Descreva detalhadamente a evolução do paciente ou use o histórico/modelos ao lado..."
              />
            </Flex>

            <Flex
              direction={{ base: 'column-reverse', sm: 'row' }}
              justify="flex-end"
              gap={2.5}
              flexShrink={0}
              pt={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
            >
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                h="36px"
                px={4}
                fontSize="12px"
                fontWeight="600"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="sm"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading || !descricao.trim()}
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                h="36px"
                px={5}
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                cursor="pointer"
                gap={1.5}
              >
                {loading ? (
                  <>
                    <Spinner size="xs" color="white" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Icon icon="lucide:save" width={15} height={15} />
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
          <Box color={{ base: 'rose.600', _dark: 'rose.400' }}>
            <Icon icon="lucide:alert-circle" width={40} height={40} />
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
          <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
            <Icon icon="lucide:save" width={40} height={40} />
          </Box>
        }
      >
        <Text>{tipo === 'ENFERMAGEM' ? 'Deseja realmente salvar esta evolução de enfermagem?' : 'Deseja realmente salvar esta evolução clínica?'}</Text>
        <Text mt={2} fontFamily="mono" fontSize="11px" color={{ base: 'rose.600', _dark: 'rose.400' }} fontWeight="700" textTransform="uppercase">
          Atenção: Após salva, a evolução não poderá ser alterada ou excluída.
        </Text>
      </InfoModal>
    </Flex>
  );
}
