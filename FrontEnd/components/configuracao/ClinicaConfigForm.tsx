'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Can } from '@/components/Can';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { configuracaoService } from '@/services/configuracaoService';
import { ConfiguracaoClinica } from '@/types/core/configuracao';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCNPJ, removerMascara } from '@/utils/masks';

const TIPOS_ESTABELECIMENTO = [
  'Hospital',
  'Clínica',
  'UPA',
  'Pronto Socorro',
  'Laboratório',
  'Centro Especializado',
  'Outros',
];
const TIPOS_GESTAO = ['Municipal', 'Estadual', 'Federal', 'Privado'];

const EMPTY: ConfiguracaoClinica = {
  tipo_estabelecimento: '',
  tipo_gestao: '',
  razao_social: '',
  nome_fantasia: '',
  cnpj: '',
  inscricao_estadual: '',
  inscricao_municipal: '',
  cnes: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
  telefone: '',
  email: '',
};

const inputStyles = {
  w: 'full',
  pl: '10',
  pr: '3.5',
  py: '2.5',
  h: 'auto',
  fontSize: 'sm',
  borderRadius: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
  transition: 'all 0.2s',
} as const;

export function ClinicaConfigForm() {
  const [dados, setDados] = useState<ConfiguracaoClinica>(EMPTY);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ativo = true;
    configuracaoService
      .obterClinica()
      .then((registro) => {
        if (!ativo) return;
        setDados(registro);
        setPronto(true);
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Não foi possível carregar os dados da unidade.'));
      });
    return () => {
      ativo = false;
    };
  }, []);

  const update = (field: keyof ConfiguracaoClinica, value: string) =>
    setDados((current) => ({ ...current, [field]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pronto || saving) return;
    setSaving(true);
    try {
      const saved = await configuracaoService.atualizarClinica({
        ...dados,
        cnpj: removerMascara(dados.cnpj),
        cep: removerMascara(dados.cep),
        uf: dados.uf.trim().toUpperCase(),
      });
      setDados(saved);
      toast.success('Dados da unidade atualizados!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar os dados da clínica.'));
    } finally {
      setSaving(false);
    }
  }

  const field = (
    name: keyof ConfiguracaoClinica,
    title: string,
    icon: string,
    options?: { required?: boolean; type?: string; maxLength?: number; placeholder?: string }
  ) => (
    <chakra.label display="block">
      <Text
        as="span"
        display="block"
        fontSize="xs"
        fontWeight="semibold"
        color="fg.secondary"
        mb="1.5"
      >
        {title}{' '}
        {options?.required ? (
          <Text as="span" color="red.500">
            *
          </Text>
        ) : (
          <Text as="span" fontSize="11px" fontWeight="normal" color="fg.muted">
            (opcional)
          </Text>
        )}
      </Text>
      <Box position="relative">
        <Box
          position="absolute"
          left="3.5"
          top="50%"
          transform="translateY(-50%)"
          pointerEvents="none"
          color="fg.muted"
          zIndex={1}
          display="inline-flex"
          alignItems="center"
        >
          <Icon icon={icon} width={16} height={16} />
        </Box>
        <Input
          required={options?.required}
          type={options?.type}
          maxLength={options?.maxLength}
          placeholder={options?.placeholder}
          inputMode={name === 'cnpj' ? 'numeric' : undefined}
          value={name === 'cnpj' ? maskCNPJ(dados.cnpj) : dados[name]}
          onChange={(event) =>
            update(name, name === 'cnpj' ? removerMascara(event.target.value).slice(0, 14) : event.target.value)
          }
          fontFamily={name === 'cnpj' || name === 'cep' ? 'mono' : undefined}
          {...inputStyles}
        />
      </Box>
    </chakra.label>
  );

  const seletor = (
    name: 'tipo_estabelecimento' | 'tipo_gestao',
    title: string,
    icon: string,
    opcoes: string[]
  ) => (
    <chakra.label display="block">
      <Text
        as="span"
        display="block"
        fontSize="xs"
        fontWeight="semibold"
        color="fg.secondary"
        mb="1.5"
      >
        {title}
      </Text>
      <Box position="relative">
        <Box
          position="absolute"
          left="3.5"
          top="50%"
          transform="translateY(-50%)"
          pointerEvents="none"
          color="fg.muted"
          zIndex={1}
          display="inline-flex"
          alignItems="center"
        >
          <Icon icon={icon} width={16} height={16} />
        </Box>
        {(() => {
          const _col1 = createListCollection({ items: [{ value: '', label: "Selecione…" }, ...opcoes.map((opcao) => ({ value: String(opcao), label: String(opcao) }))] });
          return (
            <Select.Root collection={_col1} value={[String(dados[name] ?? '')]} onValueChange={(details) => update(name, (details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger pl="10" pr="8" py="2.5" h="auto" fontSize="sm" borderRadius="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" _focus={{
              borderColor: 'blue.500',
              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
              outline: 'none',
            }} transition="all 0.2s">
                  <Select.ValueText placeholder="Selecione…" truncate />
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
  );

  return (
    <Box
      as="section"
      overflow="hidden"
      borderRadius="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      boxShadow="xs"
    >
      {/* CABEÇALHO DO CARD */}
      <Flex
        as="header"
        px="6"
        py="4"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        justify="space-between"
        align="center"
      >
        <Flex align="center" gap="3.5">
          <Flex
            w="11"
            h="11"
            borderRadius="xl"
            bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
            align="center"
            justify="center"
            color={{ base: 'blue.600', _dark: 'blue.400' }}
            flexShrink={0}
          >
            <Icon icon="lucide:building-2" width={20} height={20} />
          </Flex>
          <Box>
            <Heading
              as="h2"
              fontSize="lg"
              fontWeight="bold"
              color="fg.primary"
              lineHeight="tight"
            >
              Dados da unidade
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt="0.5">
              Identificação fiscal, endereço e contato.
            </Text>
          </Box>
        </Flex>
      </Flex>

      {/* CORPO */}
      <Box p="6">
        {erro ? (
          <Flex
            p="3.5"
            bg={{ base: 'red.50', _dark: 'red.950/40' }}
            color={{ base: 'red.700', _dark: 'red.300' }}
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'red.800/60' }}
            borderRadius="xl"
            fontSize="xs"
            fontWeight="semibold"
            align="center"
            gap="2.5"
          >
            <Box color={{ base: 'red.600', _dark: 'red.400' }} flexShrink={0} display="inline-flex">
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
            <Text role="alert">{erro}</Text>
          </Flex>
        ) : !pronto ? (
          <Flex
            align="center"
            gap="3"
            p="5"
            borderRadius="2xl"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Spinner size="sm" color={{ base: 'blue.600', _dark: 'blue.400' }} />
            <Text role="status" fontSize="sm" color="fg.muted">
              Carregando dados da unidade…
            </Text>
          </Flex>
        ) : (
          <form id="clinica-config-form" onSubmit={submit}>
            <Stack gap="6">
              {/* SEÇÃO 1: IDENTIFICAÇÃO */}
              <Stack
                p="5"
                borderRadius="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex align="center" gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w="7"
                    h="7"
                    borderRadius="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:id-card" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      1. Identificação Institucional e Fiscal
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Dados de registro da unidade hospitalar, CNES e gestão
                    </Text>
                  </Box>
                </Flex>

                <SimpleGrid gap="4" columns={{ base: 1, sm: 2 }}>
                  {field('razao_social', 'Razão social', 'lucide:building-2', { required: true, maxLength: 255 })}
                  {field('nome_fantasia', 'Nome fantasia', 'lucide:store', { maxLength: 255 })}
                  {field('cnpj', 'CNPJ', 'lucide:file-badge', { required: true, maxLength: 18 })}
                  {field('cnes', 'CNES', 'lucide:hash', { maxLength: 20 })}
                  {seletor('tipo_estabelecimento', 'Tipo de estabelecimento', 'lucide:hospital', TIPOS_ESTABELECIMENTO)}
                  {seletor('tipo_gestao', 'Tipo de gestão', 'lucide:landmark', TIPOS_GESTAO)}
                  {field('inscricao_estadual', 'Inscrição estadual', 'lucide:file-text', { maxLength: 30 })}
                  {field('inscricao_municipal', 'Inscrição municipal', 'lucide:file-text', { maxLength: 30 })}
                </SimpleGrid>
              </Stack>

              {/* SEÇÃO 2: ENDEREÇO */}
              <Stack
                p="5"
                borderRadius="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex align="center" gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w="7"
                    h="7"
                    borderRadius="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:map-pin" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      2. Endereço e Localização
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Localização física da unidade para documentos e notas fiscais
                    </Text>
                  </Box>
                </Flex>

                <SimpleGrid gap="4" columns={{ base: 1, sm: 2, lg: 4 }}>
                  <Box>{field('cep', 'CEP', 'lucide:map-pinned', { maxLength: 9 })}</Box>
                  <GridItem colSpan={{ base: 1, lg: 2 }}>
                    {field('logradouro', 'Logradouro', 'lucide:home', { maxLength: 255 })}
                  </GridItem>
                  {field('numero', 'Número', 'lucide:hash', { maxLength: 20 })}
                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    {field('complemento', 'Complemento', 'lucide:building', { maxLength: 100 })}
                  </GridItem>
                  {field('bairro', 'Bairro', 'lucide:map', { maxLength: 100 })}
                  {field('cidade', 'Cidade', 'lucide:navigation', { maxLength: 100 })}
                  <Box>{field('uf', 'UF', 'lucide:flag', { maxLength: 2 })}</Box>
                </SimpleGrid>
              </Stack>

              {/* SEÇÃO 3: CONTATO */}
              <Stack
                p="5"
                borderRadius="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex align="center" gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w="7"
                    h="7"
                    borderRadius="lg"
                    bg={{ base: 'green.100', _dark: 'green.950' }}
                    color={{ base: 'green.600', _dark: 'green.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:contact" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      3. Contato Institucional
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Canais oficiais de atendimento e comunicação da unidade
                    </Text>
                  </Box>
                </Flex>

                <SimpleGrid gap="4" columns={{ base: 1, sm: 2 }}>
                  {field('telefone', 'Telefone', 'lucide:phone', { maxLength: 20 })}
                  {field('email', 'Email', 'lucide:mail', { type: 'email', maxLength: 255 })}
                </SimpleGrid>
              </Stack>

              {/* BANNER INFORMATIVO */}
              <Flex
                align="flex-start"
                gap="3"
                borderRadius="xl"
                borderWidth="1px"
                borderColor={{ base: 'blue.200', _dark: 'blue.900/50' }}
                bg={{ base: 'blue.50', _dark: 'blue.950/30' }}
                p="4"
                fontSize="xs"
                fontWeight="medium"
                color={{ base: 'blue.800', _dark: 'blue.200' }}
              >
                <Box
                  mt="0.5"
                  flexShrink={0}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  display="inline-flex"
                >
                  <Icon icon="lucide:info" width={16} height={16} />
                </Box>
                <Text>
                  A razão social e o CNPJ serão preenchidos automaticamente como destinatário das novas notas fiscais.
                </Text>
              </Flex>

              <Can permission="configuracao:atualizar">
                <Flex justify="flex-end" pt="2">
                  <Button
                    type="submit"
                    disabled={saving}
                    px="6"
                    py="2.5"
                    h="auto"
                    colorPalette="blue"
                    bg="blue.600"
                    _hover={{ bg: 'blue.700' }}
                    _active={{ transform: 'scale(0.98)' }}
                    color="white"
                    borderRadius="xl"
                    fontWeight="semibold"
                    fontSize="xs"
                    boxShadow="0 10px 15px -3px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)"
                    transition="all 0.2s"
                    gap="2"
                    cursor={saving ? 'not-allowed' : 'pointer'}
                    opacity={saving ? 0.6 : 1}
                  >
                    {saving ? (
                      <Spinner size="xs" color="white" />
                    ) : (
                      <Icon icon="lucide:check" width={16} height={16} />
                    )}
                    {saving ? 'Salvando…' : 'Salvar dados'}
                  </Button>
                </Flex>
              </Can>
            </Stack>
          </form>
        )}
      </Box>
    </Box>
  );
}
