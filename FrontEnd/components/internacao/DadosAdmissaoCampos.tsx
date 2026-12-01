'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  Box,
  Flex,
  GridItem,
  Heading,
  Input,
  Text,
  Textarea,
  VisuallyHidden,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import {
  admissaoService,
  type ReferenciaInternacao,
  type TipoBuscaInternacao,
  type TipoCadastroInternacao,
} from '@/services/admissaoService';
import type { DadosAdmissao } from '@/types/internacao/internacao';
import type { LaudoAih } from '@/types/internacao/laudoAih';

function Campo({
  rotulo,
  icone,
  children,
}: {
  rotulo: string;
  icone?: string;
  children: ReactNode;
}) {
  return (
    <chakra.label display="block">
      <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
        {rotulo}
      </Text>
      {icone ? (
        <Box position="relative" display="block">
          <Box
            position="absolute"
            left={3.5}
            top="50%"
            transform="translateY(-50%)"
            pointerEvents="none"
            color="fg.muted"
            zIndex={1}
          >
            <Icon icon={icone} aria-hidden="true" width={16} height={16} />
          </Box>
          {children}
        </Box>
      ) : (
        children
      )}
    </chakra.label>
  );
}

function Secao({
  titulo,
  subtitulo,
  icone,
  children,
}: {
  titulo: string;
  subtitulo: string;
  icone: string;
  children: ReactNode;
}) {
  return (
    <chakra.fieldset
      display="grid"
      gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
      gap={4}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.subtle"
      p={5}
    >
      <VisuallyHidden asChild>
        <legend>{titulo}</legend>
      </VisuallyHidden>
      <GridItem colSpan={{ base: 1, sm: 2 }}>
        <Flex align="center" gap={2.5} borderBottomWidth="1px" borderColor="border.subtle" pb={2}>
          <Flex
            h={7}
            w={7}
            align="center"
            justify="center"
            rounded="lg"
            bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
            color={{ base: 'blue.600', _dark: 'blue.400' }}
          >
            <Icon icon={icone} width={16} height={16} />
          </Flex>
          <Box>
            <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
              {titulo}
            </Heading>
            <Text fontSize="11px" color="fg.muted">
              {subtitulo}
            </Text>
          </Box>
        </Flex>
      </GridItem>
      {children}
    </chakra.fieldset>
  );
}

function SelectOpcoes({
  rotulo,
  nome,
  tipo,
  obrigatorio,
  icone,
  valorInicial,
}: {
  rotulo: string;
  nome: string;
  tipo: TipoCadastroInternacao;
  obrigatorio?: boolean;
  icone: string;
  valorInicial?: number | null;
}) {
  const [opcoes, setOpcoes] = useState<ReferenciaInternacao[]>([]);
  const [valor, setValor] = useState<string>(valorInicial ? String(valorInicial) : '');
  const [status, setStatus] = useState('Carregando opções…');
  useEffect(() => {
    setValor(valorInicial ? String(valorInicial) : '');
  }, [valorInicial]);
  useEffect(() => {
    let ativo = true;
    admissaoService
      .listar(tipo)
      .then((dados) => {
        if (!ativo) return;
        setOpcoes(dados);
        setStatus(dados.length ? 'Selecione…' : 'Nenhuma opção cadastrada');
      })
      .catch(() => {
        if (ativo) setStatus('Falha ao carregar opções');
      });
    return () => {
      ativo = false;
    };
  }, [tipo]);

  return (
    <Campo rotulo={obrigatorio ? rotulo + ' *' : rotulo} icone={icone}>
      {(() => {
        const _col1 = createListCollection({ items: [{ value: '', label: String(status) }, ...opcoes.map((opcao) => ({ value: String(opcao.id), label: String(opcao.nome) }))] });
        return (
          <Select.Root collection={_col1} value={[String((valor) ?? '')]} onValueChange={(details) => setValor((details.value[0] ?? ''))} name={nome} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
            <Select.HiddenSelect />
            <Select.Control>
              <Select.Trigger aria-required={obrigatorio ? 'true' : undefined} pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm">
                <Select.ValueText placeholder={String(status)} truncate />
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
    </Campo>
  );
}

function rotuloReferencia(item: ReferenciaInternacao, tipo: TipoBuscaInternacao) {
  if (tipo === 'cid' && item.codigo) {
    return `${item.codigo} - ${item.descricao || item.nome || ''}`;
  }
  return item.nome || item.descricao || '';
}

function BuscaSelect({
  rotulo,
  nome,
  tipo,
  obrigatorio,
  valorInicial,
}: {
  rotulo: string;
  nome: string;
  tipo: TipoBuscaInternacao;
  obrigatorio?: boolean;
  valorInicial?: ReferenciaInternacao | null;
}) {
  const listaId = useId();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<ReferenciaInternacao[]>([]);
  const [selecionado, setSelecionado] = useState<ReferenciaInternacao | undefined>(
    valorInicial ?? undefined,
  );
  const [destaque, setDestaque] = useState(-1);
  const [status, setStatus] = useState('Carregando opções…');

  useEffect(() => {
    setSelecionado(valorInicial ?? undefined);
    setBusca('');
  }, [valorInicial?.id]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      admissaoService
        .buscar(tipo, busca, controller.signal)
        .then((dados) => {
          if (controller.signal.aborted) return;
          setResultados(dados);
          setDestaque(-1);
          setStatus(dados.length ? '' : 'Nenhum resultado encontrado');
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus('Falha ao carregar opções');
        });
    }, busca ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [tipo, busca]);

  function selecionar(item: ReferenciaInternacao) {
    setSelecionado(item);
    setAberto(false);
    setDestaque(-1);
  }

  return (
    <Box position="relative">
      <Campo rotulo={obrigatorio ? rotulo + ' *' : rotulo} icone="lucide:search">
        <Input
          type="text"
          required={obrigatorio}
          ref={(input) =>
            input?.setCustomValidity(
              !selecionado && busca.trim() ? 'Selecione uma opção da lista.' : '',
            )
          }
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={aberto}
          aria-controls={aberto ? listaId : undefined}
          aria-activedescendant={
            aberto && resultados[destaque] ? `${listaId}-${resultados[destaque].id}` : undefined
          }
          autoComplete="off"
          pl={10}
          pr={3.5}
          rounded="xl"
          borderColor="border.subtle"
          bg="bg.surface"
          fontSize="sm"
          maxLength={selecionado ? undefined : 150}
          placeholder={
            tipo === 'cid' || tipo === 'procedimento'
              ? 'Buscar por nome ou código'
              : 'Buscar por nome'
          }
          value={selecionado ? rotuloReferencia(selecionado, tipo) : busca}
          onFocus={() => setAberto(true)}
          onClick={() => setAberto(true)}
          onBlur={() => {
            setAberto(false);
            setDestaque(-1);
          }}
          onChange={(event) => {
            const termo = event.target.value.slice(0, 150);
            setSelecionado(undefined);
            setAberto(true);
            if (termo !== busca) {
              setBusca(termo);
              setResultados([]);
              setDestaque(-1);
              setStatus('Buscando…');
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && aberto) {
              event.preventDefault();
              event.stopPropagation();
              setAberto(false);
              setDestaque(-1);
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setAberto(true);
              if (resultados.length) {
                setDestaque((atual) =>
                  event.key === 'ArrowDown'
                    ? Math.min(atual + 1, resultados.length - 1)
                    : atual < 0
                      ? resultados.length - 1
                      : Math.max(atual - 1, 0),
                );
              }
            } else if (event.key === 'Enter' && aberto) {
              event.preventDefault();
              const item = resultados[destaque];
              if (item) selecionar(item);
            }
          }}
        />
      </Campo>
      <input type="hidden" name={nome} value={selecionado?.id ?? ''} />
      {aberto && (
        <Box
          position="absolute"
          zIndex={50}
          mt={1}
          w="full"
          overflow="hidden"
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          shadow="lg"
        >
          {status && (
            <Text role="status" px={4} py={3} fontSize="xs" fontWeight="medium" color="fg.muted">
              {status}
            </Text>
          )}
          <chakra.ul
            id={listaId}
            role="listbox"
            aria-label={rotulo}
            maxH={60}
            overflowY="auto"
            listStyleType="none"
            m={0}
            p={0}
          >
            {resultados.map((item, indice) => (
              <chakra.li
                key={item.id}
                id={`${listaId}-${item.id}`}
                role="option"
                aria-selected={item.id === selecionado?.id}
                ref={(elemento: HTMLLIElement | null) => {
                  if (indice === destaque) elemento?.scrollIntoView({ block: 'nearest' });
                }}
                cursor="pointer"
                px={4}
                py={2.5}
                fontSize="sm"
                color="fg.secondary"
                transition="colors 0.15s"
                bg={
                  indice === destaque
                    ? { base: 'blue.50', _dark: 'slate.800' }
                    : 'transparent'
                }
                _hover={{ bg: { base: 'blue.50', _dark: 'slate.800' } }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selecionar(item)}
              >
                {rotuloReferencia(item, tipo)}
              </chakra.li>
            ))}
          </chakra.ul>
        </Box>
      )}
    </Box>
  );
}

export function DadosAdmissaoCampos({
  solicitacaoAih,
}: {
  solicitacaoAih?: LaudoAih | null;
}) {
  const [incluirAcompanhante, setIncluirAcompanhante] = useState(false);
  const [inicio] = useState(() => {
    const agora = new Date();
    return new Date(agora.getTime() - agora.getTimezoneOffset() * 60_000).toISOString();
  });

  const procInicial: ReferenciaInternacao | null = solicitacaoAih?.procedimento
    ? {
        id: solicitacaoAih.procedimento.id,
        nome: solicitacaoAih.procedimento.nome,
        codigo: solicitacaoAih.procedimento.codigo,
      }
    : null;

  const cidInicial: ReferenciaInternacao | null = solicitacaoAih?.cid_principal
    ? {
        id: solicitacaoAih.cid_principal.id,
        nome: `${solicitacaoAih.cid_principal.codigo} - ${solicitacaoAih.cid_principal.descricao}`,
        codigo: solicitacaoAih.cid_principal.codigo,
        descricao: solicitacaoAih.cid_principal.descricao,
      }
    : null;

  const medicoInicial: ReferenciaInternacao | null = solicitacaoAih?.medico_solicitante
    ? {
        id: solicitacaoAih.medico_solicitante.id,
        nome: solicitacaoAih.medico_solicitante.nome,
      }
    : null;

  const especialidadeInicial: ReferenciaInternacao | null = solicitacaoAih?.especialidade
    ? {
        id: solicitacaoAih.especialidade.id,
        nome: solicitacaoAih.especialidade.nome,
      }
    : null;

  return (
    <>
      <Secao titulo="Laudo AIH" subtitulo="Vínculo com o Laudo AIH e procedimento" icone="lucide:file-text">
        <GridItem colSpan={{ base: 1, sm: 2 }}>
          {solicitacaoAih ? (
            <Flex
              align="start"
              gap={2.5}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
              bg={{ base: 'emerald.50', _dark: 'emerald.900/20' }}
              p={3}
            >
              <input type="hidden" name="laudo_aih_id" value={solicitacaoAih.id} />
              <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} mt={0.5} flexShrink={0}>
                <Icon icon="lucide:file-check-2" width={18} height={18} />
              </Box>
              <Box>
                <Text fontSize="xs" fontWeight="bold" color={{ base: 'emerald.800', _dark: 'emerald.200' }}>
                  Laudo AIH #{solicitacaoAih.id} vinculado automaticamente
                </Text>
                <Text fontSize="xs" color={{ base: 'emerald.700', _dark: 'emerald.300' }} mt={0.5}>
                  Os campos abaixo foram pré-preenchidos com os dados informados pelo médico solicitante.
                </Text>
              </Box>
            </Flex>
          ) : (
            <Flex
              align="start"
              gap={2.5}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
              bg={{ base: 'amber.50', _dark: 'amber.900/20' }}
              p={3}
            >
              <Box color={{ base: 'amber.600', _dark: 'amber.400' }} mt={0.5} flexShrink={0}>
                <Icon icon="lucide:alert-triangle" width={18} height={18} />
              </Box>
              <Box>
                <Text fontSize="xs" fontWeight="bold" color={{ base: 'amber.800', _dark: 'amber.200' }}>
                  Internação sem Laudo AIH prévio
                </Text>
                <Text fontSize="xs" color={{ base: 'amber.700', _dark: 'amber.300' }} mt={0.5}>
                  O paciente ficará com aviso de AIH pendente para preenchimento pelo médico em Assistência aos Internados.
                </Text>
              </Box>
            </Flex>
          )}
        </GridItem>
        <GridItem colSpan={{ base: 1, sm: 2 }}>
          <BuscaSelect
            rotulo="Procedimento (opcional)"
            nome="procedimento_id"
            tipo="procedimento"
            valorInicial={procInicial}
          />
        </GridItem>
      </Secao>

      <Secao titulo="Dados da Internação" subtitulo="Data, procedência, caráter e diagnóstico" icone="lucide:clipboard-list">
        <Campo rotulo="Data da internação *" icone="lucide:calendar">
          <Input
            pl={10}
            pr={3.5}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="sm"
            name="data"
            type="date"
            defaultValue={inicio.slice(0, 10)}
            required
          />
        </Campo>
        <Campo rotulo="Hora da internação *" icone="lucide:clock">
          <Input
            pl={10}
            pr={3.5}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="sm"
            name="hora"
            type="time"
            defaultValue={inicio.slice(11, 16)}
            required
          />
        </Campo>
        <SelectOpcoes rotulo="Procedência" nome="procedencia_id" tipo="procedencia" icone="lucide:map-pin" obrigatorio />
        <SelectOpcoes
          rotulo="Caráter da internação"
          nome="carater_id"
          tipo="carater"
          icone="lucide:siren"
          obrigatorio
          valorInicial={solicitacaoAih?.carater_id}
        />
        <BuscaSelect
          rotulo="Diagnóstico principal (CID) (opcional)"
          nome="cid_principal_id"
          tipo="cid"
          valorInicial={cidInicial}
        />
        <Campo rotulo="Setor de origem (opcional)" icone="lucide:building-2">
          <Input
            pl={10}
            pr={3.5}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="sm"
            name="setor_origem"
            maxLength={2000}
          />
        </Campo>
        <Campo rotulo="Estabelecimento solicitante (opcional)" icone="lucide:hospital">
          <Input
            pl={10}
            pr={3.5}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="sm"
            name="estabelecimento_solicitante"
            maxLength={2000}
          />
        </Campo>
        <GridItem colSpan={{ base: 1, sm: 2 }}>
          <Campo rotulo="Motivo da internação (opcional)">
            <Textarea
              px={3.5}
              py={2.5}
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              fontSize="sm"
              name="motivo_internacao"
              defaultValue={solicitacaoAih?.condicoes_justificam || ''}
              maxLength={2000}
              rows={2}
            />
          </Campo>
        </GridItem>
      </Secao>

      <Secao titulo="Profissional Responsável" subtitulo="Médico, clínica e especialidade" icone="lucide:stethoscope">
        <BuscaSelect
          rotulo="Médico da internação"
          nome="medico_id"
          tipo="medico"
          obrigatorio
          valorInicial={medicoInicial}
        />
        <SelectOpcoes
          rotulo="Clínica de atendimento"
          nome="clinica_id"
          tipo="clinica"
          icone="lucide:hospital"
          obrigatorio
          valorInicial={solicitacaoAih?.clinica_id}
        />
        <BuscaSelect
          rotulo="Especialidade"
          nome="especialidade_id"
          tipo="especialidade"
          obrigatorio
          valorInicial={especialidadeInicial}
        />
      </Secao>

      <Secao titulo="Acompanhante" subtitulo="Dados do acompanhante, se houver" icone="lucide:users">
        <GridItem colSpan={{ base: 1, sm: 2 }}>
          <chakra.label
            display="flex"
            alignItems="center"
            gap={2}
            fontSize="sm"
            fontWeight="medium"
            color="fg.secondary"
            cursor="pointer"
          >
            <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(incluirAcompanhante)} name="incluir_acompanhante" onCheckedChange={(details) => setIncluirAcompanhante(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
            Incluir acompanhante na internação
          </chakra.label>
        </GridItem>
        {incluirAcompanhante && (
          <>
            <Campo rotulo="Nome do acompanhante *" icone="lucide:user">
              <Input
                pl={10}
                pr={3.5}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                fontSize="sm"
                name="acompanhante_nome"
                required
                maxLength={150}
              />
            </Campo>
            <Campo rotulo="CPF do acompanhante *" icone="lucide:id-card">
              <Input
                pl={10}
                pr={3.5}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                fontSize="sm"
                name="acompanhante_cpf"
                inputMode="numeric"
                required
                maxLength={14}
              />
            </Campo>
            <SelectOpcoes rotulo="Vínculo com o paciente" nome="vinculo_id" tipo="vinculo" icone="lucide:heart-handshake" obrigatorio />
            <Campo rotulo="Telefone do acompanhante *" icone="lucide:phone">
              <Input
                pl={10}
                pr={3.5}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                fontSize="sm"
                name="acompanhante_telefone"
                type="tel"
                required
                maxLength={20}
              />
            </Campo>
          </>
        )}
      </Secao>
    </>
  );
}

export function lerDadosAdmissao(formulario: HTMLFormElement): DadosAdmissao {
  const dados = new FormData(formulario);
  const texto = (chave: string) => String(dados.get(chave) ?? '').trim();
  const id = (chave: string) => Number(texto(chave)) || undefined;
  return {
    laudo_aih_id: id('laudo_aih_id'),
    data_internacao: new Date(`${texto('data')}T${texto('hora')}`).toISOString(),
    procedimento_id: id('procedimento_id'),
    procedencia_id: id('procedencia_id'),
    carater_id: id('carater_id'),
    cid_principal_id: id('cid_principal_id'),
    setor_origem: texto('setor_origem') || undefined,
    estabelecimento_solicitante: texto('estabelecimento_solicitante') || undefined,
    motivo_internacao: texto('motivo_internacao') || undefined,
    medico_id: id('medico_id'),
    clinica_id: id('clinica_id'),
    especialidade_id: id('especialidade_id'),
    acompanhante: dados.has('incluir_acompanhante')
      ? {
          nome: texto('acompanhante_nome'),
          cpf: texto('acompanhante_cpf'),
          vinculo_id: Number(texto('vinculo_id')),
          telefone: texto('acompanhante_telefone'),
        }
      : undefined,
  };
}
