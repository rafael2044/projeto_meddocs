'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { usuarioService } from '@/services/usuarioService';
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { AlterarSenhaModal } from '@/components/minha-conta/AlterarSenhaModal';
import { Can } from '@/components/Can';

interface MinhaContaData {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  role_id: number;
  ativo: boolean;
  profissional_id?: number;
  criado_em: string;
  atualizado_em?: string;
  role: { id: number; nome: string; descricao: string };
  profissional?: {
    id: number;
    nome: string;
    registro_conselho: string;
    cpf: string;
    cartao_sus?: string;
    telefone?: string;
    email?: string;
    tipo_de_profissional: string;
    nivel_profissional?: string;
    conselho?: { id: number; nome: string; sigla: string };
    especialidades: { id: number; nome: string }[];
  };
  permissoes_diretas: { id: number; nome: string; descricao: string }[];
  todas_permissoes: string[];
}

type AbaConta = 'conta' | 'profissional' | 'permissoes';

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <Box p={3.5} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
      <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" wordBreak="break-word">
        {value}
      </Text>
    </Box>
  );
}

export default function MinhaContaPage() {
  const [data, setData] = useState<MinhaContaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [isAlterarSenhaOpen, setIsAlterarSenhaOpen] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<AbaConta>('conta');
  const [buscaPermissao, setBuscaPermissao] = useState('');

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const perfil = await usuarioService.meuPerfil();
        setData(perfil as unknown as MinhaContaData);
      } catch {
        setErro('Erro ao carregar dados da conta.');
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, []);

  const permissoesFiltradas = useMemo(() => {
    if (!data?.todas_permissoes) return [];
    const termo = buscaPermissao.trim().toLowerCase();
    if (!termo) return data.todas_permissoes;
    return data.todas_permissoes.filter((p) => p.toLowerCase().includes(termo));
  }, [data?.todas_permissoes, buscaPermissao]);

  if (loading) return <LoadingOverlay />;

  if (erro) {
    return (
      <Flex align="center" justify="center" py={16}>
        <Text color="red.500" fontSize="sm" fontWeight="semibold">
          {erro}
        </Text>
      </Flex>
    );
  }

  if (!data) return null;

  const formatarData = (dataStr: string) =>
    new Date(dataStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const iniciais = data.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const abas: { id: AbaConta; label: string; icon: string; badge?: number }[] = [
    { id: 'conta', label: 'Dados da Conta', icon: 'lucide:user' },
    ...(data.profissional
      ? [{ id: 'profissional' as const, label: 'Profissional', icon: 'lucide:stethoscope' }]
      : []),
    {
      id: 'permissoes',
      label: 'Permissões',
      icon: 'lucide:shield-check',
      badge: data.todas_permissoes.length,
    },
  ];

  return (
    <Stack maxW="5xl" mx="auto" gap={6} pb={8}>
      {/* Cabeçalho do Perfil */}
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="xl"
        p={{ base: 4, sm: 6 }}
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'flex-start', sm: 'center' }}
        justify="space-between"
        gap={4}
      >
        <HStack gap={4} minW={0}>
          <Flex
            w={14}
            h={14}
            rounded="xl"
            bg="brand.600"
            color="white"
            align="center"
            justify="center"
            fontWeight="bold"
            fontSize="lg"
            flexShrink={0}
          >
            {iniciais}
          </Flex>
          <Box minW={0}>
            <HStack gap={2.5} flexWrap="wrap">
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                {data.nome}
              </Heading>
              <Badge
                px={2.5}
                py={0.5}
                rounded="full"
                fontSize="xs"
                fontWeight="semibold"
                bg={
                  data.ativo
                    ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                    : { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' }
                }
                color={
                  data.ativo
                    ? { base: 'emerald.700', _dark: 'emerald.400' }
                    : { base: 'red.700', _dark: 'red.400' }
                }
              >
                {data.ativo ? 'Ativo' : 'Inativo'}
              </Badge>
            </HStack>
            <Text fontSize="sm" color="fg.muted" mt={0.5}>
              {data.role?.nome || 'Sem cargo'}
              {data.email ? ` • ${data.email}` : ''}
            </Text>
          </Box>
        </HStack>

        <Can permission="usuario:alterar_senha">
          <Button
            type="button"
            onClick={() => setIsAlterarSenhaOpen(true)}
            h="40px"
            px={4}
            bg="brand.600"
            color="white"
            rounded="lg"
            fontSize="sm"
            fontWeight="semibold"
            _hover={{ bg: 'brand.700' }}
            gap={2}
            flexShrink={0}
          >
            <Icon icon="lucide:key-round" width={16} height={16} />
            Alterar Senha
          </Button>
        </Can>
      </Flex>

      {/* Navegação por Abas */}
      <HStack gap={1} borderBottomWidth="1px" borderColor="border.subtle" overflowX="auto">
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <chakra.button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              display="inline-flex"
              alignItems="center"
              gap={2}
              px={4}
              py={2.5}
              fontSize="sm"
              fontWeight={ativa ? 'semibold' : 'medium'}
              color={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              borderBottomWidth="2px"
              borderColor={ativa ? 'brand.600' : 'transparent'}
              bg="transparent"
              cursor="pointer"
              whiteSpace="nowrap"
              transition="all 0.15s"
              _hover={{ color: ativa ? undefined : 'fg.primary' }}
            >
              <Icon icon={aba.icon} width={15} height={15} />
              <span>{aba.label}</span>
              {typeof aba.badge === 'number' && (
                <Badge
                  px={1.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  bg={ativa ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.18)' } : 'bg.subtle'}
                  color={ativa ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.muted'}
                >
                  {aba.badge}
                </Badge>
              )}
            </chakra.button>
          );
        })}
      </HStack>

      {/* Conteúdo das Abas */}
      <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={{ base: 4, sm: 6 }}>
        {abaAtiva === 'conta' && (
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
            <InfoField label="Nome completo" value={data.nome} />
            <InfoField label="CPF" value={data.cpf ? maskCPF(data.cpf) : 'Não informado'} />
            <InfoField label="E-mail" value={data.email || 'Não informado'} />
            <InfoField label="Cargo / Perfil" value={data.role?.nome || '-'} />
            <GridItem colSpan={{ base: 1, sm: 2 }}>
              <InfoField label="Descrição do cargo" value={data.role?.descricao || '-'} />
            </GridItem>
            <InfoField label="Criado em" value={data.criado_em ? formatarData(data.criado_em) : '-'} />
            <InfoField
              label="Última atualização"
              value={data.atualizado_em ? formatarData(data.atualizado_em) : '-'}
            />
          </SimpleGrid>
        )}

        {abaAtiva === 'profissional' && data.profissional && (
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
            <InfoField label="Nome profissional" value={data.profissional.nome} />
            <InfoField label="CPF" value={maskCPF(data.profissional.cpf)} />
            <InfoField
              label="Tipo"
              value={data.profissional.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'}
            />
            <InfoField
              label="Nível"
              value={
                data.profissional.nivel_profissional === 'SUPERIOR'
                  ? 'Superior'
                  : data.profissional.nivel_profissional === 'TECNICO'
                    ? 'Técnico'
                    : '-'
              }
            />
            <InfoField
              label="Conselho"
              value={
                data.profissional.conselho
                  ? `${data.profissional.conselho.nome} (${data.profissional.conselho.sigla})`
                  : '-'
              }
            />
            <InfoField label="Registro no conselho" value={data.profissional.registro_conselho} />
            <InfoField
              label="Telefone"
              value={data.profissional.telefone ? maskTelefone(data.profissional.telefone) : '-'}
            />
            <InfoField label="E-mail profissional" value={data.profissional.email || '-'} />
            <InfoField
              label="Cartão SUS"
              value={data.profissional.cartao_sus ? maskCartaoSUS(data.profissional.cartao_sus) : '-'}
            />
            <GridItem colSpan={{ base: 1, sm: 2 }}>
              <InfoField
                label="Especialidades"
                value={
                  data.profissional.especialidades.length > 0
                    ? data.profissional.especialidades.map((e) => e.nome).join(', ')
                    : '-'
                }
              />
            </GridItem>
          </SimpleGrid>
        )}

        {abaAtiva === 'permissoes' && (
          <Stack gap={4}>
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'stretch', sm: 'center' }}
              justify="space-between"
              gap={3}
            >
              <Text fontSize="xs" color="fg.muted">
                Exibindo {permissoesFiltradas.length} de {data.todas_permissoes.length} permissões atribuídas
              </Text>
              <Box position="relative" w={{ base: 'full', sm: '280px' }}>
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  value={buscaPermissao}
                  onChange={(e) => setBuscaPermissao(e.target.value)}
                  placeholder="Filtrar permissão..."
                  pl={9}
                  h="36px"
                  fontSize="xs"
                  rounded="lg"
                  bg="bg.subtle"
                  borderColor="border.input"
                />
              </Box>
            </Flex>

            {permissoesFiltradas.length > 0 ? (
              <Flex wrap="wrap" gap={2}>
                {permissoesFiltradas.map((perm, i) => (
                  <Badge
                    key={i}
                    px={2.5}
                    py={1}
                    bg="bg.subtle"
                    color="fg.secondary"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    fontSize="xs"
                    fontWeight="medium"
                    fontFamily="mono"
                    rounded="md"
                    textTransform="none"
                  >
                    {perm}
                  </Badge>
                ))}
              </Flex>
            ) : (
              <Text fontSize="sm" color="fg.muted" py={6} textAlign="center">
                Nenhuma permissão encontrada.
              </Text>
            )}
          </Stack>
        )}
      </Box>

      <AlterarSenhaModal isOpen={isAlterarSenhaOpen} onClose={() => setIsAlterarSenhaOpen(false)} />
    </Stack>
  );
}
