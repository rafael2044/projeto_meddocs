'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Input,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { CadastroFinanceiro } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

interface Props {
  open: boolean;
  title: string;
  icon: string;
  onClose: () => void;
  load: () => Promise<CadastroFinanceiro[]>;
  create: (nome: string) => Promise<CadastroFinanceiro>;
  update: (id: number, data: { nome?: string; ativo?: boolean }) => Promise<CadastroFinanceiro>;
}

export function GerenciarCadastroFinanceiroModal({
  open,
  title,
  icon,
  onClose,
  load,
  create,
  update,
}: Props) {
  const [items, setItems] = useState<CadastroFinanceiro[]>([]);
  const [editing, setEditing] = useState<CadastroFinanceiro | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await load());
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao carregar os registros.'));
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    if (open) void Promise.resolve().then(reload);
  }, [open, reload]);

  if (!open) return null;
  const filtered = items.filter((item) => item.nome.toLowerCase().includes(query.toLowerCase()));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = event.currentTarget;
    const nome = String(new FormData(form).get('nome'));
    try {
      const saved = editing ? await update(editing.id, { nome }) : await create(nome);
      setItems((current) => {
        const next = editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved];
        return next.sort((a, b) => a.nome.localeCompare(b.nome));
      });
      setEditing(null);
      form.reset();
      toast.success(editing ? 'Cadastro atualizado!' : 'Cadastro realizado!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar.'));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item: CadastroFinanceiro) {
    try {
      const updated = await update(item.id, { ativo: !item.ativo });
      setItems((current) =>
        current.map((currentItem) => (currentItem.id === updated.id ? updated : currentItem)),
      );
      toast.success(item.ativo ? 'Cadastro desativado.' : 'Cadastro reativado.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o status.'));
    }
  }

  return (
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
        maxH="90vh"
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
              rounded="lg"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              p={2}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon={icon} width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                {title}
              </Heading>
              <Text
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                color="fg.muted"
              >
                Configuração financeira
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

        <Grid minH={0} flex={1} templateColumns={{ base: '1fr', md: '1fr 1.4fr' }}>
          <chakra.form
            onSubmit={submit}
            borderBottomWidth={{ base: '1px', md: '0' }}
            borderRightWidth={{ base: '0', md: '1px' }}
            borderColor="border.subtle"
            p={5}
          >
            <Text
              mb={4}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              color="fg.muted"
            >
              {editing ? 'Editar registro' : 'Novo registro'}
            </Text>
            <Box as="label" display="block">
              <Text
                as="span"
                mb={1.5}
                display="block"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                color="fg.muted"
              >
                Nome *
              </Text>
              <Input
                key={editing?.id || 'new'}
                required
                minLength={2}
                maxLength={100}
                name="nome"
                defaultValue={editing?.nome || ''}
                w="full"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                px={4}
                py={2.5}
                fontSize="sm"
              />
            </Box>
            <Flex mt={4} gap={2}>
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditing(null)}
                  px={3}
                  fontSize="10px"
                  fontWeight="black"
                  textTransform="uppercase"
                  color="fg.secondary"
                >
                  Cancelar
                </Button>
              )}
              <Button
                type="submit"
                flex={1}
                colorPalette="blue"
                disabled={saving}
                rounded="xl"
                px={4}
                py={2.5}
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                {saving ? 'Salvando...' : editing ? 'Atualizar' : 'Adicionar'}
              </Button>
            </Flex>
          </chakra.form>

          <Flex direction="column" minH={0} p={5}>
            <Box position="relative" mb={3}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex={1}
              >
                <Icon icon="lucide:search" width={16} height={16} />
              </Box>
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar..."
                w="full"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                py={2.5}
                pl={10}
                pr={3}
                fontSize="sm"
              />
            </Box>

            <Box
              minH="260px"
              flex={1}
              overflowY="auto"
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              {loading ? (
                <Text p={6} textAlign="center" fontSize="sm" color="fg.muted">
                  Carregando...
                </Text>
              ) : !filtered.length ? (
                <Text p={6} textAlign="center" fontSize="sm" color="fg.muted">
                  Nenhum registro encontrado.
                </Text>
              ) : (
                filtered.map((item) => (
                  <Flex
                    key={item.id}
                    align="center"
                    justify="space-between"
                    gap={3}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    _last={{ borderBottomWidth: 0 }}
                    p={3}
                    opacity={item.ativo ? 1 : 0.55}
                  >
                    <Box minW={0}>
                      <Text truncate fontSize="sm" fontWeight="bold" color="fg.primary">
                        {item.nome}
                      </Text>
                      <Text
                        as="span"
                        fontSize="8px"
                        fontWeight="black"
                        textTransform="uppercase"
                        color={
                          item.ativo
                            ? { base: 'emerald.600', _dark: 'emerald.400' }
                            : { base: 'red.500', _dark: 'red.400' }
                        }
                      >
                        {item.ativo ? 'Ativo' : 'Inativo'}
                      </Text>
                    </Box>
                    <Flex gap={1}>
                      <IconButton
                        type="button"
                        variant="ghost"
                        size="xs"
                        colorPalette="blue"
                        onClick={() => setEditing(item)}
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
                        colorPalette={item.ativo ? 'red' : 'emerald'}
                        onClick={() => void toggle(item)}
                        title={item.ativo ? 'Desativar' : 'Ativar'}
                        aria-label={item.ativo ? 'Desativar' : 'Ativar'}
                        rounded="lg"
                      >
                        <Icon
                          icon={item.ativo ? 'lucide:circle-off' : 'lucide:refresh-cw'}
                          width={16}
                          height={16}
                        />
                      </IconButton>
                    </Flex>
                  </Flex>
                ))
              )}
            </Box>
          </Flex>
        </Grid>
      </Flex>
    </Box>
  );
}
