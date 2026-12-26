'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef } from 'react';
import { Icon } from '@iconify/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  VStack,
  HStack,
} from '@chakra-ui/react';
import { FilaSenha } from '@/types/assistencial/filaSenha';

interface SenhaPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  senha: FilaSenha | null;
}

export function SenhaPrintModal({ isOpen, onClose, senha }: SenhaPrintModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: senha ? `Senha ${senha.codigo}` : 'Senha',
    onAfterPrint: onClose,
  });

  if (!isOpen || !senha) return null;

  const isPreferencial = senha.tipo_senha === 'PREFERENCIAL';
  const isExame = senha.tipo === 'EXAME';
  const horaGeracao = new Date(senha.criado_em).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dataGeracao = new Date(senha.criado_em).toLocaleDateString('pt-BR');

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="sm"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
        >
          <HStack gap={2}>
            <Box color="fg.muted" display="flex">
              <Icon icon="lucide:printer" width={20} height={20} />
            </Box>
            <Text fontSize="sm" fontWeight="bold" color="fg.primary">
              Imprimir Senha
            </Text>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="xs"
            rounded="lg"
            color="fg.muted"
            _hover={{ color: 'fg.primary' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Preview da Senha */}
        <Box p={6}>
          <Box
            ref={printRef}
            bg="white"
            borderWidth="2px"
            borderStyle="dashed"
            borderColor="slate.300"
            rounded="xl"
            p={6}
            textAlign="center"
          >
            <CabecalhoInstituicao compacto />

            {/* Cabeçalho da senha */}
            <Box mb={4}>

              <Text fontSize="10px" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="widest" mt={1}>
                Sistema de Atendimento
              </Text>
            </Box>

            {/* Linha separadora */}
            <Box borderTopWidth="1px" borderColor="slate.200" my={4} />

            {/* Tipo e Prioridade */}
            <Flex align="center" justify="center" gap={2} mb={3}>
              <Box
                as="span"
                fontSize="9px"
                fontWeight="black"
                px={2}
                py={1}
                rounded="md"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={isExame ? 'purple.100' : 'blue.100'}
                color={isExame ? 'purple.700' : 'blue.700'}
              >
                {isExame ? 'EXAME' : 'CONSULTA'}
              </Box>
              <Box
                as="span"
                fontSize="9px"
                fontWeight="black"
                px={2}
                py={1}
                rounded="md"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={isPreferencial ? 'amber.500' : 'slate.200'}
                color={isPreferencial ? 'white' : 'slate.700'}
              >
                {isPreferencial ? 'PREFERENCIAL' : 'NORMAL'}
              </Box>
            </Flex>

            {/* Código da Senha */}
            <Box my={6}>
              <Text fontSize="10px" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="widest" mb={2}>
                Sua senha
              </Text>
              <Heading
                fontSize="6xl"
                fontWeight="black"
                letterSpacing="tighter"
                lineHeight="none"
                color={isPreferencial ? 'amber.600' : 'blue.600'}
              >
                {senha.codigo}
              </Heading>
            </Box>

            {/* Linha separadora */}
            <Box borderTopWidth="1px" borderColor="slate.200" my={4} />

            {/* Informações */}
            <VStack gap={2}>
              <Text fontSize="xs" fontWeight="bold" color="slate.600">
                Data: {dataGeracao} às {horaGeracao}
              </Text>
              <Text fontSize="10px" fontWeight="bold" color="slate.400" textTransform="uppercase" letterSpacing="widest">
                Aguarde ser chamado
              </Text>
            </VStack>

            {/* Rodapé */}
            <Box mt={4} pt={4} borderTopWidth="1px" borderColor="slate.200">
              <Text fontSize="8px" fontWeight="bold" color="slate.400" textTransform="uppercase" letterSpacing="widest">
                Mantenha esta senha em mãos
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Botões */}
        <Flex px={6} py={4} borderTopWidth="1px" borderColor="border.subtle" gap={3}>
          <Button
            type="button"
            onClick={onClose}
            flex="1"
            px={4}
            py={2.5}
            h="auto"
            bg="bg.subtle"
            color="fg.secondary"
            rounded="xl"
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="widest"
            _hover={{ bg: 'bg.muted' }}
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={() => handlePrint()}
            flex="1"
            px={4}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="widest"
            boxShadow="md"
            gap={2}
          >
            <Icon icon="lucide:printer" width={16} height={16} />
            Imprimir
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}
