'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';
import { acompanhanteService } from '@/services/acompanhanteService';
import type { TipoPessoaInternacao } from '@/types/internacao/internacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF, removerMascara } from '@/utils/masks';

interface AcompanhanteFormModalProps {
  internacaoId: number;
  pacienteNome: string;
  tipo: TipoPessoaInternacao;
  troca: boolean;
  fechar: () => void;
  aoSalvar: () => void;
}

export function AcompanhanteFormModal({
  internacaoId,
  pacienteNome,
  tipo,
  troca,
  fechar,
  aoSalvar,
}: AcompanhanteFormModalProps) {
  const titulo = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [cpf, setCpf] = useState('');
  const [motivoObrigatorio, setMotivoObrigatorio] = useState(troca);
  const [vinculos, setVinculos] = useState<{ id: number; nome: string }[]>();
  const [tentativa, setTentativa] = useState(0);
  const [erroVinculos, setErroVinculos] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void acompanhanteService
      .listarVinculos(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setVinculos(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setErroVinculos(getApiErrorMessage(error, 'Não foi possível carregar os vínculos.'));
      });
    return () => controller.abort();
  }, [tentativa]);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;
    const dados = new FormData(event.currentTarget);
    const nome = String(dados.get('nome')).trim();
    const telefone = removerMascara(String(dados.get('telefone')));
    const vinculo_id = Number(dados.get('vinculo_id'));
    const documento = removerMascara(cpf);
    const motivo = dados.get('motivo_troca')?.toString().trim();
    if (!nome || documento.length !== 11 || telefone.length < 10 || telefone.length > 15 || !vinculo_id) {
      setErro('Preencha o nome, um CPF de 11 dígitos, o vínculo e um telefone com 10 a 15 dígitos.');
      return;
    }
    if (motivoObrigatorio && !motivo) {
      setErro('Informe o motivo da troca.');
      return;
    }

    setSalvando(true);
    setErro('');
    try {
      await acompanhanteService.registrarEntrada(internacaoId, tipo, {
        nome,
        cpf: documento,
        vinculo_id,
        telefone,
        motivo_troca: motivo,
      });
      toast.success(`${motivoObrigatorio ? 'Troca' : 'Entrada'} de ${tipo} registrada.`);
      aoSalvar();
    } catch (error) {
      const detalhes = isAxiosError(error) ? error.response?.data?.detail : null;
      if (
        !motivoObrigatorio &&
        Array.isArray(detalhes) &&
        detalhes.some((item) => item?.loc?.[1] === 'motivo_troca')
      ) {
        setMotivoObrigatorio(true);
        setErro('Já existe um registro ativo. Informe o motivo para confirmar a troca.');
      } else {
        setErro(getApiErrorMessage(error, 'Não foi possível registrar a entrada.'));
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <chakra.dialog
      ref={dialog}
      aria-labelledby={titulo}
      onCancel={(event) => {
        event.preventDefault();
        if (!salvando) fechar();
      }}
      m="auto"
      w="calc(100% - 1rem)"
      maxW="xl"
      overflow="hidden"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      color="fg.primary"
      p={0}
      shadow="2xl"
      _backdrop={{ bg: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)' }}
    >
      <chakra.form onSubmit={salvar} display="flex" maxH="90dvh" flexDirection="column">
        <chakra.header
          display="flex"
          flexShrink={0}
          alignItems="center"
          justifyContent="space-between"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Flex align="center" gap={3}>
            <Flex
              h={11}
              w={11}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:user-plus" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" id={titulo} fontSize="md" fontWeight="bold">
                {motivoObrigatorio ? `Trocar ${tipo}` : `Adicionar ${tipo}`}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {pacienteNome}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            disabled={salvando}
            onClick={fechar}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </chakra.header>

        <Box minH={0} overflowY="auto" p={6}>
          <Stack gap={4}>
            {(motivoObrigatorio || tipo === 'visitante') && (
              <Flex
                align="flex-start"
                gap={2}
                rounded="xl"
                bg={{ base: 'amber.50', _dark: 'amber.900/25' }}
                px={4}
                py={3}
                fontSize="sm"
                color={{ base: 'amber.900', _dark: 'amber.200' }}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon
                    icon={motivoObrigatorio ? 'lucide:triangle-alert' : 'lucide:clock'}
                    width={16}
                    height={16}
                  />
                </Box>
                <Text>
                  {motivoObrigatorio
                    ? `A troca registra automaticamente a saída do ${tipo} atual.`
                    : 'A visita expira 1 hora após a entrada.'}
                </Text>
              </Flex>
            )}

            {erro && (
              <Text role="alert" fontSize="sm" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                {erro}
              </Text>
            )}

            <chakra.fieldset
              disabled={salvando}
              display="grid"
              gap={4}
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={5}
              gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
            >
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Nome
                  <Input
                    name="nome"
                    required
                    maxLength={150}
                    autoFocus
                    mt={1.5}
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    fontSize="sm"
                    fontWeight="normal"
                  />
                </chakra.label>
              </GridItem>

              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                CPF
                <Input
                  name="cpf"
                  required
                  inputMode="numeric"
                  value={cpf}
                  onChange={(event) => setCpf(maskCPF(event.target.value))}
                  mt={1.5}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  fontSize="sm"
                  fontWeight="normal"
                />
              </chakra.label>

              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                Telefone
                <Input
                  name="telefone"
                  type="tel"
                  required
                  maxLength={24}
                  mt={1.5}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  fontSize="sm"
                  fontWeight="normal"
                />
              </chakra.label>

              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Vínculo
                  <Box mt={1.5}>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: String(vinculos ? 'Selecione' : 'Carregando vínculos…') }, ...(vinculos ?? []).map((vinculo) => ({ value: String(vinculo.id), label: String(vinculo.nome) }))] });
                      return (
                        <Select.Root collection={_col1} disabled={!vinculos?.length} name="vinculo_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="normal">
                              <Select.ValueText placeholder={String(vinculos ? 'Selecione' : 'Carregando vínculos…')} truncate />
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
                </chakra.label>
              </GridItem>

              {vinculos?.length === 0 && (
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <Text fontSize="xs" color="fg.muted">
                    Nenhum vínculo ativo cadastrado.
                  </Text>
                </GridItem>
              )}

              {erroVinculos && (
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <Box fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                    <Text role="alert">{erroVinculos}</Text>
                    <Button
                      type="button"
                      variant="plain"
                      size="xs"
                      fontWeight="semibold"
                      textDecoration="underline"
                      color="inherit"
                      onClick={() => {
                        setErroVinculos('');
                        setTentativa((valor) => valor + 1);
                      }}
                    >
                      Tentar novamente
                    </Button>
                  </Box>
                </GridItem>
              )}

              {motivoObrigatorio && (
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Motivo da troca
                    <Textarea
                      name="motivo_troca"
                      required
                      maxLength={1000}
                      rows={3}
                      mt={1.5}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      fontSize="sm"
                      fontWeight="normal"
                      resize="vertical"
                    />
                  </chakra.label>
                </GridItem>
              )}
            </chakra.fieldset>
          </Stack>
        </Box>

        <chakra.footer
          display="flex"
          flexShrink={0}
          justifyContent="flex-end"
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
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={salvando}
            onClick={fechar}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            colorPalette="blue"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={salvando || !vinculos?.length}
          >
            {salvando ? 'Registrando…' : motivoObrigatorio ? 'Registrar troca' : 'Registrar entrada'}
          </Button>
        </chakra.footer>
      </chakra.form>
    </chakra.dialog>
  );
}
