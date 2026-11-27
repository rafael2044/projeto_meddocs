'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { BeneficiarioFinanceiroFormModal } from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { getApiErrorMessage } from '@/utils/apiError';

const labels = {
  FUNCIONARIO: 'Funcionário',
  ORGAO_PUBLICO: 'Órgão público',
  PRESTADOR: 'Prestador eventual',
  CONCESSIONARIA: 'Concessionária',
  OUTRO: 'Outro',
};

export function GerenciarBeneficiariosModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [items, setItems] = useState<BeneficiarioFinanceiro[]>([]);
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<BeneficiarioFinanceiro | null>(null);
  const load = useCallback(async () => setItems(await beneficiarioFinanceiroService.list(true)), []);

  useEffect(() => {
    if (open) void Promise.resolve().then(load);
  }, [open, load]);

  if (!open) return null;

  async function toggle(item: BeneficiarioFinanceiro) {
    try {
      await beneficiarioFinanceiroService.update(item.id, { ativo: !item.ativo });
      toast.success(item.ativo ? 'Beneficiário desativado.' : 'Beneficiário ativado.');
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o beneficiário.'));
    }
  }

  return (
    <>
      <Box
        position="fixed"
        inset={0}
        zIndex={220}
        display="flex"
        alignItems="center"
        justifyContent="center"
        bg="blackAlpha.600"
        p={4}
        backdropFilter="blur(4px)"
      >
        <Flex
          direction="column"
          maxH="92vh"
          w="full"
          maxW="4xl"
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
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                p={2.5}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
              >
                <Icon icon="lucide:contact-round" width={24} height={24} />
              </Flex>
              <Box>
                <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                  Outros beneficiários
                </Heading>
                <Text
                  fontSize="xs"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  color="fg.muted"
                >
                  Funcionários, órgãos, prestadores e concessionárias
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

          <Box flex={1} overflowY="auto" p={6}>
            <Flex mb={4} justify="flex-end">
              <Button
                type="button"
                colorPalette="blue"
                onClick={() => setNovo(true)}
                rounded="xl"
                px={5}
                py={2.5}
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Novo beneficiário
              </Button>
            </Flex>

            <Box overflowX="auto" rounded="xl" borderWidth="1px" borderColor="border.subtle">
              <Table.Root size="sm" variant="line">
                <Table.Header bg="bg.subtle">
                  <Table.Row>
                    {['Nome', 'Tipo', 'Documento', 'Status', 'Ações'].map((label) => (
                      <Table.ColumnHeader
                        key={label}
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontWeight="black"
                        textTransform="uppercase"
                        letterSpacing="widest"
                        color="fg.muted"
                      >
                        {label}
                      </Table.ColumnHeader>
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {items.map((item) => (
                    <Table.Row key={item.id} opacity={item.ativo ? 1 : 0.6}>
                      <Table.Cell px={4} py={3} fontSize="sm" fontWeight="semibold" color="fg.primary">
                        {item.nome}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontSize="xs" color="fg.secondary">
                        {labels[item.tipo]}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontSize="xs" color="fg.muted">
                        {item.documento || '—'}
                      </Table.Cell>
                      <Table.Cell px={4} py={3}>
                        <Badge
                          colorPalette={item.ativo ? 'emerald' : 'slate'}
                          variant="subtle"
                          rounded="lg"
                          px={2}
                          py={1}
                          fontSize="9px"
                          fontWeight="black"
                          textTransform="uppercase"
                        >
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={4} py={3}>
                        <Flex gap={1}>
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            colorPalette="blue"
                            onClick={() => setEditando(item)}
                            title="Editar"
                            aria-label="Editar"
                            rounded="lg"
                          >
                            <Icon icon="lucide:pencil" width={16} height={16} />
                          </IconButton>
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            colorPalette={item.ativo ? 'amber' : 'emerald'}
                            onClick={() => void toggle(item)}
                            title={item.ativo ? 'Desativar' : 'Ativar'}
                            aria-label={item.ativo ? 'Desativar' : 'Ativar'}
                            rounded="lg"
                          >
                            <Icon
                              icon={item.ativo ? 'lucide:circle-pause' : 'lucide:circle-play'}
                              width={16}
                              height={16}
                            />
                          </IconButton>
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
              {!items.length && (
                <Text p={10} textAlign="center" fontSize="sm" color="fg.muted">
                  Nenhum beneficiário cadastrado.
                </Text>
              )}
            </Box>
          </Box>
        </Flex>
      </Box>

      <BeneficiarioFinanceiroFormModal
        open={novo}
        onClose={() => setNovo(false)}
        onSaved={() => void load()}
      />
      <BeneficiarioFinanceiroFormModal
        open={Boolean(editando)}
        item={editando}
        onClose={() => setEditando(null)}
        onSaved={() => void load()}
      />
    </>
  );
}
