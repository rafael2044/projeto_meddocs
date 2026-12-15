'use client';

import { use, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { maskCPF } from '@/utils/masks';
import { StatusFichaExame, ModalidadeExame } from '@/types/assistencial/fichaExame';
import { useSalaExame } from './useSalaExame';
import { LaudoViewModal } from '@/components/ficha-exame/LaudoViewModal';

const statusColorPalettes: Record<StatusFichaExame, string> = {
  ABERTA: 'brand',
  EM_ANDAMENTO: 'amber',
  LAUDO_EMITIDO: 'purple',
  FINALIZADA: 'emerald',
  CANCELADA: 'rose',
};

const statusLabels: Record<StatusFichaExame, string> = {
  ABERTA: 'Aberta',
  EM_ANDAMENTO: 'Em Andamento',
  LAUDO_EMITIDO: 'Laudo Emitido',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

export default function SalaExamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const fichaId = Number(id);
  const router = useRouter();

  const {
    ficha,
    loading,
    erro,
    meuPerfil,
    conteudo, setConteudo,
    laudoExistente,
    salvando,
    finalizando,
    modelosLaudo,
    modeloSelecionado,
    laudoFinalizadoId,
    aplicarModelo,
    limparTemplate,
    handleSalvarLaudo,
    handleCancelarFicha
  } = useSalaExame(fichaId);

  const modelosLaudoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '0', label: 'Selecione um template...' },
          ...modelosLaudo.map((m) => ({
            value: String(m.id),
            label: `${m.nome}${m.descricao ? ` - ${m.descricao}` : ''}`,
          })),
        ],
      }),
    [modelosLaudo]
  );

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return '';
    const hoje = new Date();
    const nascimento = new Date(dataStr);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) idade--;
    return `${idade} anos`;
  };

  return (
    <ProtectedRoute permission='ficha_exame:pagina'>
      {loading ? (
        <Flex
          minH="60vh"
          direction="column"
          align="center"
          justify="center"
          color="fg.muted"
          gap="3"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Spinner size="lg" color="brand.600" borderWidth="2.5px" />
          <Text fontFamily="mono" fontSize="11px" fontWeight="600" letterSpacing="0.12em" textTransform="uppercase" color="fg.muted">
            Carregando sala de exame...
          </Text>
        </Flex>
      ) : erro || !ficha ? (
        <Flex
          minH="60vh"
          direction="column"
          align="center"
          justify="center"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="md"
          p="8"
          textAlign="center"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Flex
            w="12"
            h="12"
            rounded="sm"
            bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
            color={{ base: 'rose.600', _dark: 'rose.400' }}
            align="center"
            justify="center"
            mb="3"
          >
            <Icon icon="lucide:alert-triangle" width={22} height={22} />
          </Flex>
          <Text fontSize="sm" fontWeight="600" color="fg.primary">
            {erro || 'Ficha não encontrada.'}
          </Text>
        </Flex>
      ) : (
        <Stack
          gap="4"
          pb="8"
          color="fg.primary"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* CABEÇALHO EDITORIAL SWISS PRECISION */}
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'flex-start', sm: 'center' }}
            justify="space-between"
            gap="3"
            flexShrink={0}
            pb="3"
            borderBottomWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap="3">
              <IconButton
                type="button"
                aria-label="Voltar para Fila de Exames"
                title="Voltar para Fila de Exames"
                onClick={() => router.push('/fila-exames')}
                variant="outline"
                size="sm"
                h="36px"
                w="36px"
                bg="bg.surface"
                color="fg.secondary"
                borderColor="border.subtle"
                rounded="sm"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                flexShrink={0}
              >
                <Icon icon="lucide:arrow-left" width={16} height={16} />
              </IconButton>
              <Box>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb="0.5"
                >
                  DIAGNÓSTICO E EXAMES • SALA DE EXAME
                </Text>
                <Flex align="center" gap="2.5" wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize={{ base: 'xl', sm: '2xl' }}
                    fontWeight="700"
                    letterSpacing="-0.02em"
                    lineHeight="1.15"
                    color="fg.primary"
                    style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  >
                    Sala de Exame
                  </Heading>
                  <Badge
                    bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    rounded="sm"
                    px="2"
                    py="0.5"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                  >
                    FICHA #{ficha.num_ficha}
                  </Badge>
                  <Badge
                    colorPalette={statusColorPalettes[ficha.status]}
                    variant="subtle"
                    rounded="sm"
                    px="2"
                    py="0.5"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.04em"
                    textTransform="uppercase"
                  >
                    {statusLabels[ficha.status]}
                  </Badge>
                </Flex>
                <Text fontSize="12px" color="fg.muted" mt="0.5">
                  Realização do exame diagnóstico e emissão do laudo técnico
                </Text>
              </Box>
            </Flex>
          </Flex>

          <Grid
            templateColumns={{ base: '1fr', lg: 'repeat(3, 1fr)' }}
            gap="4"
            alignItems="start"
          >
            {/* COLUNA ESQUERDA - INFO DO PACIENTE E EXAME */}
            <GridItem colSpan={{ base: 1, lg: 1 }}>
              <Stack gap="4">
                {/* Card do Paciente */}
                <Box
                  bg="bg.surface"
                  rounded="md"
                  shadow="2xs"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderTopWidth="2.5px"
                  borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
                  p="5"
                >
                  <Flex
                    align="center"
                    gap="2.5"
                    pb="3"
                    mb="4"
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                      <Icon icon="lucide:user" width={15} height={15} />
                    </Box>
                    <Box>
                      <Text
                        as="h2"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.14em"
                        textTransform="uppercase"
                        color="fg.primary"
                      >
                        01 / Identificação do Paciente
                      </Text>
                      <Text fontSize="11px" color="fg.muted" mt="0.5">
                        Dados cadastrais da ficha
                      </Text>
                    </Box>
                  </Flex>

                  <Flex align="center" gap="3.5" mb="4">
                    <Flex
                      w="11"
                      h="11"
                      bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      rounded="sm"
                      align="center"
                      justify="center"
                      fontFamily="mono"
                      fontWeight="700"
                      fontSize="13px"
                      flexShrink={0}
                    >
                      {ficha.paciente?.nome.charAt(0) || '?'}
                    </Flex>
                    <Box minW="0">
                      <Text
                        fontWeight="700"
                        color="fg.primary"
                        fontSize="16px"
                        lineHeight="1.25"
                        truncate
                        style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      >
                        {ficha.paciente?.nome}
                      </Text>
                      <Text fontSize="11px" color="fg.muted" mt="0.5">
                        {ficha.paciente?.sexo === 'M' ? 'Masculino' : 'Feminino'} &bull; {calcularIdade(ficha.paciente?.data_nascimento)}
                      </Text>
                    </Box>
                  </Flex>

                  <Stack gap="2" fontSize="12px" pt="3" borderTopWidth="1px" borderColor="border.subtle">
                    <InfoRow icon="lucide:hash" label="Ficha" value={`#${ficha.num_ficha}`} mono />
                    <InfoRow icon="lucide:credit-card" label="CPF" value={ficha.paciente?.cpf ? maskCPF(ficha.paciente.cpf) : 'N/A'} mono />
                    <InfoRow icon="lucide:calendar" label="Abertura" value={new Date(ficha.data_abertura).toLocaleDateString('pt-BR')} mono />
                  </Stack>
                </Box>

                {/* Card do Exame */}
                <Box
                  bg="bg.surface"
                  rounded="md"
                  shadow="2xs"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  p="5"
                >
                  <Flex
                    align="center"
                    gap="2.5"
                    pb="3"
                    mb="4"
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                      <Icon icon="healthicons:radiology-outline" width={15} height={15} />
                    </Box>
                    <Box>
                      <Text
                        as="h2"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.14em"
                        textTransform="uppercase"
                        color="fg.primary"
                      >
                        02 / Dados do Exame
                      </Text>
                      <Text fontSize="11px" color="fg.muted" mt="0.5">
                        Informações técnicas e modalidade
                      </Text>
                    </Box>
                  </Flex>

                  <Stack gap="2" fontSize="12px">
                    <InfoRow icon="lucide:tag" label="Tipo" value={ficha.tipo_exame?.nome || '-'} />
                    <InfoRow icon="healthicons:radiology-outline" label="Exame" value={ficha.exame?.nome || '-'} />
                    <InfoRow icon="lucide:user-check" label="Profissional" value={ficha.profissional?.nome || '-'} />
                    <InfoRow icon="lucide:building" label="Especialidade" value={ficha.especialidade?.nome || '-'} />
                    <InfoRow icon="lucide:credit-card" label="Modalidade" value={ficha.modalidade || 'PARTICULAR'} mono />
                    <InfoRow
                      icon="lucide:dollar-sign"
                      label="Valor"
                      value={ficha.modalidade === ModalidadeExame.SUS ? 'Gratuito' : `R$ ${Number(ficha.valor || 0).toFixed(2).replace('.', ',')}`}
                      mono
                    />
                  </Stack>
                </Box>

                {/* Indicação Clínica */}
                {ficha.indicacao_clinica && (
                  <Box
                    bg="bg.surface"
                    rounded="md"
                    shadow="2xs"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    p="5"
                  >
                    <Flex
                      align="center"
                      gap="2.5"
                      pb="3"
                      mb="3"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                        <Icon icon="lucide:file-text" width={15} height={15} />
                      </Box>
                      <Text
                        as="h3"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.14em"
                        textTransform="uppercase"
                        color="fg.primary"
                      >
                        03 / Indicação Clínica
                      </Text>
                    </Flex>
                    <Text fontSize="12px" color="fg.secondary" whiteSpace="pre-wrap" lineHeight="relaxed">
                      {ficha.indicacao_clinica}
                    </Text>
                  </Box>
                )}

                {/* Botão de cancelar ficha */}
                {ficha.status !== 'FINALIZADA' && ficha.status !== 'CANCELADA' && (
                  <Box
                    bg="bg.surface"
                    rounded="md"
                    shadow="2xs"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    p="4"
                  >
                    <Button
                      type="button"
                      w="full"
                      h="36px"
                      variant="outline"
                      colorPalette="rose"
                      bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                      color={{ base: 'rose.700', _dark: 'rose.300' }}
                      borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                      _hover={{ bg: { base: 'rose.100', _dark: 'rose.900/50' } }}
                      rounded="sm"
                      fontSize="12px"
                      fontWeight="600"
                      cursor="pointer"
                      onClick={handleCancelarFicha}
                    >
                      <Icon icon="lucide:x-circle" width={15} height={15} />
                      Cancelar Ficha
                    </Button>
                  </Box>
                )}
              </Stack>
            </GridItem>

            {/* COLUNA DIREITA - FORMULÁRIO DO LAUDO */}
            <GridItem colSpan={{ base: 1, lg: 2 }}>
              <Flex
                bg="bg.surface"
                rounded="md"
                shadow="2xs"
                borderWidth="1px"
                borderColor="border.subtle"
                borderTopWidth="2.5px"
                borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
                overflow="hidden"
                direction="column"
              >
                <Flex
                  px="6"
                  py="4"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  align="center"
                  justify="space-between"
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
                      mb="0.5"
                    >
                      LAUDO TÉCNICO
                    </Text>
                    <Heading
                      as="h2"
                      fontSize="18px"
                      fontWeight="700"
                      letterSpacing="-0.02em"
                      lineHeight="1.2"
                      color="fg.primary"
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                    >
                      {laudoExistente ? 'Editar Laudo' : 'Emitir Laudo'}
                    </Heading>
                    <Text fontSize="12px" color="fg.muted" mt="0.5">
                      Descreva os achados técnicos e conclusões do exame
                    </Text>
                  </Box>
                </Flex>

                <Stack p={{ base: 4, sm: 6 }} gap="4">
                  {/* Template de Laudo */}
                  {modelosLaudo.length > 0 && (
                    <Stack
                      p="4"
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap="3"
                    >
                      <Flex
                        align="center"
                        gap="2.5"
                        pb="2.5"
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="lucide:file-stack" width={15} height={15} />
                        </Box>
                        <Box>
                          <Text
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            01 / Modelo de Laudo
                          </Text>
                          <Text fontSize="11px" color="fg.muted" mt="0.5">
                            Selecione um modelo pré-configurado para preenchimento rápido
                          </Text>
                        </Box>
                      </Flex>

                      <Flex gap="2">
                        <Box position="relative" flex="1">
                          <Box
                            position="absolute"
                            left="3"
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            pointerEvents="none"
                            zIndex="1"
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:file-text" width={15} height={15} />
                          </Box>
                          <Select.Root
                            collection={modelosLaudoCollection}
                            value={String(modeloSelecionado ?? '') !== '' ? [String(modeloSelecionado)] : []}
                            onValueChange={(details) => {
                              const val = Number(details.value[0] ?? '');
                              if (val > 0) aplicarModelo(val);
                              else limparTemplate();
                            }}
                            size="sm"
                            positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger pl="9" pr="8" h="38px" fontSize="13px" rounded="sm" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {modelosLaudoCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        </Box>
                        {modeloSelecionado > 0 && (
                          <IconButton
                            type="button"
                            aria-label="Limpar template"
                            title="Limpar template"
                            onClick={limparTemplate}
                            variant="outline"
                            bg="bg.surface"
                            color="fg.muted"
                            borderColor="border.subtle"
                            rounded="sm"
                            w="38px"
                            h="38px"
                            cursor="pointer"
                            _hover={{ color: 'rose.600', bg: 'rose.50', borderColor: 'rose.300', _dark: { bg: 'rose.950/35' } }}
                          >
                            <Icon icon="lucide:x" width={15} height={15} />
                          </IconButton>
                        )}
                      </Flex>
                    </Stack>
                  )}

                  {/* Profissional Logado */}
                  {meuPerfil?.profissional && (
                    <Flex
                      p="3.5"
                      bg={{ base: 'brand.50/70', _dark: 'brand.950/35' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
                      rounded="sm"
                      align="center"
                      gap="3"
                    >
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                        <Icon icon="lucide:user-check" width={18} height={18} />
                      </Box>
                      <Box>
                        <Text
                          fontFamily="mono"
                          fontSize="9px"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.muted"
                        >
                          Profissional Responsável pelo Laudo
                        </Text>
                        <Text fontSize="13px" fontWeight="700" color="fg.primary" mt="0.5">
                          Dr(a). {meuPerfil.profissional.nome}
                        </Text>
                        {meuPerfil.profissional.registro_conselho && (
                          <Text fontSize="11px" color="fg.muted" fontFamily="mono" fontVariantNumeric="tabular-nums">
                            {meuPerfil.profissional.registro_conselho}
                          </Text>
                        )}
                      </Box>
                    </Flex>
                  )}

                  {/* Conteúdo do Laudo */}
                  <Stack
                    p="4"
                    rounded="sm"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="3.5"
                  >
                    <Flex
                      align="center"
                      gap="2.5"
                      pb="2.5"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                        <Icon icon="lucide:clipboard-check" width={15} height={15} />
                      </Box>
                      <Box>
                        <Text
                          as="h3"
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.primary"
                        >
                          {modelosLaudo.length > 0 ? '02' : '01'} / Conteúdo do Laudo
                        </Text>
                        <Text fontSize="11px" color="fg.muted" mt="0.5">
                          Redija o texto completo que constará na impressão do laudo
                        </Text>
                      </Box>
                    </Flex>
                    <Box>
                      <Text
                        as="label"
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        mb="1.5"
                      >
                        Descrição Técnica e Conclusão
                      </Text>
                      <Textarea
                        value={conteudo}
                        onChange={e => setConteudo(e.target.value)}
                        rows={18}
                        placeholder="Escreva o conteúdo do laudo aqui..."
                        px="3.5"
                        py="2.5"
                        borderColor="border.subtle"
                        color="fg.primary"
                        bg="bg.surface"
                        rounded="sm"
                        fontSize="13px"
                        resize="vertical"
                        fontFamily="mono"
                        _focus={{
                          borderColor: 'brand.600',
                          outline: 'none',
                        }}
                      />
                    </Box>
                  </Stack>
                </Stack>

                {/* Botões do rodapé */}
                {ficha.status !== 'FINALIZADA' && ficha.status !== 'CANCELADA' && (
                  <Box
                    px="6"
                    py="4"
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    flexShrink={0}
                  >
                    {ficha.status === 'LAUDO_EMITIDO' && (
                      <Flex
                        mb="3"
                        p="3"
                        bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                        borderLeftWidth="3px"
                        borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        rounded="sm"
                        align="center"
                        gap="2"
                      >
                        <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0} display="inline-flex">
                          <Icon icon="lucide:check-circle" width={16} height={16} />
                        </Box>
                        <Text fontSize="12px" fontWeight="500" color={{ base: 'emerald.700', _dark: 'emerald.300' }}>
                          Laudo emitido com sucesso. Clique em <strong>Finalizar Ficha</strong> para concluir o atendimento.
                        </Text>
                      </Flex>
                    )}
                    <Flex wrap="wrap" justify="flex-end" gap="2.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        bg="bg.surface"
                        color="fg.secondary"
                        borderColor="border.subtle"
                        h="36px"
                        px="4"
                        rounded="sm"
                        fontSize="12px"
                        fontWeight="600"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                        onClick={() => handleSalvarLaudo(false)}
                        disabled={salvando}
                      >
                        {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:save" width={15} height={15} />}
                        {laudoExistente ? 'Salvar Rascunho' : 'Salvar Laudo'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        colorPalette="brand"
                        bg="brand.600"
                        color="white"
                        h="36px"
                        px="5"
                        rounded="sm"
                        fontSize="12px"
                        fontWeight="600"
                        cursor="pointer"
                        _hover={{ bg: 'brand.700' }}
                        onClick={() => handleSalvarLaudo(true)}
                        disabled={salvando || finalizando}
                      >
                        {finalizando ? <Spinner size="xs" /> : <Icon icon="lucide:check-circle" width={15} height={15} />}
                        Finalizar Ficha
                      </Button>
                    </Flex>
                  </Box>
                )}
              </Flex>
            </GridItem>
          </Grid>
        </Stack>
      )}

      {/* Modal de Visualização/Impressão do Laudo após finalização */}
      <LaudoViewModal
        isOpen={!!laudoFinalizadoId}
        onClose={() => router.push('/fila-exames')}
        laudoId={laudoFinalizadoId}
      />
    </ProtectedRoute>
  );
}

function InfoRow({ icon, label, value, mono }: { icon: string; label: string; value: string; mono?: boolean }) {
  return (
    <Flex align="center" justify="space-between" gap="2" py="1">
      <HStack gap="2" color="fg.muted">
        <Box color="fg.muted" flexShrink={0} display="inline-flex">
          <Icon icon={icon} width={13} height={13} />
        </Box>
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.06em" textTransform="uppercase">
          {label}
        </Text>
      </HStack>
      <Text
        color="fg.primary"
        fontWeight="600"
        fontSize="12px"
        fontFamily={mono ? 'mono' : undefined}
        fontVariantNumeric={mono ? 'tabular-nums' : undefined}
        truncate
        textAlign="right"
      >
        {value}
      </Text>
    </Flex>
  );
}
