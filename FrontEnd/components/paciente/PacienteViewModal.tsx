'use client';

import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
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
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { useCan } from '@/components/Can';
import { HistoricoSaudeCards } from '@/components/atendimento/historico-saude/HistoricoSaudeCards';

interface PacienteViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  paciente: any | null;
}

type AbaVisualizacao = 'cadastro' | 'historico';

export function PacienteViewModal({ isOpen, onClose, paciente }: PacienteViewModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaVisualizacao>('cadastro');
  const podeEditarHistorico = useCan({
    permissions: ['paciente:atualizar', 'atendimento:atualizar', 'atendimento:triagem:pagina'],
  });

  if (!isOpen || !paciente) return null;

  const calcularIdade = (dataNasc?: string) => {
    if (!dataNasc) return null;
    const [ano, mes, dia] = dataNasc.split('T')[0].split('-').map(Number);
    if (!ano || !mes || !dia) return null;
    const hoje = new Date();
    let idade = hoje.getFullYear() - ano;
    const m = hoje.getMonth() + 1 - mes;
    if (m < 0 || (m === 0 && hoje.getDate() < dia)) idade--;
    return idade >= 0 ? `${idade} anos` : null;
  };

  const formatarData = (dataStr?: string) => {
    if (!dataStr) return 'Não informado';
    const [ano, mes, dia] = dataStr.split('T')[0].split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const formatarDataHora = (dataHoraStr?: string) => {
    if (!dataHoraStr) return '—';
    return new Date(dataHoraStr).toLocaleString('pt-BR');
  };

  const formatarSexo = (sexo?: string) => {
    if (!sexo) return 'Não informado';
    const mapa: Record<string, string> = { M: 'Masculino', F: 'Feminino', O: 'Outro' };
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

  const idade = calcularIdade(paciente.data_nascimento);

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
      >
        {/* CABEÇALHO DO PACIENTE */}
        <Box px={6} pt={5} pb={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <Flex align="flex-start" justify="space-between" gap={4}>
            <HStack gap={3.5} align="center" minW={0}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                align="center"
                justify="center"
                color={{ base: 'brand.600', _dark: 'brand.300' }}
                fontSize="md"
                fontWeight="bold"
                flexShrink={0}
              >
                {obterIniciais(paciente.nome)}
              </Flex>
              <Box minW={0}>
                <HStack gap={2} flexWrap="wrap">
                  <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em" truncate>
                    {paciente.nome}
                  </Heading>
                  <Badge
                    rounded="full"
                    px={2}
                    py={0.5}
                    fontSize="2xs"
                    fontWeight="semibold"
                    variant="subtle"
                    colorPalette={paciente.esta_internado ? 'indigo' : 'emerald'}
                  >
                    {paciente.esta_internado ? 'Internado' : 'Ativo'}
                  </Badge>
                </HStack>
                <HStack gap={2.5} mt={1} fontSize="xs" color="fg.muted" flexWrap="wrap">
                  {paciente.numero_prontuario && (
                    <Text fontFamily="mono" fontWeight="semibold" color="fg.secondary">
                      Pront. {paciente.numero_prontuario}
                    </Text>
                  )}
                  {idade && (
                    <>
                      <Text aria-hidden="true">•</Text>
                      <Text>{idade}</Text>
                    </>
                  )}
                  <Text aria-hidden="true">•</Text>
                  <Text>{formatarSexo(paciente.sexo)}</Text>
                </HStack>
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
              cursor="pointer"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            >
              <Icon icon="lucide:x" width={18} height={18} />
            </IconButton>
          </Flex>

          {/* ABAS DE NAVEGAÇÃO */}
          <HStack gap={2} mt={4}>
            {[
              { id: 'cadastro' as const, label: 'Dados Cadastrais', icon: 'lucide:id-card' },
              { id: 'historico' as const, label: 'Histórico de Saúde', icon: 'lucide:heart-pulse' },
            ].map((aba) => {
              const ativa = abaAtiva === aba.id;
              return (
                <chakra.button
                  key={aba.id}
                  type="button"
                  onClick={() => setAbaAtiva(aba.id)}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  px={3.5}
                  py={2}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight={ativa ? 'semibold' : 'medium'}
                  cursor="pointer"
                  borderWidth="1px"
                  borderColor={ativa ? 'brand.500' : 'border.subtle'}
                  bg={ativa ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                  color={ativa ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                  transition="all 0.15s ease"
                  _hover={{ borderColor: ativa ? 'brand.500' : 'border.strong' }}
                >
                  <Icon icon={aba.icon} width={14} height={14} />
                  {aba.label}
                </chakra.button>
              );
            })}
          </HStack>
        </Box>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex={1} className="custom-scrollbar">
          {abaAtiva === 'cadastro' ? (
            <Stack gap={5}>
              {/* Documentos e Demográficos */}
              <Stack gap={2.5}>
                <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                  Documentação e perfil
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <DataTile
                    label="CPF"
                    value={maskCPF(paciente.cpf || '') || 'Não informado'}
                    mono
                    onCopy={paciente.cpf ? () => copiarTexto('CPF', maskCPF(paciente.cpf)) : undefined}
                  />
                  <DataTile
                    label="Cartão Nacional de Saúde (SUS)"
                    value={maskCartaoSUS(paciente.cartao_sus || '') || 'Não informado'}
                    mono={Boolean(paciente.cartao_sus)}
                    onCopy={
                      paciente.cartao_sus
                        ? () => copiarTexto('Cartão SUS', maskCartaoSUS(paciente.cartao_sus))
                        : undefined
                    }
                  />
                  <DataTile
                    label="Data de Nascimento"
                    value={idade ? `${formatarData(paciente.data_nascimento)} (${idade})` : formatarData(paciente.data_nascimento)}
                  />
                  <DataTile label="Sexo" value={formatarSexo(paciente.sexo)} />
                  <DataTile label="Raça / Cor" value={paciente.raca_cor || 'Não informado'} />
                  <DataTile label="Religião" value={paciente.religiao || 'Não informado'} />
                </SimpleGrid>
              </Stack>

              {/* Filiação */}
              <Stack gap={2.5}>
                <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                  Filiação
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <DataTile label="Nome da Mãe" value={paciente.nome_mae || 'Não informado'} />
                  <DataTile label="Nome do Pai" value={paciente.nome_pai || 'Não informado'} />
                </SimpleGrid>
              </Stack>

              {/* Contato e Endereço */}
              <Stack gap={2.5}>
                <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                  Contato e localização
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <DataTile
                    label="Telefone / WhatsApp"
                    value={maskTelefone(paciente.telefone || '') || 'Não informado'}
                    onCopy={
                      paciente.telefone
                        ? () => copiarTexto('Telefone', maskTelefone(paciente.telefone))
                        : undefined
                    }
                  />
                  <DataTile label="E-mail" value={paciente.email || 'Não informado'} />
                </SimpleGrid>
                <DataTile label="Endereço Completo" value={paciente.endereco || 'Endereço não cadastrado'} />
              </Stack>
            </Stack>
          ) : (
            <Stack gap={3}>
              <Text fontSize="xs" color="fg.muted">
                {podeEditarHistorico
                  ? 'Consulte, inclua ou atualize condições, alergias, medicações em uso, antecedentes, vulnerabilidades e vacinas.'
                  : 'Visualização do histórico de saúde persistente em modo somente leitura.'}
              </Text>
              <HistoricoSaudeCards
                pacienteId={paciente.id}
                paciente={paciente}
                readOnly={!podeEditarHistorico}
              />
            </Stack>
          )}
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={4} fontSize="xs" color="fg.muted" flexWrap="wrap">
            <HStack gap={1.5}>
              <Icon icon="lucide:clock" width={13} height={13} />
              <Text>Cadastro: {formatarDataHora(paciente.criado_em)}</Text>
            </HStack>
            {paciente.atualizado_em && (
              <HStack gap={1.5} display={{ base: 'none', sm: 'inline-flex' }}>
                <Icon icon="lucide:history" width={13} height={13} />
                <Text>Atualizado: {formatarDataHora(paciente.atualizado_em)}</Text>
              </HStack>
            )}
          </HStack>

          <Button
            type="button"
            size="sm"
            h="36px"
            px={5}
            rounded="xl"
            variant="outline"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.primary"
            fontWeight="semibold"
            fontSize="xs"
            cursor="pointer"
            onClick={onClose}
            _hover={{ bg: 'bg.muted' }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

function DataTile({
  label,
  value,
  mono,
  onCopy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy?: () => void;
}) {
  return (
    <Flex
      bg="bg.subtle"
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
          {label}
        </Text>
        <Text
          fontSize="sm"
          fontWeight="semibold"
          fontFamily={mono ? 'mono' : undefined}
          color="fg.primary"
          mt={0.5}
          wordBreak="break-word"
        >
          {value}
        </Text>
      </Box>
      {onCopy && (
        <IconButton
          type="button"
          aria-label={`Copiar ${label}`}
          title={`Copiar ${label}`}
          variant="ghost"
          size="xs"
          rounded="lg"
          color="fg.muted"
          cursor="pointer"
          onClick={onCopy}
          _hover={{ color: 'brand.600', bg: 'bg.surface' }}
        >
          <Icon icon="lucide:copy" width={14} height={14} />
        </IconButton>
      )}
    </Flex>
  );
}
