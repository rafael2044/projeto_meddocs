'use client';

import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { CadastroCatalogoPage } from '@/components/CadastroCatalogoPage';
import { catalogoLeitoService, type SetorCatalogoLeito } from '@/services/catalogoLeitoService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

type Catalogo = keyof Pick<typeof catalogoLeitoService, 'tipos' | 'status' | 'atributos' | 'quartos'>;
type Registro = {
  id: number;
  nome: string;
  descricao?: string;
  ativo?: boolean;
  bloqueia_leito?: boolean;
  is_isolamento?: boolean;
  setor_id?: number;
  setor?: SetorCatalogoLeito;
};
type Listar<T> = (skip: number, limit: number, nome?: string, ativo?: boolean) => Promise<PaginatedResponse<T>>;

interface Definicao {
  titulo: string;
  subtitulo: string;
  novo: string;
  icone: string;
  permissao: string;
  listar: Listar<Registro>;
  rotuloNome?: string;
  colunas?: { titulo: string; render: (registro: Registro) => ReactNode }[];
  podeExcluir?: (registro: Registro) => boolean;
}

function mapearLista<T>(listar: Listar<T>, mapear: (registro: T) => Registro): Listar<Registro> {
  return async (skip, limit, nome, ativo) => {
    const resposta = await listar(skip, limit, nome, ativo);
    return { ...resposta, dados: resposta.dados.map(mapear) };
  };
}

const statusOperacional = (registro?: Registro) => registro?.id === 1 || registro?.id === 2;

const definicoes: Record<Catalogo, Definicao> = {
  tipos: {
    titulo: 'Tipos de Leito',
    subtitulo: 'Gerencie os tipos disponíveis no cadastro de leitos.',
    novo: 'Novo tipo',
    icone: 'lucide:list',
    permissao: 'tipo_leito',
    rotuloNome: 'Descrição',
    listar: mapearLista(catalogoLeitoService.tipos.listar, (item) => ({
      id: item.id,
      nome: item.descricao,
      ativo: item.status,
    })),
    podeExcluir: (item) => item.id !== 1,
  },
  status: {
    titulo: 'Status de Leito',
    subtitulo: 'Configure as situações dos leitos e quais bloqueiam a ocupação.',
    novo: 'Novo status',
    icone: 'lucide:activity',
    permissao: 'status_leito',
    rotuloNome: 'Descrição',
    listar: mapearLista(catalogoLeitoService.status.listar, (item) => ({
      id: item.id,
      nome: item.descricao,
      ativo: item.status,
      bloqueia_leito: item.bloqueia_leito,
    })),
    colunas: [{ titulo: 'Bloqueia ocupação', render: (item) => (item.bloqueia_leito ? 'Sim' : 'Não') }],
    podeExcluir: (item) => !statusOperacional(item),
  },
  atributos: {
    titulo: 'Atributos de Leito',
    subtitulo: 'Cadastre as características que podem ser vinculadas aos leitos.',
    novo: 'Novo atributo',
    icone: 'lucide:tags',
    permissao: 'atributo_leito',
    listar: mapearLista(catalogoLeitoService.atributos.listar, (item) => ({
      id: item.id,
      nome: item.nome,
      descricao: item.descricao ?? undefined,
      ativo: item.status,
    })),
  },
  quartos: {
    titulo: 'Quartos / Enfermarias',
    subtitulo: 'Gerencie os quartos / enfermarias por setor e identifique os de isolamento.',
    novo: 'Novo quarto / enfermaria',
    icone: 'lucide:door-open',
    permissao: 'quarto',
    listar: catalogoLeitoService.quartos.listar,
    colunas: [
      { titulo: 'Setor', render: (item) => item.setor?.nome ?? '—' },
      { titulo: 'Isolamento', render: (item) => (item.is_isolamento ? 'Sim' : 'Não') },
    ],
  },
};

function EditorCatalogo({
  catalogo,
  registro,
  fechar,
  recarregar,
}: {
  catalogo: Catalogo;
  registro?: Registro;
  fechar: () => void;
  recarregar: () => void;
}) {
  const titulo = useId();
  const config = definicoes[catalogo];
  const [enfermarias, setEnfermarias] = useState<SetorCatalogoLeito[]>();
  const [enfermariaId, setEnfermariaId] = useState(String(registro?.setor_id ?? ''));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const statusFixo = catalogo === 'status' && statusOperacional(registro);

  useEffect(() => {
    if (catalogo !== 'quartos') return;
    const controller = new AbortController();
    void catalogoLeitoService
      .setores(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setEnfermarias(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os setores de internação.'));
        }
      });
    return () => controller.abort();
  }, [catalogo]);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    const campos = new FormData(event.currentTarget);
    const nome = String(campos.get('nome') ?? '').trim();
    if (!nome) {
      setErro(`Preencha o campo ${config.rotuloNome ?? 'Nome'}.`);
      return;
    }
    if (catalogo === 'quartos' && !campos.get('enfermaria_id')) {
      setErro('Selecione uma enfermaria.');
      return;
    }
    const id = registro?.id;
    const status = statusFixo || campos.has('ativo');
    setOcupado(true);
    setErro('');
    try {
      switch (catalogo) {
        case 'tipos':
          await catalogoLeitoService.tipos.salvar({ descricao: nome, status }, id);
          break;
        case 'status':
          await catalogoLeitoService.status.salvar(
            {
              descricao: nome,
              status,
              bloqueia_leito: statusFixo ? id === 2 : campos.has('bloqueia_leito'),
            },
            id
          );
          break;
        case 'atributos':
          await catalogoLeitoService.atributos.salvar(
            {
              nome,
              descricao: String(campos.get('descricao') ?? '').trim() || null,
              status,
            },
            id
          );
          break;
        case 'quartos':
          await catalogoLeitoService.quartos.salvar(
            {
              nome,
              setor_id: Number(campos.get('enfermaria_id')),
              is_isolamento: campos.has('is_isolamento'),
            },
            id
          );
          break;
      }
      toast.success(registro ? 'Cadastro atualizado.' : 'Cadastro criado.');
      recarregar();
      fechar();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o cadastro.'));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        onSubmit={salvar}
        display="flex"
        flexDirection="column"
        maxH="90vh"
        w="full"
        maxW="md"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
      >
        <Flex
          as="header"
          flexShrink={0}
          align="center"
          justify="space-between"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <HStack gap={3}>
            <Flex
              h={11}
              w={11}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon={config.icone} width={20} height={20} />
            </Flex>
            <Heading as="h2" id={titulo} fontSize="lg" fontWeight="bold" color="fg.primary">
              {registro ? 'Editar cadastro' : config.novo}
            </Heading>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            onClick={fechar}
            disabled={ocupado}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <chakra.fieldset
          disabled={ocupado}
          border="none"
          m={0}
          p={6}
          minH={0}
          overflowY="auto"
        >
          <Stack gap={4}>
            {erro && (
              <Text
                role="alert"
                rounded="xl"
                bg={{ base: 'rose.50', _dark: 'rose.950' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                px={3}
                py={2}
                fontSize="xs"
                fontWeight="semibold"
              >
                {erro}
              </Text>
            )}

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                {config.rotuloNome ?? 'Nome'}
              </chakra.label>
              <Input
                name="nome"
                required
                autoFocus
                maxLength={150}
                defaultValue={registro?.nome}
                h={10}
                fontSize="sm"
                rounded="xl"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'blue.500' }}
              />
            </Box>

            {catalogo === 'atributos' && (
              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Descrição
                </chakra.label>
                <Textarea
                  name="descricao"
                  defaultValue={registro?.descricao}
                  rows={3}
                  fontSize="sm"
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  _focus={{ borderColor: 'blue.500' }}
                />
              </Box>
            )}

            {catalogo === 'quartos' ? (
              <>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Enfermaria
                  </chakra.label>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: String(!enfermarias
                          ? 'Carregando enfermarias…'
                          : enfermarias.length
                            ? 'Selecione'
                            : 'Nenhuma enfermaria cadastrada') }, ...(enfermarias ?? []).map((enfermaria) => ({ value: String(enfermaria.id), label: String(enfermaria.nome) }))] });
                    return (
                      <Select.Root collection={_col1} value={[String((enfermariaId) ?? '')]} onValueChange={(details) => setEnfermariaId((details.value[0] ?? ''))} disabled={!enfermarias?.length} name="enfermaria_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
                            <Select.ValueText placeholder={String(!enfermarias
                          ? 'Carregando enfermarias…'
                          : enfermarias.length
                            ? 'Selecione'
                            : 'Nenhuma enfermaria cadastrada')} truncate />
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

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2}
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  cursor="pointer"
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(registro?.is_isolamento)} name="is_isolamento"><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Quarto de isolamento
                </chakra.label>
              </>
            ) : (
              <>
                {catalogo === 'status' && (
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={2}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    cursor={statusFixo ? 'not-allowed' : 'pointer'}
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(statusFixo ? registro?.id === 2 : registro?.bloqueia_leito)} disabled={statusFixo} name="bloqueia_leito"><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    Bloqueia ocupação do leito
                  </chakra.label>
                )}
                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2}
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  cursor={statusFixo ? 'not-allowed' : 'pointer'}
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(statusFixo || (registro?.ativo ?? true))} disabled={statusFixo} name="ativo"><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Ativo
                </chakra.label>
                {statusFixo && (
                  <Text fontSize="xs" color="fg.muted">
                    Disponibilidade definida pelo sistema.
                  </Text>
                )}
              </>
            )}
          </Stack>
        </chakra.fieldset>

        <Flex
          as="footer"
          flexShrink={0}
          justify="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={fechar}
            disabled={ocupado}
            rounded="xl"
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={ocupado || (catalogo === 'quartos' && !enfermarias?.length)}
            rounded="xl"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="white"
          >
            {ocupado ? 'Salvando…' : 'Salvar'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}

function configurar(catalogo: Catalogo) {
  return {
    ...definicoes[catalogo],
    temStatus: catalogo !== 'quartos',
    temDescricao: catalogo === 'atributos',
    excluir: catalogoLeitoService[catalogo].excluir,
    renderFormulario: (registro: Registro | undefined, fechar: () => void, recarregar: () => void) => (
      <EditorCatalogo
        key={registro?.id ?? 'novo'}
        catalogo={catalogo}
        registro={registro}
        fechar={fechar}
        recarregar={recarregar}
      />
    ),
  };
}

const configuracoes = {
  tipos: configurar('tipos'),
  status: configurar('status'),
  atributos: configurar('atributos'),
  quartos: configurar('quartos'),
};

export function CadastroCatalogosLeito({ catalogo }: { catalogo: Catalogo }) {
  return <CadastroCatalogoPage config={configuracoes[catalogo]} />;
}
