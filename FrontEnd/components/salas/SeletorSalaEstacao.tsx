'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { Box, Flex, IconButton, Select, Portal, createListCollection } from '@chakra-ui/react';
import { salaAtendimentoService } from '@/services/salaAtendimentoService';
import {
  SalaAtendimento,
  TipoSalaAtendimento,
} from '@/types/assistencial/salaAtendimento';
import {
  ChaveEstacaoSala,
  getEstacaoSala,
  setEstacaoSala,
} from '@/utils/painelChamada';
import { Can } from '@/components/Can';
import { SalaAtendimentoManagementModal } from './SalaAtendimentoManagementModal';

interface SeletorSalaEstacaoProps {
  chaveEstacao: ChaveEstacaoSala;
  tipoPadrao: TipoSalaAtendimento;
  placeholder?: string;
  onSalaChange: (salaNome: string) => void;
}

export function SeletorSalaEstacao({
  chaveEstacao,
  tipoPadrao,
  placeholder = 'Selecione a sala...',
  onSalaChange,
}: SeletorSalaEstacaoProps) {
  const [salas, setSalas] = useState<SalaAtendimento[]>([]);
  const [salaSelecionadaId, setSalaSelecionadaId] = useState<string>('');
  const [fixada, setFixada] = useState(false);
  const [isManageOpen, setIsManageOpen] = useState(false);

  const carregarSalas = useCallback(async () => {
    try {
      let lista = await salaAtendimentoService.listar(true, tipoPadrao);
      if (lista.length === 0) {
        lista = await salaAtendimentoService.listar(true);
      }
      setSalas(lista);

      const salvo = getEstacaoSala(chaveEstacao);
      if (salvo) {
        const encontrada = lista.find((s) => s.id === salvo.id);
        if (encontrada) {
          setSalaSelecionadaId(String(encontrada.id));
          setFixada(Boolean(salvo.fixada));
          onSalaChange(encontrada.nome);
          if (encontrada.nome !== salvo.nome) {
            setEstacaoSala(chaveEstacao, {
              id: encontrada.id,
              nome: encontrada.nome,
              fixada: Boolean(salvo.fixada),
            });
          }
          return;
        }
      }

      if (lista.length > 0) {
        setSalaSelecionadaId(String(lista[0].id));
        setFixada(false);
        onSalaChange(lista[0].nome);
      } else {
        setSalaSelecionadaId('');
        setFixada(false);
        onSalaChange('');
      }
    } catch {
      // Silencioso para não bloquear a fila caso falhe temporariamente
    }
  }, [chaveEstacao, tipoPadrao, onSalaChange]);

  useEffect(() => {
    carregarSalas();
  }, [carregarSalas]);

  const handleSelectChange = (novoId: string) => {
    setSalaSelecionadaId(novoId);
    const sala = salas.find((s) => String(s.id) === novoId);
    if (sala) {
      onSalaChange(sala.nome);
      setEstacaoSala(chaveEstacao, {
        id: sala.id,
        nome: sala.nome,
        fixada,
      });
    } else {
      onSalaChange('');
    }
  };

  const handleToggleFixar = () => {
    const sala = salas.find((s) => String(s.id) === salaSelecionadaId);
    if (!sala) {
      toast.error('Selecione uma sala antes de fixar neste computador.');
      return;
    }
    const proximoEstado = !fixada;
    setFixada(proximoEstado);
    setEstacaoSala(chaveEstacao, {
      id: sala.id,
      nome: sala.nome,
      fixada: proximoEstado,
    });
    if (proximoEstado) {
      toast.success(`"${sala.nome}" fixada neste PC (permanecerá mesmo após logout).`);
    } else {
      toast('Sala desfixada. Agora você pode alterar o local deste PC.');
    }
  };

  return (
    <>
      <Flex align="center" gap={1.5} flex={{ base: 1, sm: 'initial' }}>
        <Box position="relative" flex={{ base: 1, sm: 'initial' }} minW={{ sm: '190px' }}>
          <Box
            position="absolute"
            left={3}
            top="50%"
            transform="translateY(-50%)"
            pointerEvents="none"
            color={fixada ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}
            zIndex={1}
          >
            <Icon icon={fixada ? 'lucide:pin' : 'lucide:door-open'} width={14} height={14} />
          </Box>
          {(() => {
            const _col1 = createListCollection({ items: [...(salas.length === 0 ? [{ value: '', label: "Cadastre uma sala..." }] : [{ value: '', label: String(placeholder) }, ...salas.map((sala) => ({ value: String(sala.id), label: String(sala.nome) }))])] });
            return (
              <Select.Root collection={_col1} value={[String((salaSelecionadaId) ?? '')]} onValueChange={(details) => handleSelectChange((details.value[0] ?? ''))} disabled={fixada || salas.length === 0} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    title={
                      fixada
                        ? 'Sala fixada neste PC. Clique no botão de alfinete para alterar.'
                        : 'Selecione a sala/consultório deste PC'
                    }
                    pl={9}
                    pr={8}
                    h="36px"
                    w={{ base: 'full', sm: '205px' }}
                    rounded="sm"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={fixada ? { base: 'emerald.50', _dark: 'emerald.950/35' } : 'bg.surface'}
                    color="fg.primary"
                    borderColor={fixada ? { base: 'emerald.400', _dark: 'emerald.700' } : 'border.subtle'}
                  >
                    <Select.ValueText placeholder={String(placeholder)} truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                      {_col1.items.map((item) => (
                        <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

        <IconButton
          type="button"
          size="sm"
          h="36px"
          w="36px"
          minW="36px"
          rounded="sm"
          variant={fixada ? 'solid' : 'outline'}
          bg={fixada ? { base: 'emerald.600', _dark: 'emerald.500' } : 'bg.surface'}
          color={fixada ? 'white' : 'fg.muted'}
          borderColor={fixada ? { base: 'emerald.600', _dark: 'emerald.500' } : 'border.subtle'}
          _hover={{
            bg: fixada ? { base: 'emerald.700', _dark: 'emerald.400' } : 'bg.subtle',
            color: fixada ? 'white' : 'fg.primary',
            borderColor: fixada ? undefined : 'border.strong',
          }}
          onClick={handleToggleFixar}
          disabled={!salaSelecionadaId}
          aria-label={fixada ? 'Desfixar sala deste PC' : 'Fixar sala neste PC'}
          title={
            fixada
              ? 'Fixada neste PC (mantida após logout). Clique para desfixar.'
              : 'Fixar esta sala neste PC (mantém configurada para qualquer usuário)'
          }
        >
          <Icon icon={fixada ? 'lucide:pin-off' : 'lucide:pin'} width={15} height={15} />
        </IconButton>

        <Can permission="atendimento:atualizar">
          <IconButton
            type="button"
            size="sm"
            h="36px"
            w="36px"
            minW="36px"
            rounded="sm"
            variant="outline"
            bg="bg.surface"
            color="fg.muted"
            borderColor="border.subtle"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary', borderColor: 'border.strong' }}
            onClick={() => setIsManageOpen(true)}
            aria-label="Gerenciar salas e consultórios"
            title="Cadastrar / Gerenciar Salas e Consultórios"
          >
            <Icon icon="lucide:settings" width={15} height={15} />
          </IconButton>
        </Can>
      </Flex>

      <SalaAtendimentoManagementModal
        isOpen={isManageOpen}
        onClose={() => setIsManageOpen(false)}
        onUpdate={carregarSalas}
        tipoPadrao={tipoPadrao}
      />
    </>
  );
}
