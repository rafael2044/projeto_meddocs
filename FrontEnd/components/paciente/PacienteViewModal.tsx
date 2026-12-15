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
import { formatarEndereco } from '@/utils/endereco';
import { useCan } from '@/components/Can';
import { HistoricoSaudeCards } from '@/components/atendimento/historico-saude/HistoricoSaudeCards';

interface PacienteViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  paciente: any | null;
}

export function PacienteViewModal(props: PacienteViewModalProps) {
  if (!props.isOpen || !props.paciente) return null;
  return (
    <PacienteViewDialog
      key={props.paciente.id}
      {...props}
    />
  );
}

type AbaVisualizacao = 'cadastro' | 'historico';

function PacienteViewDialog({ onClose, paciente }: PacienteViewModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaVisualizacao>('cadastro');
  const podeEditarHistorico = useCan({
    permissions: ['paciente:atualizar', 'atendimento:atualizar', 'atendimento:triagem:pagina'],
  });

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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="3xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <HStack gap={3.5} align="flex-start" minW={0}>
            <Flex
              w={11}
              h={11}
              mt={0.5}
              rounded="sm"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={swissAccent}
              fontSize="sm"
              fontFamily="mono"
              fontWeight="700"
              flexShrink={0}
            >
              {obterIniciais(paciente.nome)}
            </Flex>
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
                mb={1}
              >
                PRONTUÁRIO • MEDDOCS
              </Text>
              <HStack gap={2} flexWrap="wrap" align="center">
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color={swissFgPrimary}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  truncate
                >
                  {paciente.nome}
                </Heading>
                <Badge
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  variant="subtle"
                  colorPalette={paciente.esta_internado ? 'indigo' : 'emerald'}
                >
                  {paciente.esta_internado ? 'Internado' : 'Ativo'}
                </Badge>
              </HStack>
              <HStack gap={2.5} mt={1} fontSize="xs" color={swissFgMuted} flexWrap="wrap">
                {paciente.numero_prontuario && (
                  <Text fontFamily="mono" fontWeight="600" color={swissFgSecondary}>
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
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            color={swissFgMuted}
            rounded="sm"
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Abas Editoriais */}
        <HStack
          gap={5}
          px={6}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          flexShrink={0}
          overflowX="auto"
        >
          {[
            { id: 'cadastro' as const, label: '01 / DADOS CADASTRAIS' },
            { id: 'historico' as const, label: '02 / HISTÓRICO DE SAÚDE' },
          ].map((aba) => {
            const ativa = abaAtiva === aba.id;
            return (
              <chakra.button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                py={2.5}
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                whiteSpace="nowrap"
                display="inline-flex"
                alignItems="center"
                gap={1.5}
                color={ativa ? swissAccent : swissFgMuted}
                borderBottomWidth="2px"
                borderColor={ativa ? swissAccent : 'transparent'}
                mb="-1px"
                bg="transparent"
                cursor="pointer"
                transition="color 0.15s ease"
                _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
              >
                {aba.label}
              </chakra.button>
            );
          })}
        </HStack>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6} className="custom-scrollbar">
          {abaAtiva === 'cadastro' ? (
            <Stack gap={5}>
              {/* Documentos e Demográficos */}
              <Stack gap={2.5}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.14em" color={swissFgMuted}>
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
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.14em" color={swissFgMuted}>
                  Filiação
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <DataTile label="Nome da Mãe" value={paciente.nome_mae || 'Não informado'} />
                  <DataTile label="Nome do Pai" value={paciente.nome_pai || 'Não informado'} />
                </SimpleGrid>
              </Stack>

              {/* Contato e Endereço */}
              <Stack gap={2.5}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.14em" color={swissFgMuted}>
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
                <DataTile label="Endereço Completo" value={formatarEndereco(paciente) || 'Endereço não cadastrado'} />
              </Stack>
            </Stack>
          ) : (
            <Stack gap={3}>
              <Text fontSize="xs" color={swissFgMuted}>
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

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={4} fontSize="xs" color={swissFgMuted} flexWrap="wrap">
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
            variant="outline"
            onClick={onClose}
            h="36px"
            px={5}
            rounded="sm"
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            fontSize="xs"
            fontWeight="600"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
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
  const swissBorder = 'border.subtle';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgMuted = 'fg.muted';

  return (
    <Flex
      bg={swissSubtle}
      p={3.5}
      rounded="sm"
      borderWidth="1px"
      borderColor={swissBorder}
      align="center"
      justify="space-between"
      gap={2}
    >
      <Box minW={0}>
        <Text
          fontSize="10px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.1em"
          textTransform="uppercase"
          color={swissFgMuted}
        >
          {label}
        </Text>
        <Text
          fontSize="sm"
          fontWeight="semibold"
          fontFamily={mono ? 'mono' : undefined}
          color={swissFgPrimary}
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
          rounded="sm"
          color={swissFgMuted}
          cursor="pointer"
          onClick={onCopy}
          _hover={{ color: 'brand.600', bg: swissSurface }}
        >
          <Icon icon="lucide:copy" width={14} height={14} />
        </IconButton>
      )}
    </Flex>
  );
}
