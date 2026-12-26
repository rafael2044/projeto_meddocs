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
import { useAuth } from '@/contexts/AuthContext';

interface MinhaContaData {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  role_id: number;
  roles?: { id: number; nome: string }[];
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

function InfoField({ label, value, technical = false }: { label: string; value: string; technical?: boolean }) {
  return (
    <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" minW={0}>
      <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted" mb={1.5}>
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="600" color="fg.primary" wordBreak="break-word" fontFamily={technical ? 'mono' : undefined} fontVariantNumeric="tabular-nums">
        {value}
      </Text>
    </Box>
  );
}

export default function MinhaContaPage() {
  const { user } = useAuth();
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
      <Flex role="alert" align="center" justify="center" py={16} px={6} bg="bg.surface" borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
        <Text color={{ base: 'rose.600', _dark: 'rose.400' }} fontSize="sm" fontWeight="600">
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
    <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      {/* Cabeçalho do Perfil */}
      <Flex
        bg="bg.surface"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        px={{ base: 5, md: 7 }}
        py={{ base: 4, md: 5 }}
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'flex-start', sm: 'center' }}
        justify="space-between"
        gap={4}
        flexShrink={0}
      >
        <HStack gap={4} minW={0}>
          <Flex
            w={14}
            h={14}
            rounded="sm"
            bg={{ base: 'brand.600', _dark: 'brand.500' }}
            color="white"
            align="center"
            justify="center"
            fontFamily="mono"
            fontWeight="700"
            fontSize="lg"
            flexShrink={0}
          >
            {iniciais}
          </Flex>
          <Box minW={0}>
            <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.18em" textTransform="uppercase" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>MINHA CONTA • MEDDOCS</Text>
            <HStack gap={2.5} flexWrap="wrap">
              <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} fontWeight="700" color="fg.primary" letterSpacing="-0.02em" lineHeight={1.1} style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
                {data.nome}
              </Heading>
              <Badge
                px={2.5}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.06em"
                bg={
                  data.ativo
                    ? { base: 'emerald.50', _dark: 'emerald.950/40' }
                    : { base: 'rose.50', _dark: 'rose.950/40' }
                }
                color={
                  data.ativo
                    ? { base: 'emerald.700', _dark: 'emerald.400' }
                    : { base: 'rose.700', _dark: 'rose.400' }
                }
              >
                {data.ativo ? 'Ativo' : 'Inativo'}
              </Badge>
            </HStack>
            <Text fontSize="xs" color="fg.secondary" mt={1} wordBreak="break-word">
              {user?.role_nome || data.role?.nome || 'Sem cargo'}
              {data.email ? ` • ${data.email}` : ''}
            </Text>
          </Box>
        </HStack>

        <Can permission="usuario:alterar_senha">
          <Button
            type="button"
            onClick={() => setIsAlterarSenhaOpen(true)}
            h="36px"
            px={4}
            bg={{ base: 'brand.600', _dark: 'brand.500' }}
            color="white"
            rounded="sm"
            fontSize="xs"
            fontWeight="600"
            _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
            gap={2}
            flexShrink={0}
          >
            <Icon icon="lucide:key-round" width={16} height={16} />
            Alterar Senha
          </Button>
        </Can>
      </Flex>

      {/* Navegação por Abas */}
      <HStack role="tablist" aria-label="Informações da conta" gap={5} px={{ base: 5, md: 7 }} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle" overflowX="auto" flexShrink={0}>
        {abas.map((aba, indice) => {
          const ativa = abaAtiva === aba.id;
          return (
            <chakra.button
              key={aba.id}
              type="button"
              role="tab"
              id={`minha-conta-aba-${aba.id}`}
              aria-selected={ativa}
              aria-controls="minha-conta-conteudo"
              tabIndex={ativa ? 0 : -1}
              onKeyDown={(event) => {
                const direcao = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                if (!direcao && event.key !== 'Home' && event.key !== 'End') return;
                event.preventDefault();
                const proxima = event.key === 'Home' ? abas[0] : event.key === 'End' ? abas[abas.length - 1] : abas[(indice + direcao + abas.length) % abas.length];
                setAbaAtiva(proxima.id);
                document.getElementById(`minha-conta-aba-${proxima.id}`)?.focus();
              }}
              onClick={() => setAbaAtiva(aba.id)}
              display="inline-flex"
              alignItems="center"
              gap={2}
              px={0}
              py={3}
              fontSize="11px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              borderBottomWidth="2px"
              borderColor={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'transparent'}
              bg="transparent"
              cursor="pointer"
              whiteSpace="nowrap"
              transition="all 0.15s"
              _hover={{ color: ativa ? undefined : 'fg.primary' }}
            >
              <Icon icon={aba.icon} width={15} height={15} />
              <span>{String(indice + 1).padStart(2, '0')} / {aba.label}</span>
              {typeof aba.badge === 'number' && (
                <Badge
                  px={1.5}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  bg={ativa ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.muted'}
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
      <Box id="minha-conta-conteudo" role="tabpanel" aria-labelledby={`minha-conta-aba-${abaAtiva}`} tabIndex={0} flex={1} minH={0} overflowY="auto" p={{ base: 5, md: 7 }}>
        {abaAtiva === 'conta' && (
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
            <InfoField label="Nome completo" value={data.nome} />
            <InfoField label="CPF" value={data.cpf ? maskCPF(data.cpf) : 'Não informado'} technical />
            <InfoField label="E-mail" value={data.email || 'Não informado'} />
            <InfoField label="Cargo ativo na sessão" value={user?.role_nome || data.role?.nome || '-'} />
            <InfoField label="Cargo principal" value={data.role?.nome || '-'} />
            <InfoField label="Cargos vinculados" value={data.roles?.map((cargo) => cargo.nome).join(', ') || data.role?.nome || '-'} />
            <GridItem colSpan={{ base: 1, sm: 2 }}>
              <InfoField label="Descrição do cargo principal" value={data.role?.descricao || '-'} />
            </GridItem>
            <InfoField label="Criado em" value={data.criado_em ? formatarData(data.criado_em) : '-'} technical />
            <InfoField
              label="Última atualização"
              technical
              value={data.atualizado_em ? formatarData(data.atualizado_em) : '-'}
            />
          </SimpleGrid>
        )}

        {abaAtiva === 'profissional' && data.profissional && (
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
            <InfoField label="Nome profissional" value={data.profissional.nome} />
            <InfoField label="CPF" value={maskCPF(data.profissional.cpf)} technical />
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
            <InfoField label="Registro no conselho" value={data.profissional.registro_conselho} technical />
            <InfoField
              label="Telefone"
              technical
              value={data.profissional.telefone ? maskTelefone(data.profissional.telefone) : '-'}
            />
            <InfoField label="E-mail profissional" value={data.profissional.email || '-'} />
            <InfoField
              label="Cartão SUS"
              technical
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
              <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted">
                Exibindo {permissoesFiltradas.length} de {data.todas_permissoes.length} permissões do cargo ativo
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
                  aria-label="Filtrar permissões da conta"
                  pl={9}
                  h="36px"
                  fontSize="xs"
                  rounded="sm"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                />
              </Box>
            </Flex>

            {permissoesFiltradas.length > 0 ? (
              <Flex wrap="wrap" gap={2}>
                {permissoesFiltradas.map((perm) => (
                  <Badge
                    key={perm}
                    px={2.5}
                    py={1}
                    bg="bg.subtle"
                    color="fg.secondary"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    fontSize="11px"
                    fontWeight="600"
                    fontFamily="mono"
                    rounded="sm"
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

      <Flex px={{ base: 5, md: 7 }} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="space-between" gap={3} flexWrap="wrap" flexShrink={0}>
        <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Perfil pessoal</Text>
        <Text fontSize="xs" color="fg.muted">Dados cadastrais e permissões de acesso</Text>
      </Flex>

      <AlterarSenhaModal isOpen={isAlterarSenhaOpen} onClose={() => setIsAlterarSenhaOpen(false)} />
    </Flex>
  );
}
