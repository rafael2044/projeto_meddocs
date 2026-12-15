'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import { BeneficiarioFinanceiro, TipoBeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { getApiErrorMessage } from '@/utils/apiError';
import { removerMascara } from '@/utils/masks';

interface Props {
  open: boolean;
  item?: BeneficiarioFinanceiro | null;
  onClose: () => void;
  onSaved: (item: BeneficiarioFinanceiro) => void;
}

export const tiposBeneficiarioFinanceiro: Record<TipoBeneficiarioFinanceiro, string> = {
  FUNCIONARIO: 'Funcionário',
  ORGAO_PUBLICO: 'Órgão público',
  PRESTADOR: 'Prestador eventual',
  CONCESSIONARIA: 'Concessionária',
  OUTRO: 'Outro',
};

const swissBorder = 'border.subtle';
const swissBorderStrong = 'border.strong';
const swissSurface = 'bg.surface';
const swissSubtle = 'bg.subtle';
const swissFgPrimary = 'fg.primary';
const swissFgSecondary = 'fg.secondary';
const swissFgMuted = 'fg.muted';
const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
const swissInk = { base: 'brand.600', _dark: 'brand.500' };
const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

const inputStyles = {
  w: 'full',
  h: '38px',
  rounded: 'sm',
  borderWidth: '1px',
  borderColor: swissBorder,
  bg: swissSurface,
  color: swissFgPrimary,
  px: 3,
  fontSize: 'sm',
  outline: 'none',
  _focus: {
    borderColor: swissBorderStrong,
    boxShadow: 'none',
  },
} as const;

const labelStyles = {
  mb: 1.5,
  display: 'block',
  fontSize: '10px',
  fontFamily: 'mono',
  fontWeight: '700',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.1em',
  color: swissFgMuted,
} as const;

const tiposCollection = createListCollection({
  items: Object.entries(tiposBeneficiarioFinanceiro).map(([value, labelText]) => ({
    value: String(value),
    label: String(labelText),
  })),
});

export function BeneficiarioFinanceiroFormModal({ open, item, onClose, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const optional = (key: string) => String(form.get(key) || '').trim() || undefined;
    const payload = {
      nome: String(form.get('nome')).trim(),
      documento: removerMascara(String(form.get('documento') || '')) || undefined,
      tipo: String(form.get('tipo')) as TipoBeneficiarioFinanceiro,
      telefone: optional('telefone'),
      email: optional('email'),
      observacoes: optional('observacoes'),
    };
    try {
      const saved = item
        ? await beneficiarioFinanceiroService.update(item.id, payload)
        : await beneficiarioFinanceiroService.create(payload);
      toast.success(item ? 'Beneficiário atualizado!' : 'Beneficiário cadastrado!');
      onSaved(saved);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o beneficiário.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={260}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="90vh"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          as="header"
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              FINANCEIRO • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {item ? 'Editar Beneficiário' : 'Novo Beneficiário'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Recebedor financeiro recorrente para pagamentos e boletos
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={onClose}
            aria-label="Fechar"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form
            key={item?.id || 'novo'}
            id="beneficiario-form"
            onSubmit={submit}
          >
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
              <Box as="label" gridColumn={{ sm: 'span 2' }}>
                <Text as="span" {...labelStyles}>
                  Nome / Razão social <Box as="span" color={swissAccent}>*</Box>
                </Text>
                <Input
                  required
                  name="nome"
                  minLength={2}
                  maxLength={255}
                  defaultValue={item?.nome}
                  placeholder="Nome completo ou razão social"
                  {...inputStyles}
                />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  Tipo <Box as="span" color={swissAccent}>*</Box>
                </Text>
                <Select.Root
                  collection={tiposCollection}
                  name="tipo"
                  defaultValue={item?.tipo ? [String(item.tipo)] : undefined}
                  positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      aria-required="true"
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                    >
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        rounded="md"
                        shadow="lg"
                        p={1}
                        maxH="240px"
                        overflowY="auto"
                      >
                        {tiposCollection.items.map((opt) => (
                          <Select.Item
                            key={opt.value}
                            item={opt}
                            rounded="sm"
                            px={2.5}
                            py={2}
                            fontSize="sm"
                            cursor="pointer"
                            _highlighted={{
                              bg: { base: 'brand.50', _dark: 'brand.900/45' },
                              color: { base: 'brand.700', _dark: 'brand.200' },
                            }}
                          >
                            <Select.ItemText>{opt.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  CPF / CNPJ (opcional)
                </Text>
                <Input
                  name="documento"
                  defaultValue={item?.documento}
                  placeholder="000.000.000-00"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  {...inputStyles}
                />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  Telefone (opcional)
                </Text>
                <Input
                  name="telefone"
                  defaultValue={item?.telefone}
                  placeholder="(00) 00000-0000"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  {...inputStyles}
                />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  E-mail (opcional)
                </Text>
                <Input
                  name="email"
                  type="email"
                  defaultValue={item?.email}
                  placeholder="contato@empresa.com.br"
                  {...inputStyles}
                />
              </Box>

              <Box as="label" gridColumn={{ sm: 'span 2' }}>
                <Text as="span" {...labelStyles}>
                  Observações (opcional)
                </Text>
                <Textarea
                  name="observacoes"
                  rows={3}
                  defaultValue={item?.observacoes}
                  placeholder="Informações adicionais sobre o recebedor..."
                  w="full"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  px={3}
                  py={2}
                  fontSize="sm"
                  outline="none"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>
            </SimpleGrid>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          as="footer"
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="beneficiario-form"
              disabled={saving}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {saving ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {saving ? 'Salvando...' : 'Salvar beneficiário'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
