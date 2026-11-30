'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import type { ResumoHistoricoSaude, TipoHistoricoSaude } from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { getApiErrorMessage } from '@/utils/apiError';
import { CHECKLIST_CONFIG } from './HistoricoSaudeConstantes';
import { PacienteCabecalhoResumo } from './PacienteCabecalhoResumo';

interface ChecklistHistoricoModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipo: TipoHistoricoSaude | null;
  pacienteId: number;
  paciente: any;
  itensIniciais?: string[];
  outrosInicial?: string | null;
  onSaved: (resumo: ResumoHistoricoSaude) => void;
}

export function ChecklistHistoricoModal({
  isOpen,
  onClose,
  tipo,
  pacienteId,
  paciente,
  itensIniciais,
  outrosInicial,
  onSaved,
}: ChecklistHistoricoModalProps) {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [outros, setOutros] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (isOpen && tipo) {
      setSelecionados(itensIniciais ? [...itensIniciais] : []);
      setOutros(outrosInicial || '');
    }
  }, [isOpen, tipo, itensIniciais, outrosInicial]);

  if (!isOpen || !tipo) return null;

  const config = CHECKLIST_CONFIG[tipo];

  const alternar = (opcao: string) => {
    setSelecionados((prev) =>
      prev.includes(opcao) ? prev.filter((item) => item !== opcao) : [...prev, opcao],
    );
  };

  const handleSalvar = async () => {
    setSalvando(true);
    try {
      const resumo = await historicoSaudeService.salvarChecklist(
        pacienteId,
        tipo,
        selecionados,
        outros.trim(),
      );
      toast.success(`${config.titulo} atualizado com sucesso.`);
      onSaved(resumo);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, `Erro ao salvar ${config.titulo}.`));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={130}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      color="fg.primary"
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={config.corIcone}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon={config.icone} width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                {config.titulo}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Registro persistente no histórico clínico do paciente
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={4}>
            <PacienteCabecalhoResumo paciente={paciente} />

            <Flex justify="flex-end">
              <Badge variant="subtle" colorPalette="blue" rounded="full" px={2.5} py={0.5} fontSize="xs">
                {selecionados.length} {selecionados.length === 1 ? 'selecionado' : 'selecionados'}
              </Badge>
            </Flex>

            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
              {config.opcoes.map((opcao) => {
                const marcado = selecionados.includes(opcao);
                return (
                  <chakra.label
                    key={opcao}
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={3}
                    px={3.5}
                    py={2.5}
                    rounded="xl"
                    borderWidth="1px"
                    cursor="pointer"
                    fontSize="xs"
                    fontWeight="medium"
                    transition="all 0.15s"
                    borderColor={marcado ? { base: 'blue.400', _dark: 'blue.500' } : 'border.subtle'}
                    bg={marcado ? { base: 'blue.50', _dark: 'blue.950/30' } : 'bg.surface'}
                    color="fg.primary"
                    _hover={{ bg: marcado ? undefined : 'bg.subtle' }}
                  >
                    <Text as="span">{opcao}</Text>
                    <chakra.input
                      type="checkbox"
                      w={4}
                      h={4}
                      flexShrink={0}
                      accentColor="blue.600"
                      checked={marcado}
                      onChange={() => alternar(opcao)}
                    />
                  </chakra.label>
                );
              })}
            </SimpleGrid>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                {config.labelOutros}
              </chakra.label>
              <Textarea
                rows={3}
                rounded="xl"
                bg="bg.surface"
                borderColor="border.subtle"
                fontSize="sm"
                placeholder={config.placeholderOutros}
                value={outros}
                onChange={(e) => setOutros(e.target.value)}
              />
            </Box>
          </Stack>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            disabled={salvando}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            colorPalette="blue"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            disabled={salvando}
            onClick={handleSalvar}
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
