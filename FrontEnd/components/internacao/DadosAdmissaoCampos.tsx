'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  Box,
  Flex,
  GridItem,
  Heading,
  Input,
  NativeSelect,
  Text,
  Textarea,
  VisuallyHidden,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import {
  admissaoService,
  type ReferenciaInternacao,
  type TipoBuscaInternacao,
  type TipoCadastroInternacao,
} from '@/services/admissaoService';
import type { DadosAdmissao } from '@/types/internacao/internacao';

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
}: {
  rotulo: string;
  nome: string;
  tipo: TipoCadastroInternacao;
  obrigatorio?: boolean;
  icone: string;
}) {
  const [opcoes, setOpcoes] = useState<ReferenciaInternacao[]>([]);
  const [status, setStatus] = useState('Carregando opções…');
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
      <NativeSelect.Root>
        <NativeSelect.Field
          name={nome}
          aria-required={obrigatorio ? 'true' : undefined}
          pl={10}
          pr={8}
          rounded="xl"
          borderColor="border.subtle"
          bg="bg.surface"
          fontSize="sm"
        >
          <option value="">{status}</option>
          {opcoes.map((opcao) => (
            <option key={opcao.id} value={opcao.id}>
              {opcao.nome}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Campo>
  );
}

function BuscaSelect({
  rotulo,
  nome,
  tipo,
  obrigatorio,
}: {
  rotulo: string;
  nome: string;
  tipo: TipoBuscaInternacao;
  obrigatorio?: boolean;
}) {
  const listaId = useId();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<ReferenciaInternacao[]>([]);
  const [selecionado, setSelecionado] = useState<ReferenciaInternacao>();
  const [destaque, setDestaque] = useState(-1);
  const [status, setStatus] = useState('Carregando opções…');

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
          value={selecionado?.nome ?? busca}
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
                {item.nome}
              </chakra.li>
            ))}
          </chakra.ul>
        </Box>
      )}
    </Box>
  );
}

export function DadosAdmissaoCampos() {
  const [incluirAcompanhante, setIncluirAcompanhante] = useState(false);
  const [inicio] = useState(() => {
    const agora = new Date();
    return new Date(agora.getTime() - agora.getTimezoneOffset() * 60_000).toISOString();
  });

  return (
    <>
      <Secao titulo="Laudo AIH" subtitulo="Informe se há laudo e o procedimento" icone="lucide:file-text">
        <chakra.fieldset
          display="flex"
          flexWrap="wrap"
          alignItems="center"
          gap={4}
          fontSize="sm"
          color="fg.secondary"
          border="none"
          p={0}
          m={0}
        >
          <chakra.legend mb={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Possui laudo AIH? <Text as="span" color="rose.500">*</Text>
          </chakra.legend>
          <chakra.label display="flex" alignItems="center" gap={2} fontWeight="medium" cursor="pointer">
            <chakra.input h={4} w={4} accentColor="blue.600" type="radio" name="laudo_aih" value="sim" required />
            Sim
          </chakra.label>
          <chakra.label display="flex" alignItems="center" gap={2} fontWeight="medium" cursor="pointer">
            <chakra.input h={4} w={4} accentColor="blue.600" type="radio" name="laudo_aih" value="nao" required />
            Não
          </chakra.label>
        </chakra.fieldset>
        <BuscaSelect rotulo="Procedimento (opcional)" nome="procedimento_id" tipo="procedimento" />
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
        <SelectOpcoes rotulo="Caráter da internação" nome="carater_id" tipo="carater" icone="lucide:siren" obrigatorio />
        <BuscaSelect rotulo="Diagnóstico principal (CID) (opcional)" nome="cid_principal_id" tipo="cid" />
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
              maxLength={2000}
              rows={2}
            />
          </Campo>
        </GridItem>
      </Secao>

      <Secao titulo="Profissional Responsável" subtitulo="Médico, clínica e especialidade" icone="lucide:stethoscope">
        <BuscaSelect rotulo="Médico da internação" nome="medico_id" tipo="medico" obrigatorio />
        <SelectOpcoes rotulo="Clínica de atendimento" nome="clinica_id" tipo="clinica" icone="lucide:hospital" obrigatorio />
        <BuscaSelect rotulo="Especialidade" nome="especialidade_id" tipo="especialidade" obrigatorio />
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
            <chakra.input
              h={4}
              w={4}
              accentColor="blue.600"
              type="checkbox"
              name="incluir_acompanhante"
              checked={incluirAcompanhante}
              onChange={(e) => setIncluirAcompanhante(e.target.checked)}
            />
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
    laudo_aih: texto('laudo_aih') === 'sim',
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
