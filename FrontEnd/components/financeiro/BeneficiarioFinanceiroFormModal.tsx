'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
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

const fieldStyles = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.input',
  bg: 'bg.surface',
  color: 'fg.primary',
  px: 4,
  py: 2.5,
  fontSize: 'sm',
  outline: 'none',
  _focus: {
    borderColor: 'brand.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 15%, transparent)',
  },
} as const;

const labelStyles = {
  mb: 1.5,
  display: 'block',
  fontSize: '10px',
  fontWeight: 'black',
  textTransform: 'uppercase' as const,
  letterSpacing: 'wider',
  color: 'fg.muted',
} as const;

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
    <Box
      position="fixed"
      inset={0}
      zIndex={260}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Flex
        direction="column"
        maxH="94vh"
        w="full"
        maxW="2xl"
        overflow="hidden"
        rounded="2xl"
        bg="bg.surface"
        shadow="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={5}
        >
          <Flex align="center" gap={3}>
            <Flex
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              p={2.5}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Icon icon="lucide:contact-round" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                {item ? 'Editar beneficiário' : 'Novo beneficiário'}
              </Heading>
              <Text
                fontSize="xs"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                color="fg.muted"
              >
                Recebedor financeiro recorrente
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Fechar"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box overflowY="auto" p={6}>
          <chakra.form
            key={item?.id || 'novo'}
            id="beneficiario-form"
            onSubmit={submit}
          >
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
              <Box as="label" gridColumn={{ sm: 'span 2' }}>
                <Text as="span" {...labelStyles}>
                  Nome/Razão social *
                </Text>
                <Input
                  required
                  name="nome"
                  minLength={2}
                  maxLength={255}
                  defaultValue={item?.nome}
                  {...fieldStyles}
                />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  Tipo *
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [...Object.entries(tiposBeneficiarioFinanceiro).map(([value, labelText]) => ({ value: String(value), label: String(labelText) }))] });
                  return (
                    <Select.Root collection={_col1} name="tipo" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="42px" {...fieldStyles}>
                          <Select.ValueText placeholder='Selecione...' truncate />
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

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  CPF/CNPJ (opcional)
                </Text>
                <Input name="documento" defaultValue={item?.documento} {...fieldStyles} />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  Telefone (opcional)
                </Text>
                <Input name="telefone" defaultValue={item?.telefone} {...fieldStyles} />
              </Box>

              <Box as="label">
                <Text as="span" {...labelStyles}>
                  Email (opcional)
                </Text>
                <Input name="email" type="email" defaultValue={item?.email} {...fieldStyles} />
              </Box>

              <Box as="label" gridColumn={{ sm: 'span 2' }}>
                <Text as="span" {...labelStyles}>
                  Observações (opcional)
                </Text>
                <Textarea name="observacoes" rows={3} defaultValue={item?.observacoes} {...fieldStyles} />
              </Box>
            </SimpleGrid>
          </chakra.form>
        </Box>

        <Flex
          as="footer"
          justify="flex-end"
          align="center"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={5}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={5}
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="beneficiario-form"
            colorPalette="brand"
            disabled={saving}
            rounded="xl"
            px={7}
            py={2.5}
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="widest"
          >
            {saving ? 'Salvando...' : 'Salvar beneficiário'}
          </Button>
        </Flex>
      </Flex>
    </Box>
  );
}
