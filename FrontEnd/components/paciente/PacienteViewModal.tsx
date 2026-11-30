'use client';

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
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { useCan } from '@/components/Can';
import { HistoricoSaudeCards } from '@/components/atendimento/historico-saude/HistoricoSaudeCards';

interface PacienteViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  paciente: any | null;
}

export function PacienteViewModal({ isOpen, onClose, paciente }: PacienteViewModalProps) {
  const podeEditarHistorico = useCan({
    permissions: ['paciente:atualizar', 'atendimento:atualizar', 'atendimento:triagem:pagina'],
  });

  if (!isOpen || !paciente) return null;

  const calcularIdade = (dataNasc?: string) => {
    if (!dataNasc) return 'N/A';
    const [ano, mes, dia] = dataNasc.split('T')[0].split('-').map(Number);
    if (!ano || !mes || !dia) return 'N/A';
    const hoje = new Date();
    let idade = hoje.getFullYear() - ano;
    const m = hoje.getMonth() + 1 - mes;
    if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
      idade--;
    }
    return idade >= 0 ? `${idade} anos` : 'N/A';
  };

  const formatarData = (dataStr?: string) => {
    if (!dataStr) return '-';
    const [ano, mes, dia] = dataStr.split('T')[0].split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const formatarDataHora = (dataHoraStr?: string) => {
    if (!dataHoraStr) return '-';
    return new Date(dataHoraStr).toLocaleString('pt-BR');
  };

  const formatarSexo = (sexo?: string) => {
    if (!sexo) return 'Não informado';
    const mapa: Record<string, string> = {
      M: 'Masculino',
      F: 'Feminino',
      O: 'Outro',
    };
    return mapa[sexo.toUpperCase()] || sexo;
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const copiarTexto = (label: string, valor?: string) => {
    if (!valor) return;
    navigator.clipboard.writeText(valor);
    toast.success(`${label} copiado!`);
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
      >
        {/* CABEÇALHO DO MODAL */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:file-badge" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Ficha Cadastral do Paciente
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Prontuário Digital • Visualização detalhada
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar ficha"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO DO MODAL */}
        <Box p={6} overflowY="auto" flex={1}>
          <Stack gap={6}>
            {/* BANNER PRINCIPAL DO PACIENTE */}
            <Box
              position="relative"
              overflow="hidden"
              rounded="2xl"
              bg={{ base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }}
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
              p={{ base: 5, sm: 6 }}
            >
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ base: 'center', sm: 'flex-start' }}
                gap={5}
              >
                <Flex
                  w={{ base: 16, sm: 20 }}
                  h={{ base: 16, sm: 20 }}
                  rounded="2xl"
                  bg="blue.600"
                  align="center"
                  justify="center"
                  color="white"
                  fontSize={{ base: '2xl', sm: '3xl' }}
                  fontWeight="bold"
                  shadow="lg"
                  flexShrink={0}
                >
                  {obterIniciais(paciente.nome)}
                </Flex>

                <Box flex={1} textAlign={{ base: 'center', sm: 'left' }} minW={0}>
                  <Flex
                    wrap="wrap"
                    align="center"
                    justify={{ base: 'center', sm: 'flex-start' }}
                    gap={2}
                    mb={1.5}
                  >
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="blue.600"
                      color="white"
                      textTransform="none"
                    >
                      <Icon icon="lucide:hash" width={12} height={12} />
                      Prontuário: {paciente.numero_prontuario || 'N/A'}
                    </Badge>
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="medium"
                      bg="bg.surface"
                      color="fg.secondary"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      textTransform="none"
                    >
                      ID #{paciente.id}
                    </Badge>
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="rgba(16, 185, 129, 0.15)"
                      color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                      borderWidth="1px"
                      borderColor="rgba(16, 185, 129, 0.25)"
                      textTransform="none"
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="emerald.500" />
                      Cadastro Ativo
                    </Badge>
                  </Flex>

                  <Heading
                    as="h3"
                    fontSize={{ base: 'xl', sm: '2xl' }}
                    fontWeight="bold"
                    color="fg.primary"
                    letterSpacing="tight"
                    wordBreak="break-word"
                  >
                    {paciente.nome}
                  </Heading>

                  <Flex
                    wrap="wrap"
                    align="center"
                    justify={{ base: 'center', sm: 'flex-start' }}
                    columnGap={5}
                    rowGap={2}
                    mt={3}
                    fontSize="xs"
                    color="fg.secondary"
                  >
                    <HStack gap={1.5}>
                      <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                        <Icon icon="lucide:cake" width={16} height={16} />
                      </Box>
                      <Text as="strong" fontWeight="bold">
                        {formatarData(paciente.data_nascimento)}
                      </Text>
                      <Text as="span" color="fg.muted">
                        ({calcularIdade(paciente.data_nascimento)})
                      </Text>
                    </HStack>
                    <HStack gap={1.5}>
                      <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                        <Icon icon="lucide:venus-and-mars" width={16} height={16} />
                      </Box>
                      <Text as="span">{formatarSexo(paciente.sexo)}</Text>
                    </HStack>
                    {paciente.criado_em && (
                      <HStack gap={1.5} color="fg.muted">
                        <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                          <Icon icon="lucide:calendar-check" width={16} height={16} />
                        </Box>
                        <Text as="span">Desde {formatarData(paciente.criado_em)}</Text>
                      </HStack>
                    )}
                  </Flex>
                </Box>
              </Flex>
            </Box>

            {/* GRID DE INFORMAÇÕES */}
            <Grid templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }} gap={6}>
              {/* COLUNA ESQUERDA: DOCUMENTOS, PERFIL E ENDEREÇO */}
              <GridItem colSpan={{ base: 1, lg: 8 }}>
                <Stack gap={6}>
                  {/* 1. DOCUMENTAÇÃO E PERFIL DEMOGRÁFICO */}
                  <Box
                    as="section"
                    p={5}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={4}>
                      <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                          <Icon icon="lucide:shield-check" width={16} height={16} />
                        </Box>
                        <Heading
                          as="h4"
                          fontSize="xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          color="fg.secondary"
                        >
                          Documentação e Dados Demográficos
                        </Heading>
                      </HStack>

                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3.5}>
                        {/* CPF */}
                        <Flex
                          bg="bg.surface"
                          p={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          align="center"
                          justify="space-between"
                          gap={2}
                        >
                          <Box minW={0}>
                            <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                              CPF
                            </Text>
                            <Text fontSize="sm" fontWeight="bold" fontFamily="mono" color="fg.primary" mt={0.5}>
                              {maskCPF(paciente.cpf || '') || 'Não informado'}
                            </Text>
                          </Box>
                          {paciente.cpf && (
                            <IconButton
                              type="button"
                              aria-label="Copiar CPF"
                              title="Copiar CPF"
                              variant="ghost"
                              size="sm"
                              onClick={() => copiarTexto('CPF', maskCPF(paciente.cpf))}
                              color="fg.muted"
                              rounded="lg"
                              _hover={{
                                color: 'blue.600',
                                bg: { base: 'blue.50', _dark: 'slate.800' },
                              }}
                            >
                              <Icon icon="lucide:copy" width={16} height={16} />
                            </IconButton>
                          )}
                        </Flex>

                        {/* CARTÃO SUS */}
                        <Flex
                          bg="bg.surface"
                          p={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          align="center"
                          justify="space-between"
                          gap={2}
                        >
                          <Box minW={0}>
                            <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                              Cartão Nacional de Saúde (SUS)
                            </Text>
                            <Text fontSize="sm" fontWeight="bold" fontFamily="mono" color="fg.primary" mt={0.5}>
                              {maskCartaoSUS(paciente.cartao_sus || '') || 'Não informado'}
                            </Text>
                          </Box>
                          {paciente.cartao_sus && (
                            <IconButton
                              type="button"
                              aria-label="Copiar Cartão SUS"
                              title="Copiar Cartão SUS"
                              variant="ghost"
                              size="sm"
                              onClick={() => copiarTexto('Cartão SUS', maskCartaoSUS(paciente.cartao_sus))}
                              color="fg.muted"
                              rounded="lg"
                              _hover={{
                                color: 'blue.600',
                                bg: { base: 'blue.50', _dark: 'slate.800' },
                              }}
                            >
                              <Icon icon="lucide:copy" width={16} height={16} />
                            </IconButton>
                          )}
                        </Flex>

                        {/* RAÇA / COR */}
                        <Box
                          bg="bg.surface"
                          p={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                            Raça / Cor
                          </Text>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                            {paciente.raca_cor || 'Não informado'}
                          </Text>
                        </Box>

                        {/* RELIGIÃO */}
                        <Box
                          bg="bg.surface"
                          p={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                            Religião
                          </Text>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                            {paciente.religiao || 'Não informado'}
                          </Text>
                        </Box>
                      </SimpleGrid>
                    </Stack>
                  </Box>

                  {/* 2. ENDEREÇO RESIDENCIAL */}
                  <Box
                    as="section"
                    p={5}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={3}>
                      <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                          <Icon icon="lucide:map-pin" width={16} height={16} />
                        </Box>
                        <Heading
                          as="h4"
                          fontSize="xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          color="fg.secondary"
                        >
                          Localização e Endereço
                        </Heading>
                      </HStack>

                      <Flex
                        bg="bg.surface"
                        p={4}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        align="flex-start"
                        gap={3.5}
                      >
                        <Flex
                          w={9}
                          h={9}
                          rounded="xl"
                          bg={{ base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.6)' }}
                          color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                          mt={0.5}
                        >
                          <Icon icon="lucide:home" width={16} height={16} />
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                            Logradouro / Endereço Completo
                          </Text>
                          <Text
                            fontSize="sm"
                            fontWeight="semibold"
                            color="fg.primary"
                            mt={0.5}
                            lineHeight="relaxed"
                            wordBreak="break-word"
                          >
                            {paciente.endereco || 'Endereço não cadastrado'}
                          </Text>
                        </Box>
                      </Flex>
                    </Stack>
                  </Box>
                </Stack>
              </GridItem>

              {/* COLUNA DIREITA: CONTATO E FILIAÇÃO */}
              <GridItem colSpan={{ base: 1, lg: 4 }}>
                <Stack gap={6}>
                  {/* 3. CANAIS DE CONTATO */}
                  <Box
                    as="section"
                    p={5}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={3.5}>
                      <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                          <Icon icon="lucide:phone-call" width={16} height={16} />
                        </Box>
                        <Heading
                          as="h4"
                          fontSize="xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          color="fg.secondary"
                        >
                          Contato
                        </Heading>
                      </HStack>

                      <Box
                        bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                        p={3.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                      >
                        <Text fontSize="2xs" fontWeight="semibold" color="blue.500" textTransform="uppercase">
                          Telefone Principal
                        </Text>
                        <HStack
                          fontSize="sm"
                          fontWeight="bold"
                          color={{ base: 'blue.700', _dark: 'blue.400' }}
                          gap={2}
                          mt={1}
                        >
                          <Box color={{ base: 'blue.600', _dark: 'blue.400' }} flexShrink={0} display="inline-flex">
                            <Icon icon="lucide:phone" width={16} height={16} />
                          </Box>
                          <Text as="span">
                            {maskTelefone(paciente.telefone || '') || 'Não informado'}
                          </Text>
                        </HStack>
                      </Box>

                      <Box
                        bg="bg.surface"
                        p={3.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                          E-mail
                        </Text>
                        <HStack
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.primary"
                          gap={2}
                          mt={1}
                          wordBreak="break-all"
                        >
                          <Box color="fg.muted" flexShrink={0} display="inline-flex">
                            <Icon icon="lucide:mail" width={16} height={16} />
                          </Box>
                          <Text as="span">{paciente.email || 'Não informado'}</Text>
                        </HStack>
                      </Box>
                    </Stack>
                  </Box>

                  {/* 4. FILIAÇÃO */}
                  <Box
                    as="section"
                    p={5}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={3.5}>
                      <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                          <Icon icon="lucide:users" width={16} height={16} />
                        </Box>
                        <Heading
                          as="h4"
                          fontSize="xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          color="fg.secondary"
                        >
                          Filiação Familiar
                        </Heading>
                      </HStack>

                      <Box
                        bg="bg.surface"
                        p={3.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                          Nome da Mãe
                        </Text>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary" mt={1}>
                          {paciente.nome_mae || 'Não informado'}
                        </Text>
                      </Box>

                      <Box
                        bg="bg.surface"
                        p={3.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                          Nome do Pai
                        </Text>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary" mt={1}>
                          {paciente.nome_pai || 'Não informado'}
                        </Text>
                      </Box>
                    </Stack>
                  </Box>
                </Stack>
              </GridItem>
            </Grid>

            {/* HISTÓRICO DE SAÚDE PERSISTENTE */}
            <Box
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(15, 23, 42, 0.4)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="2xl"
              p={5}
            >
              <Flex align="center" justify="space-between" gap={2} mb={4} flexWrap="wrap">
                <HStack gap={2}>
                  <Box color="rose.500" display="inline-flex">
                    <Icon icon="lucide:heart-pulse" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h4"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.primary"
                  >
                    Histórico de Saúde Persistente
                  </Heading>
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  {podeEditarHistorico
                    ? 'Você pode incluir ou atualizar registros diretamente abaixo'
                    : 'Modo somente leitura'}
                </Text>
              </Flex>
              <HistoricoSaudeCards
                pacienteId={paciente.id}
                paciente={paciente}
                readOnly={!podeEditarHistorico}
              />
            </Box>
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <Flex wrap="wrap" align="center" gap={4} fontSize="xs" color="fg.muted">
            <HStack gap={1.5}>
              <Box color="blue.500" display="inline-flex">
                <Icon icon="lucide:clock" width={14} height={14} />
              </Box>
              <Text as="span">
                Cadastrado em:{' '}
                <Text as="strong" fontWeight="medium" color="fg.secondary">
                  {formatarDataHora(paciente.criado_em)}
                </Text>
              </Text>
            </HStack>
            {paciente.atualizado_em && (
              <HStack gap={1.5} display={{ base: 'none', sm: 'inline-flex' }}>
                <Box color="emerald.500" display="inline-flex">
                  <Icon icon="lucide:history" width={14} height={14} />
                </Box>
                <Text as="span">
                  Última atualização:{' '}
                  <Text as="strong" fontWeight="medium" color="fg.secondary">
                    {formatarDataHora(paciente.atualizado_em)}
                  </Text>
                </Text>
              </HStack>
            )}
          </Flex>
          <Button
            type="button"
            onClick={onClose}
            w={{ base: 'full', sm: 'auto' }}
            px={6}
            py={2.5}
            h="auto"
            bg={{ base: 'slate.900', _dark: 'slate.800' }}
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
          >
            Fechar Prontuário
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
