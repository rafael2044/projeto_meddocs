'use client';

import { use } from 'react';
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
  ABERTA: 'blue',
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
        >
          <Spinner size="lg" color="blue.600" borderWidth="3px" />
          <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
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
          rounded="2xl"
          p="8"
          textAlign="center"
        >
          <Flex
            w="12"
            h="12"
            rounded="2xl"
            bg="rose.50"
            _dark={{ bg: 'rose.950/40' }}
            color="rose.500"
            align="center"
            justify="center"
            mb="3"
          >
            <Icon icon="lucide:alert-triangle" width={24} height={24} />
          </Flex>
          <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
            {erro || 'Ficha não encontrada.'}
          </Text>
        </Flex>
      ) : (
        <Stack gap="4" pb="8" color="fg.primary">
          {/* CABEÇALHO */}
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            p={{ base: 4, sm: 5 }}
            shadow="xs"
            flexShrink={0}
          >
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ sm: 'center' }}
              justify="space-between"
              gap="4"
            >
              <Flex align="center" gap="3.5">
                <IconButton
                  type="button"
                  aria-label="Voltar para Fila de Exames"
                  title="Voltar para Fila de Exames"
                  onClick={() => router.push('/fila-exames')}
                  w="10"
                  h="10"
                  minW="10"
                  bg="bg.subtle"
                  color="fg.secondary"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  _hover={{ bg: 'bg.muted' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:arrow-left" width={16} height={16} />
                </IconButton>
                <Flex
                  w="12"
                  h="12"
                  rounded="2xl"
                  bg="blue.100"
                  _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                  align="center"
                  justify="center"
                  color="blue.600"
                  flexShrink={0}
                >
                  <Icon icon="healthicons:radiology-outline" width={28} height={28} />
                </Flex>
                <Box>
                  <Flex align="center" gap="2.5" wrap="wrap">
                    <Heading
                      as="h1"
                      fontSize="xl"
                      fontWeight="bold"
                      letterSpacing="tight"
                      color="fg.primary"
                    >
                      Sala de Exame
                    </Heading>
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px="2.5"
                      py="0.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      fontFamily="mono"
                      display="inline-flex"
                      alignItems="center"
                      gap="1.5"
                    >
                      <Box w="1.5" h="1.5" rounded="full" bg="blue.600" _dark={{ bg: 'blue.400' }} />
                      Ficha #{ficha.num_ficha}
                    </Badge>
                    <Badge
                      colorPalette={statusColorPalettes[ficha.status]}
                      variant="subtle"
                      rounded="full"
                      px="2.5"
                      py="0.5"
                      fontSize="xs"
                      fontWeight="medium"
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      {statusLabels[ficha.status]}
                    </Badge>
                  </Flex>
                  <Text fontSize="xs" color="fg.muted" mt="0.5">
                    Realização do exame diagnóstico e emissão do laudo técnico
                  </Text>
                </Box>
              </Flex>
            </Flex>
          </Box>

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
                  rounded="2xl"
                  shadow="xs"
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
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg="blue.100"
                      _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                      color="blue.600"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon="lucide:user" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Text as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Dados cadastrais da ficha
                      </Text>
                    </Box>
                  </Flex>

                  <Flex align="center" gap="3.5" mb="4">
                    <Flex
                      w="11"
                      h="11"
                      bg="blue.100"
                      _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                      color="blue.600"
                      rounded="xl"
                      align="center"
                      justify="center"
                      fontWeight="bold"
                      fontSize="sm"
                      flexShrink={0}
                    >
                      {ficha.paciente?.nome.charAt(0) || '?'}
                    </Flex>
                    <Box minW="0">
                      <Text fontWeight="bold" color="fg.primary" fontSize="sm" truncate>
                        {ficha.paciente?.nome}
                      </Text>
                      <Text fontSize="xs" color="fg.muted" mt="0.5">
                        {ficha.paciente?.sexo === 'M' ? 'Masculino' : 'Feminino'} &bull; {calcularIdade(ficha.paciente?.data_nascimento)}
                      </Text>
                    </Box>
                  </Flex>

                  <Stack gap="2" fontSize="xs" pt="3" borderTopWidth="1px" borderColor="border.subtle">
                    <InfoRow icon="lucide:hash" label="Ficha" value={`#${ficha.num_ficha}`} />
                    <InfoRow icon="lucide:credit-card" label="CPF" value={ficha.paciente?.cpf ? maskCPF(ficha.paciente.cpf) : 'N/A'} />
                    <InfoRow icon="lucide:calendar" label="Abertura" value={new Date(ficha.data_abertura).toLocaleDateString('pt-BR')} />
                  </Stack>
                </Box>

                {/* Card do Exame */}
                <Box
                  bg="bg.surface"
                  rounded="2xl"
                  shadow="xs"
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
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg="blue.100"
                      _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                      color="blue.600"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon="healthicons:radiology-outline" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Text as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Dados do Exame
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Informações técnicas e modalidade
                      </Text>
                    </Box>
                  </Flex>

                  <Stack gap="2" fontSize="xs">
                    <InfoRow icon="lucide:tag" label="Tipo" value={ficha.tipo_exame?.nome || '-'} />
                    <InfoRow icon="healthicons:radiology-outline" label="Exame" value={ficha.exame?.nome || '-'} />
                    <InfoRow icon="lucide:user-check" label="Profissional" value={ficha.profissional?.nome || '-'} />
                    <InfoRow icon="lucide:building" label="Especialidade" value={ficha.especialidade?.nome || '-'} />
                    <InfoRow icon="lucide:credit-card" label="Modalidade" value={ficha.modalidade || 'PARTICULAR'} />
                    <InfoRow
                      icon="lucide:dollar-sign"
                      label="Valor"
                      value={ficha.modalidade === ModalidadeExame.SUS ? 'Gratuito' : `R$ ${Number(ficha.valor || 0).toFixed(2).replace('.', ',')}`}
                    />
                  </Stack>
                </Box>

                {/* Indicação Clínica */}
                {ficha.indicacao_clinica && (
                  <Box
                    bg="bg.surface"
                    rounded="2xl"
                    shadow="xs"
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
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg="blue.100"
                        _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                        color="blue.600"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon icon="lucide:file-text" width={16} height={16} />
                      </Flex>
                      <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Indicação Clínica
                      </Text>
                    </Flex>
                    <Text fontSize="xs" color="fg.secondary" whiteSpace="pre-wrap" lineHeight="relaxed">
                      {ficha.indicacao_clinica}
                    </Text>
                  </Box>
                )}

                {/* Botão de cancelar ficha */}
                {ficha.status !== 'FINALIZADA' && ficha.status !== 'CANCELADA' && (
                  <Box
                    bg="bg.surface"
                    rounded="2xl"
                    shadow="xs"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    p="4"
                  >
                    <Button
                      type="button"
                      w="full"
                      variant="subtle"
                      colorPalette="rose"
                      rounded="xl"
                      py="2.5"
                      h="auto"
                      fontSize="xs"
                      fontWeight="semibold"
                      borderWidth="1px"
                      borderColor="rose.200"
                      _dark={{ borderColor: 'rose.900/50' }}
                      onClick={handleCancelarFicha}
                    >
                      <Icon icon="lucide:x-circle" width={16} height={16} />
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
                rounded="2xl"
                shadow="xs"
                borderWidth="1px"
                borderColor="border.subtle"
                overflow="hidden"
                direction="column"
              >
                <Flex
                  px="6"
                  py="4"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  align="center"
                  justify="space-between"
                  flexShrink={0}
                >
                  <Flex align="center" gap="3">
                    <Flex
                      w="9"
                      h="9"
                      rounded="xl"
                      bg="blue.100"
                      _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                      color="blue.600"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon="mdi:file-text-outline" width={20} height={20} />
                    </Flex>
                    <Box>
                      <Text as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                        {laudoExistente ? 'Editar Laudo' : 'Emitir Laudo'}
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Descreva os achados técnicos e conclusões do exame
                      </Text>
                    </Box>
                  </Flex>
                </Flex>

                <Stack p="6" gap="5">
                  {/* Template de Laudo */}
                  {modelosLaudo.length > 0 && (
                    <Stack
                      p="5"
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap="3"
                    >
                      <Flex
                        align="center"
                        gap="2.5"
                        pb="2"
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Flex
                          w="7"
                          h="7"
                          rounded="lg"
                          bg="blue.100"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          color="blue.600"
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:file-stack" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Modelo / Template de Laudo
                          </Text>
                          <Text fontSize="11px" color="fg.muted">
                            Selecione um modelo pré-configurado para preenchimento rápido
                          </Text>
                        </Box>
                      </Flex>

                      <Flex gap="2">
                        <Box position="relative" flex="1">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            pointerEvents="none"
                            zIndex="1"
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:file-text" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: String(0), label: "Selecione um template..." }, ...modelosLaudo.map((m) => ({ value: String(m.id), label: `${m.nome}${m.descricao ? ` - ${m.descricao}` : ''}` }))] });
                            return (
                              <Select.Root collection={_col1} value={String((modeloSelecionado) ?? '') !== '' ? [String(modeloSelecionado)] : []} onValueChange={(details) => {
                                const val = Number((details.value[0] ?? ''));
                                if (val > 0) aplicarModelo(val);
                                else limparTemplate();
                              }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder='Selecione...' truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col1.items.map((item) => (
                                        <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            );
                          })()}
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
                            rounded="xl"
                            px="3.5"
                            h="auto"
                            _hover={{ color: 'rose.600', bg: 'rose.50', _dark: { bg: 'rose.950/30' } }}
                          >
                            <Icon icon="lucide:x" width={16} height={16} />
                          </IconButton>
                        )}
                      </Flex>
                    </Stack>
                  )}

                  {/* Profissional Logado */}
                  {meuPerfil?.profissional && (
                    <Flex
                      p="4"
                      bg="blue.50"
                      _dark={{ bg: 'blue.900/20', borderColor: 'blue.800/50' }}
                      borderWidth="1px"
                      borderColor="blue.200"
                      rounded="2xl"
                      align="center"
                      gap="3.5"
                    >
                      <Flex
                        w="10"
                        h="10"
                        rounded="xl"
                        bg="blue.100"
                        _dark={{ bg: 'blue.900/50', color: 'blue.400' }}
                        color="blue.600"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon icon="lucide:user-check" width={20} height={20} />
                      </Flex>
                      <Box>
                        <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                          Profissional Responsável pelo Laudo
                        </Text>
                        <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                          Dr(a). {meuPerfil.profissional.nome}
                        </Text>
                        {meuPerfil.profissional.registro_conselho && (
                          <Text fontSize="xs" color="fg.muted" fontFamily="mono">
                            {meuPerfil.profissional.registro_conselho}
                          </Text>
                        )}
                      </Box>
                    </Flex>
                  )}

                  {/* Conteúdo do Laudo */}
                  <Stack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                  >
                    <Flex
                      align="center"
                      gap="2.5"
                      pb="2"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg="blue.100"
                        _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                        color="blue.600"
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:clipboard-Check" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          Conteúdo do Laudo
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Redija o texto completo que constará na impressão do laudo
                        </Text>
                      </Box>
                    </Flex>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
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
                        rounded="xl"
                        fontSize="sm"
                        resize="vertical"
                        fontFamily="mono"
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
                        bg="emerald.50"
                        _dark={{ bg: 'emerald.950/30', borderColor: 'emerald.900/50' }}
                        borderWidth="1px"
                        borderColor="emerald.200"
                        rounded="xl"
                        align="center"
                        gap="2"
                      >
                        <Box color="emerald.600" _dark={{ color: 'emerald.400' }} flexShrink={0} display="inline-flex">
                          <Icon icon="lucide:check-circle" width={16} height={16} />
                        </Box>
                        <Text fontSize="xs" fontWeight="medium" color="emerald.700" _dark={{ color: 'emerald.300' }}>
                          Laudo emitido com sucesso. Clique em <strong>Finalizar Ficha</strong> para concluir o atendimento.
                        </Text>
                      </Flex>
                    )}
                    <Flex wrap="wrap" justify="flex-end" gap="2.5">
                      <Button
                        type="button"
                        variant="outline"
                        bg="bg.surface"
                        color="fg.secondary"
                        borderColor="border.subtle"
                        rounded="xl"
                        px="4"
                        py="2.5"
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        _hover={{ bg: 'bg.muted' }}
                        onClick={() => handleSalvarLaudo(false)}
                        disabled={salvando}
                      >
                        {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:save" width={16} height={16} />}
                        {laudoExistente ? 'Salvar Rascunho' : 'Salvar Laudo'}
                      </Button>
                      <Button
                        type="button"
                        colorPalette="blue"
                        rounded="xl"
                        px="5"
                        py="2.5"
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        shadow="xs"
                        onClick={() => handleSalvarLaudo(true)}
                        disabled={salvando || finalizando}
                      >
                        {finalizando ? <Spinner size="xs" /> : <Icon icon="lucide:check-circle" width={16} height={16} />}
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

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <Flex align="center" justify="space-between" gap="2" py="1">
      <HStack gap="2" color="fg.muted" fontWeight="medium">
        <Box color="fg.muted" flexShrink={0} display="inline-flex">
          <Icon icon={icon} width={14} height={14} />
        </Box>
        <Text>{label}:</Text>
      </HStack>
      <Text color="fg.primary" fontWeight="semibold" truncate textAlign="right">
        {value}
      </Text>
    </Flex>
  );
}
