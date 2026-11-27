'use client';

import { useEffect, useState, ReactNode } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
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

function CollapsibleSection({
  icon,
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  icon: string;
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Box
      bg="bg.surface"
      borderRadius="2xl"
      boxShadow="sm"
      borderWidth="1px"
      borderColor="border.subtle"
      overflow="hidden"
    >
      <chakra.button
        type="button"
        onClick={() => setOpen(!open)}
        w="full"
        px="6"
        py="4"
        display="flex"
        alignItems="center"
        gap="3"
        bg="transparent"
        border="none"
        _hover={{ bg: { base: 'gray.50', _dark: 'whiteAlpha.50' } }}
        transition="background 0.2s"
        cursor="pointer"
      >
        <Box color="blue.600" flexShrink={0} display="inline-flex" alignItems="center">
          <Icon icon={icon} width={20} height={20} />
        </Box>
        <Heading
          as="h2"
          fontSize="sm"
          fontWeight="black"
          color="fg.primary"
          textTransform="uppercase"
          letterSpacing="widest"
          textAlign="left"
        >
          {title}
        </Heading>
        {badge && (
          <Badge
            ml="2"
            px="2"
            py="0.5"
            bg="bg.subtle"
            color="fg.muted"
            fontSize="0.625rem"
            fontWeight="bold"
            borderRadius="lg"
          >
            {badge}
          </Badge>
        )}
        <Box
          color="fg.muted"
          ml="auto"
          flexShrink={0}
          display="inline-flex"
          alignItems="center"
          transition="transform 0.2s"
        >
          <Icon
            icon={open ? 'lucide:chevron-up' : 'lucide:chevron-down'}
            width={16}
            height={16}
          />
        </Box>
      </chakra.button>
      {open && (
        <Box px="6" pb="6" borderTopWidth="1px" borderColor="border.subtle">
          {children}
        </Box>
      )}
    </Box>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Text
        fontSize="0.625rem"
        fontWeight="black"
        color="fg.muted"
        textTransform="uppercase"
        letterSpacing="widest"
        mb="1"
      >
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="bold" color="fg.primary">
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

  if (loading) return <LoadingOverlay />;

  if (erro) {
    return (
      <Flex align="center" justify="center" h="full">
        <Text color="red.500" fontSize="sm" fontWeight="bold">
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

  return (
    <Stack maxW="4xl" mx="auto" gap="4">
      {/* Cabeçalho */}
      <Flex align="center" gap="4" wrap="wrap">
        <Flex
          w="14"
          h="14"
          borderRadius="2xl"
          bgGradient="to-br"
          gradientFrom="blue.600"
          gradientTo="blue.800"
          align="center"
          justify="center"
          color="white"
          fontWeight="black"
          fontSize="xl"
          boxShadow="lg"
          flexShrink={0}
        >
          {data.nome.charAt(0).toUpperCase()}
        </Flex>
        <Box minW="0">
          <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" truncate>
            {data.nome}
          </Heading>
          <Text
            fontSize="0.625rem"
            fontWeight="black"
            color={{ base: 'blue.600', _dark: 'blue.400' }}
            textTransform="uppercase"
            letterSpacing="widest"
          >
            {data.role?.nome || 'Sem cargo'}
          </Text>
        </Box>
        <Badge
          px="3"
          py="1"
          fontSize="0.625rem"
          fontWeight="black"
          textTransform="uppercase"
          letterSpacing="widest"
          borderRadius="xl"
          bg={
            data.ativo
              ? { base: 'green.100', _dark: 'green.900/40' }
              : { base: 'red.100', _dark: 'red.900/40' }
          }
          color={
            data.ativo
              ? { base: 'green.700', _dark: 'green.400' }
              : { base: 'red.700', _dark: 'red.400' }
          }
        >
          {data.ativo ? 'Ativo' : 'Inativo'}
        </Badge>

        <Can permission="usuario:alterar_senha">
          <Button
            type="button"
            onClick={() => setIsAlterarSenhaOpen(true)}
            ml="auto"
            px="4"
            py="2.5"
            h="auto"
            colorPalette="blue"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            _active={{ transform: 'scale(0.95)' }}
            color="white"
            borderRadius="xl"
            fontWeight="black"
            fontSize="0.625rem"
            textTransform="uppercase"
            letterSpacing="0.2em"
            boxShadow="0 10px 15px -3px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)"
            transition="all 0.2s"
            gap="2"
          >
            <Icon icon="lucide:key-round" width={16} height={16} />
            Alterar Senha
          </Button>
        </Can>
      </Flex>

      {/* Dados da Conta */}
      <CollapsibleSection icon="lucide:user" title="Dados da Conta" defaultOpen>
        <SimpleGrid pt="4" columns={{ base: 1, sm: 2 }} gap="5">
          <InfoItem label="ID" value={String(data.id)} />
          <InfoItem label="Nome" value={data.nome} />
          <InfoItem label="CPF" value={data.cpf ? maskCPF(data.cpf) : 'Não informado'} />
          <InfoItem label="E-mail" value={data.email || 'Não informado'} />
          <InfoItem label="Cargo" value={data.role?.nome || '-'} />
          <InfoItem label="Descrição do Cargo" value={data.role?.descricao || '-'} />
          <InfoItem label="Status" value={data.ativo ? 'Ativo' : 'Inativo'} />
          <InfoItem label="Criado em" value={data.criado_em ? formatarData(data.criado_em) : '-'} />
          <InfoItem label="Atualizado em" value={data.atualizado_em ? formatarData(data.atualizado_em) : '-'} />
        </SimpleGrid>
      </CollapsibleSection>

      {/* Profissional Vinculado */}
      {data.profissional && (
        <CollapsibleSection icon="healthicons:doctor-outline-24px" title="Profissional Vinculado">
          <SimpleGrid pt="4" columns={{ base: 1, sm: 2 }} gap="5">
            <InfoItem label="Nome" value={data.profissional.nome} />
            <InfoItem label="CPF" value={maskCPF(data.profissional.cpf)} />
            <InfoItem label="Tipo" value={data.profissional.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'} />
            <InfoItem
              label="Nível"
              value={
                data.profissional.nivel_profissional === 'SUPERIOR'
                  ? 'Superior'
                  : data.profissional.nivel_profissional === 'TECNICO'
                  ? 'Técnico'
                  : '-'
              }
            />
            <InfoItem
              label="Conselho"
              value={
                data.profissional.conselho
                  ? `${data.profissional.conselho.nome} (${data.profissional.conselho.sigla})`
                  : '-'
              }
            />
            <InfoItem label="Registro no Conselho" value={data.profissional.registro_conselho} />
            <InfoItem
              label="Telefone"
              value={data.profissional.telefone ? maskTelefone(data.profissional.telefone) : '-'}
            />
            <InfoItem label="E-mail" value={data.profissional.email || '-'} />
            <InfoItem
              label="Cartão SUS"
              value={data.profissional.cartao_sus ? maskCartaoSUS(data.profissional.cartao_sus) : '-'}
            />
            <GridItem colSpan={{ base: 1, sm: 2 }}>
              <InfoItem
                label="Especialidades"
                value={
                  data.profissional.especialidades.length > 0
                    ? data.profissional.especialidades.map((e) => e.nome).join(', ')
                    : '-'
                }
              />
            </GridItem>
          </SimpleGrid>
        </CollapsibleSection>
      )}

      {/* Permissões */}
      <CollapsibleSection icon="lucide:shield-check" title="Permissões" badge={`${data.todas_permissoes.length}`}>
        <Box pt="4">
          {data.todas_permissoes.length > 0 ? (
            <Flex wrap="wrap" gap="2">
              {data.todas_permissoes.map((perm, i) => (
                <Badge
                  key={i}
                  px="3"
                  py="1"
                  bg="bg.subtle"
                  color="fg.secondary"
                  fontSize="0.625rem"
                  fontWeight="bold"
                  letterSpacing="wider"
                  borderRadius="lg"
                  textTransform="none"
                >
                  {perm}
                </Badge>
              ))}
            </Flex>
          ) : (
            <Text fontSize="sm" color="fg.muted">
              Nenhuma permissão atribuída.
            </Text>
          )}
        </Box>
      </CollapsibleSection>

      <AlterarSenhaModal isOpen={isAlterarSenhaOpen} onClose={() => setIsAlterarSenhaOpen(false)} />
    </Stack>
  );
}
