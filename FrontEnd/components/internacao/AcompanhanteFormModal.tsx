'use client';

import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';
import { acompanhanteService } from '@/services/acompanhanteService';
import type { TipoPessoaInternacao } from '@/types/internacao/internacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF, maskTelefone, removerMascara } from '@/utils/masks';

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
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [telefone, setTelefone] = useState('');
  const [vinculoId, setVinculoId] = useState('');
  const [motivoTroca, setMotivoTroca] = useState('');
  const [motivoObrigatorio, setMotivoObrigatorio] = useState(troca);
  const [vinculos, setVinculos] = useState<{ id: number; nome: string }[]>();
  const [tentativa, setTentativa] = useState(0);
  const [erroVinculos, setErroVinculos] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !salvando) fechar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fechar, salvando]);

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

  const vinculosCollection = useMemo(
    () =>
      createListCollection({
        items: (vinculos ?? []).map((v) => ({ value: String(v.id), label: String(v.nome) })),
      }),
    [vinculos],
  );

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;

    const nomeLimpo = nome.trim();
    const telefoneDigitos = removerMascara(telefone);
    const documento = removerMascara(cpf);
    const vinculoNum = Number(vinculoId);
    const motivo = motivoTroca.trim();

    if (!nomeLimpo || documento.length !== 11 || telefoneDigitos.length < 10 || telefoneDigitos.length > 15 || !vinculoNum) {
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
        nome: nomeLimpo,
        cpf: documento,
        vinculo_id: vinculoNum,
        telefone: telefoneDigitos,
        motivo_troca: motivo || undefined,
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

  const inputStyles = {
    h: '42px',
    w: 'full',
    pl: 10,
    pr: 3.5,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.subtle',
    color: 'fg.primary',
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'medium',
    color: 'fg.secondary',
    mb: 1.5,
  } as const;

  const cpfDigitos = removerMascara(cpf).length;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titulo}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
      >
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          px={6}
          pt={5}
          pb={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="flex-start"
          flexShrink={0}
        >
          <HStack gap={3} align="center">
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon
                icon={motivoObrigatorio ? 'lucide:arrow-left-right' : 'lucide:user-plus'}
                width={18}
                height={18}
              />
            </Flex>
            <Box>
              <Heading as="h2" id={titulo} fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                {motivoObrigatorio ? `Trocar ${tipo}` : `Adicionar ${tipo}`}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Paciente: {pacienteNome}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar formulário"
            disabled={salvando}
            onClick={fechar}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* CORPO DO FORMULÁRIO */}
        <Box px={6} py={5} overflowY="auto" flex={1} className="custom-scrollbar">
          <Stack gap={4}>
            {(motivoObrigatorio || tipo === 'visitante') && (
              <HStack
                align="flex-start"
                gap={2.5}
                rounded="xl"
                bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                px={3.5}
                py={3}
                fontSize="xs"
                fontWeight="medium"
                color={{ base: 'amber.800', _dark: 'amber.200' }}
              >
                <Box mt={0.5} color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0} display="inline-flex">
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
              </HStack>
            )}

            {erro && (
              <HStack
                role="alert"
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="acompanhante-form" onSubmit={salvar} noValidate>
              <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="acomp-nome" {...labelStyles}>
                      Nome completo <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user" width={15} height={15} />
                      </Box>
                      <Input
                        id="acomp-nome"
                        name="nome"
                        maxLength={150}
                        autoFocus
                        placeholder="Ex.: João Carlos da Silva"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <Flex justify="space-between" align="center" mb={1.5}>
                      <chakra.label htmlFor="acomp-cpf" fontSize="xs" fontWeight="medium" color="fg.secondary">
                        CPF <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      {cpfDigitos > 0 && (
                        <Text
                          fontSize="2xs"
                          fontWeight="semibold"
                          color={cpfDigitos === 11 ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}
                        >
                          {cpfDigitos}/11
                        </Text>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:credit-card" width={15} height={15} />
                      </Box>
                      <Input
                        id="acomp-cpf"
                        name="cpf"
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        fontFamily="mono"
                        value={cpf}
                        onChange={(e) => setCpf(maskCPF(e.target.value))}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <chakra.label htmlFor="acomp-telefone" {...labelStyles}>
                      Telefone <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:phone" width={15} height={15} />
                      </Box>
                      <Input
                        id="acomp-telefone"
                        name="telefone"
                        type="tel"
                        maxLength={24}
                        placeholder="(00) 00000-0000"
                        value={telefone}
                        onChange={(e) => setTelefone(maskTelefone(e.target.value))}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="acomp-vinculo" {...labelStyles}>
                      Vínculo com o paciente <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={vinculosCollection}
                      disabled={!vinculos?.length}
                      value={vinculoId ? [vinculoId] : []}
                      onValueChange={(details) => setVinculoId(details.value[0] ?? '')}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect name="vinculo_id" id="acomp-vinculo" />
                      <Select.Control>
                        <Select.Trigger
                          aria-required="true"
                          h="42px"
                          px={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.subtle"
                          fontSize="sm"
                          color="fg.primary"
                          cursor="pointer"
                        >
                          <Select.ValueText
                            placeholder={vinculos ? 'Selecione o grau de parentesco ou vínculo...' : 'Carregando vínculos…'}
                            truncate
                          />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content
                            bg="bg.surface"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            rounded="xl"
                            shadow="lg"
                            p={1.5}
                            maxH="260px"
                            overflowY="auto"
                            className="custom-scrollbar"
                          >
                            {vinculosCollection.items.map((item) => (
                              <Select.Item
                                key={item.value}
                                item={item}
                                rounded="lg"
                                px={2.5}
                                py={2}
                                fontSize="sm"
                                cursor="pointer"
                                _highlighted={{
                                  bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                  color: { base: 'brand.700', _dark: 'brand.200' },
                                }}
                              >
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>

                    {vinculos?.length === 0 && (
                      <Text fontSize="xs" color="fg.muted" mt={1.5}>
                        Nenhum vínculo ativo cadastrado.
                      </Text>
                    )}

                    {erroVinculos && (
                      <HStack fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }} mt={1.5} gap={2}>
                        <Text role="alert">{erroVinculos}</Text>
                        <Button
                          type="button"
                          variant="plain"
                          size="xs"
                          fontWeight="semibold"
                          textDecoration="underline"
                          color="inherit"
                          cursor="pointer"
                          onClick={() => {
                            setErroVinculos('');
                            setTentativa((valor) => valor + 1);
                          }}
                        >
                          Tentar novamente
                        </Button>
                      </HStack>
                    )}
                  </GridItem>

                  {motivoObrigatorio && (
                    <GridItem colSpan={{ base: 1, sm: 12 }}>
                      <chakra.label htmlFor="acomp-motivo" {...labelStyles}>
                        Motivo da troca <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Textarea
                        id="acomp-motivo"
                        name="motivo_troca"
                        maxLength={1000}
                        rows={3}
                        placeholder="Descreva o motivo da substituição..."
                        value={motivoTroca}
                        onChange={(e) => setMotivoTroca(e.target.value)}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        color="fg.primary"
                        fontSize="sm"
                        p={3.5}
                        resize="vertical"
                      />
                    </GridItem>
                  )}
                </Grid>
              </chakra.fieldset>
            </chakra.form>
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            h="38px"
            px={3.5}
            rounded="xl"
            color="fg.muted"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            disabled={salvando}
            onClick={fechar}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="acompanhante-form"
            disabled={salvando || !vinculos?.length}
            size="sm"
            h="38px"
            px={5}
            rounded="xl"
            colorPalette="brand"
            bg="brand.600"
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            shadow="xs"
            cursor="pointer"
            _hover={{ bg: 'brand.700' }}
          >
            {salvando ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={15} height={15} />
            )}
            {salvando ? 'Registrando…' : motivoObrigatorio ? 'Registrar troca' : 'Registrar entrada'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
