'use client';

import {
  Badge,
  Box,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { maskCPF, maskCartaoSUS, maskTelefone } from '@/utils/masks';
import { formatarEndereco } from '@/utils/endereco';
import type {
  PacienteProntuario,
  ProntuarioAbaResumo,
  ProntuarioRegistroTipo,
} from '@/types/assistencial/prontuario';

const ABA_ICONS: Record<ProntuarioRegistroTipo, string> = {
  atendimentos: 'lucide:stethoscope',
  exames: 'lucide:flask-conical',
  agendamentos: 'lucide:calendar-clock',
  internacoes: 'lucide:bed-double',
  prescricoes: 'lucide:pill',
  evolucoes: 'lucide:file-text',
  interconsultas: 'lucide:message-square-share',
  sinais_vitais: 'lucide:heart-pulse',
  hemoterapia: 'lucide:droplet',
  pacotes: 'lucide:layers',
};

interface ProntuarioDadosCadastraisTabProps {
  paciente: PacienteProntuario;
  abas: ProntuarioAbaResumo[];
  onSelecionarAba: (aba: ProntuarioRegistroTipo) => void;
}

function formatarData(dataStr?: string | null) {
  if (!dataStr) return 'Não informado';
  const [ano, mes, dia] = dataStr.split('T')[0].split('-');
  if (!ano || !mes || !dia) return dataStr;
  return `${dia}/${mes}/${ano}`;
}

function formatarDataHora(dataHoraStr?: string | null) {
  if (!dataHoraStr) return 'Não informado';
  return new Date(dataHoraStr).toLocaleString('pt-BR');
}

function calcularIdade(dataNasc?: string | null) {
  if (!dataNasc) return null;
  const [ano, mes, dia] = dataNasc.split('T')[0].split('-').map(Number);
  if (!ano || !mes || !dia) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const m = hoje.getMonth() + 1 - mes;
  if (m < 0 || (m === 0 && hoje.getDate() < dia)) idade--;
  return idade >= 0 ? `${idade} anos` : null;
}

function formatarSexo(sexo?: string | null) {
  if (!sexo) return 'Não informado';
  const mapa: Record<string, string> = {
    M: 'Masculino',
    F: 'Feminino',
    O: 'Outro',
  };
  return mapa[sexo.toUpperCase()] || sexo;
}

export function ProntuarioDadosCadastraisTab({
  paciente,
  abas,
  onSelecionarAba,
}: ProntuarioDadosCadastraisTabProps) {
  const idade = calcularIdade(paciente.data_nascimento);

  const copiarTexto = (label: string, valor?: string) => {
    if (!valor) return;
    navigator.clipboard.writeText(valor);
    toast.success(`${label} copiado para a área de transferência!`);
  };

  return (
    <Box
      flex={1}
      minH={0}
      overflowY="auto"
      bg="bg.surface"
      p={{ base: 4, sm: 6 }}
    >
      <Stack gap={6}>
        {/* RESUMO DE HISTÓRICO NA UNIDADE */}
        {abas.length > 0 && (
          <Box as="section">
            <HStack gap={2} mb={3}>
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                <Icon icon="lucide:activity" width={16} height={16} />
              </Box>
              <Heading
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                as="h2"
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="wider"
                color="fg.secondary"
              >
                Resumo do Histórico na Unidade
              </Heading>
            </HStack>
            <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5 }} gap={3}>
              {abas.map((aba) => (
                <chakra.button
                  key={aba.id}
                  type="button"
                  onClick={() => onSelecionarAba(aba.id)}
                  display="flex"
                  flexDirection="column"
                  alignItems="flex-start"
                  justifyContent="space-between"
                  gap={2}
                  p={3.5}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  textAlign="left"
                  cursor="pointer"
                  transition="all 0.15s"
                  _hover={{
                    borderColor: { base: 'brand.300', _dark: 'brand.700' },
                    bg: { base: 'brand.50', _dark: 'brand.950/40' },
                  }}
                >
                  <Flex w="full" align="center" justify="space-between" gap={2}>
                    <Flex
                      w={8}
                      h={8}
                      rounded="sm"
                      bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon={ABA_ICONS[aba.id]} width={16} height={16} />
                    </Flex>
                    <Badge
                      px={2}
                      py={0.5}
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="bold"
                      bg={
                        aba.total > 0
                          ? { base: 'brand.100', _dark: 'brand.950/60' }
                          : 'bg.surface'
                      }
                      color={
                        aba.total > 0
                          ? { base: 'brand.700', _dark: 'brand.300' }
                          : 'fg.muted'
                      }
                    >
                      {aba.total}
                    </Badge>
                  </Flex>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.primary" lineClamp={1}>
                    {aba.titulo}
                  </Text>
                </chakra.button>
              ))}
            </SimpleGrid>
          </Box>
        )}

        {/* DADOS CADASTRAIS COMPLETOS */}
        <Grid templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }} gap={6}>
          <GridItem colSpan={{ base: 1, lg: 8 }}>
            <Stack gap={6}>
              {/* DOCUMENTAÇÃO E DADOS DEMOGRÁFICOS */}
              <Box
                as="section"
                p={5}
                rounded="sm"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={4}>
                  <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                      <Icon icon="lucide:shield-check" width={16} height={16} />
                    </Box>
                    <Heading
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      as="h3"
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
                    <Flex
                      bg="bg.surface"
                      p={3.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                      gap={2}
                    >
                      <Box minW={0}>
                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                          CPF
                        </Text>
                        <Text fontSize="sm" fontWeight="bold" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.primary" mt={0.5}>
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
                          rounded="sm"
                          _hover={{
                            color: 'brand.600',
                            bg: { base: 'brand.50', _dark: 'brand.950/60' },
                          }}
                        >
                          <Icon icon="lucide:copy" width={15} height={15} />
                        </IconButton>
                      )}
                    </Flex>

                    <Flex
                      bg="bg.surface"
                      p={3.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                      gap={2}
                    >
                      <Box minW={0}>
                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                          Cartão Nacional de Saúde (SUS)
                        </Text>
                        <Text fontSize="sm" fontWeight="bold" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.primary" mt={0.5}>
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
                          onClick={() => copiarTexto('Cartão SUS', maskCartaoSUS(paciente.cartao_sus || ''))}
                          color="fg.muted"
                          rounded="sm"
                          _hover={{
                            color: 'brand.600',
                            bg: { base: 'brand.50', _dark: 'brand.950/60' },
                          }}
                        >
                          <Icon icon="lucide:copy" width={15} height={15} />
                        </IconButton>
                      )}
                    </Flex>

                    <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Data de Nascimento
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                        {formatarData(paciente.data_nascimento)}
                        {idade ? ` (${idade})` : ''}
                      </Text>
                    </Box>

                    <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Sexo
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                        {formatarSexo(paciente.sexo)}
                      </Text>
                    </Box>

                    <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Raça / Cor
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                        {paciente.raca_cor || 'Não informado'}
                      </Text>
                    </Box>

                    <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Religião
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                        {paciente.religiao || 'Não informado'}
                      </Text>
                    </Box>
                  </SimpleGrid>
                </Stack>
              </Box>

              {/* ENDEREÇO */}
              <Box
                as="section"
                p={5}
                rounded="sm"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={3}>
                  <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                      <Icon icon="lucide:map-pin" width={16} height={16} />
                    </Box>
                    <Heading
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      as="h3"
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
                    rounded="sm"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    align="flex-start"
                    gap={3.5}
                  >
                    <Flex
                      w={9}
                      h={9}
                      rounded="sm"
                      bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
                      color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon="lucide:home" width={16} height={16} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Logradouro / Endereço Completo
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5} wordBreak="break-word">
                        {formatarEndereco(paciente) || 'Endereço não cadastrado'}
                      </Text>
                    </Box>
                  </Flex>
                </Stack>
              </Box>
            </Stack>
          </GridItem>

          <GridItem colSpan={{ base: 1, lg: 4 }}>
            <Stack gap={6}>
              {/* CONTATO */}
              <Box
                as="section"
                p={5}
                rounded="sm"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={3.5}>
                  <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                      <Icon icon="lucide:phone-call" width={16} height={16} />
                    </Box>
                    <Heading
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      as="h3"
                      fontSize="xs"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      color="fg.secondary"
                    >
                      Canais de Contato
                    </Heading>
                  </HStack>

                  <Box
                    bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                    p={3.5}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  >
                    <Text fontSize="2xs" fontWeight="semibold" color="brand.500" textTransform="uppercase">
                      Telefone Principal
                    </Text>
                    <HStack
                      fontSize="sm"
                      fontWeight="bold"
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      gap={2}
                      mt={1}
                    >
                      <Icon icon="lucide:phone" width={15} height={15} />
                      <Text as="span">{maskTelefone(paciente.telefone || '') || 'Não informado'}</Text>
                    </HStack>
                  </Box>

                  <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                      E-mail
                    </Text>
                    <HStack fontSize="xs" fontWeight="semibold" color="fg.primary" gap={2} mt={1} wordBreak="break-all">
                      <Box color="fg.muted" flexShrink={0} display="inline-flex">
                        <Icon icon="lucide:mail" width={15} height={15} />
                      </Box>
                      <Text as="span">{paciente.email || 'Não informado'}</Text>
                    </HStack>
                  </Box>
                </Stack>
              </Box>

              {/* FILIAÇÃO */}
              <Box
                as="section"
                p={5}
                rounded="sm"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={3.5}>
                  <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                      <Icon icon="lucide:users" width={16} height={16} />
                    </Box>
                    <Heading
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      as="h3"
                      fontSize="xs"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      color="fg.secondary"
                    >
                      Filiação Familiar
                    </Heading>
                  </HStack>

                  <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                      Nome da Mãe
                    </Text>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.primary" mt={1}>
                      {paciente.nome_mae || 'Não informado'}
                    </Text>
                  </Box>

                  <Box bg="bg.surface" p={3.5} rounded="sm" borderWidth="1px" borderColor="border.subtle">
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                      Nome do Pai
                    </Text>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.primary" mt={1}>
                      {paciente.nome_pai || 'Não informado'}
                    </Text>
                  </Box>
                </Stack>
              </Box>

              {/* METADADOS */}
              <Box
                as="section"
                p={4}
                rounded="sm"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={2} fontSize="xs" color="fg.muted">
                  <HStack gap={2}>
                    <Box color="brand.500" display="inline-flex">
                      <Icon icon="lucide:clock" width={14} height={14} />
                    </Box>
                    <Text>
                      Cadastrado em:{' '}
                      <Text as="strong" color="fg.secondary">
                        {formatarDataHora(paciente.criado_em)}
                      </Text>
                    </Text>
                  </HStack>
                  {paciente.atualizado_em && (
                    <HStack gap={2}>
                      <Box color="emerald.500" display="inline-flex">
                        <Icon icon="lucide:history" width={14} height={14} />
                      </Box>
                      <Text>
                        Atualizado em:{' '}
                        <Text as="strong" color="fg.secondary">
                          {formatarDataHora(paciente.atualizado_em)}
                        </Text>
                      </Text>
                    </HStack>
                  )}
                </Stack>
              </Box>
            </Stack>
          </GridItem>
        </Grid>
      </Stack>
    </Box>
  );
}
