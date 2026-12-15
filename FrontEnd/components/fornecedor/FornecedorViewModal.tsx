'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { maskCNPJ, maskTelefone } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface FornecedorViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fornecedor: any | null;
}

export function FornecedorViewModal({ isOpen, onClose, fornecedor }: FornecedorViewModalProps) {
  if (!isOpen || !fornecedor) return null;

  const formatarDataHora = (dataHoraStr?: string) => {
    if (!dataHoraStr) return '-';
    return new Date(dataHoraStr).toLocaleString('pt-BR');
  };

  const copiarTexto = (texto: string, rotulo: string) => {
    if (!texto) return;
    navigator.clipboard.writeText(texto);
    toast.success(`${rotulo} copiado!`);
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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={90}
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
        maxH="90vh"
        direction="column"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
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
              FORNECEDORES • MEDDOCS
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
              Ficha do Fornecedor
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Informações cadastrais e comerciais completas
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={onClose}
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* Banner de Destaque */}
            <Flex
              p={4}
              rounded="sm"
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
              direction={{ base: 'column', sm: 'row' }}
              align={{ sm: 'center' }}
              justify="space-between"
              gap={4}
            >
              <HStack gap={3.5} minW={0}>
                <Flex
                  w={12}
                  h={12}
                  bg={swissInk}
                  color="white"
                  rounded="sm"
                  align="center"
                  justify="center"
                  flexShrink={0}
                  fontSize="md"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  {fornecedor.razao_social?.slice(0, 2) || 'FN'}
                </Flex>
                <Box minW={0}>
                  <Flex align="center" gap={2} wrap="wrap">
                    <Heading
                      as="h3"
                      fontSize="md"
                      fontWeight="700"
                      color={swissFgPrimary}
                      letterSpacing="-0.015em"
                    >
                      {fornecedor.razao_social}
                    </Heading>
                    <Badge
                      px={2}
                      py={0.5}
                      rounded="xs"
                      fontSize="11px"
                      fontFamily="mono"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      bg={swissSurface}
                      color={swissFgSecondary}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      textTransform="none"
                    >
                      #{fornecedor.id}
                    </Badge>
                  </Flex>
                  {fornecedor.nome_fantasia && (
                    <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                      Fantasia:{' '}
                      <Text as="span" color={swissFgSecondary} fontWeight="600">
                        {fornecedor.nome_fantasia}
                      </Text>
                    </Text>
                  )}
                </Box>
              </HStack>

              <Box alignSelf={{ base: 'flex-start', sm: 'center' }} flexShrink={0}>
                {fornecedor.ativo ? (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={2.5}
                    py={1}
                    rounded="xs"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'emerald.600', _dark: 'emerald.400' }} />
                    Cadastro Ativo
                  </Badge>
                ) : (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={2.5}
                    py={1}
                    rounded="xs"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'rose.600', _dark: 'rose.400' }} />
                    Cadastro Inativo
                  </Badge>
                )}
              </Box>
            </Flex>

            {/* Grid de Informações */}
            <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
              {/* Bloco 1: Identificação */}
              <Box
                bg={swissSubtle}
                p={4}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <HStack
                  gap={2}
                  pb={2.5}
                  mb={3.5}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                  color={swissAccent}
                >
                  <Icon icon="lucide:building-2" width={14} height={14} />
                  <Heading
                    as="h4"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    color={swissAccent}
                    textTransform="uppercase"
                    letterSpacing="0.14em"
                  >
                    01 / DADOS FISCAIS
                  </Heading>
                </HStack>
                <Stack gap={3.5}>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissFgMuted}
                      textTransform="uppercase"
                      letterSpacing="0.1em"
                      mb={1}
                    >
                      CNPJ
                    </Text>
                    <Flex align="center" justify="space-between" gap={2}>
                      <Text
                        fontSize="sm"
                        fontFamily="mono"
                        fontWeight="600"
                        fontVariantNumeric="tabular-nums"
                        color={swissFgPrimary}
                      >
                        {maskCNPJ(fornecedor.cnpj || '') || 'Não informado'}
                      </Text>
                      {fornecedor.cnpj && (
                        <IconButton
                          type="button"
                          aria-label="Copiar CNPJ"
                          title="Copiar CNPJ"
                          variant="ghost"
                          size="xs"
                          h="26px"
                          w="26px"
                          rounded="sm"
                          onClick={() => copiarTexto(maskCNPJ(fornecedor.cnpj), 'CNPJ')}
                          color={swissFgMuted}
                          cursor="pointer"
                          _hover={{
                            color: swissAccent,
                            bg: swissSurface,
                          }}
                        >
                          <Icon icon="lucide:copy" width={13} height={13} />
                        </IconButton>
                      )}
                    </Flex>
                  </Box>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissFgMuted}
                      textTransform="uppercase"
                      letterSpacing="0.1em"
                      mb={1}
                    >
                      Nome Fantasia
                    </Text>
                    <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                      {fornecedor.nome_fantasia || 'Não possui'}
                    </Text>
                  </Box>
                </Stack>
              </Box>

              {/* Bloco 2: Contato */}
              <Box
                bg={swissSubtle}
                p={4}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <HStack
                  gap={2}
                  pb={2.5}
                  mb={3.5}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                  color={swissAccent}
                >
                  <Icon icon="lucide:phone" width={14} height={14} />
                  <Heading
                    as="h4"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    color={swissAccent}
                    textTransform="uppercase"
                    letterSpacing="0.14em"
                  >
                    02 / CONTATO COMERCIAL
                  </Heading>
                </HStack>
                <Stack gap={3.5}>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissFgMuted}
                      textTransform="uppercase"
                      letterSpacing="0.1em"
                      mb={1}
                    >
                      Telefone Principal
                    </Text>
                    <HStack gap={2} fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                      <Box color={swissFgMuted} flexShrink={0} display="inline-flex">
                        <Icon icon="lucide:phone" width={14} height={14} />
                      </Box>
                      <Text fontFamily="mono" fontVariantNumeric="tabular-nums">
                        {maskTelefone(fornecedor.telefone || '') || 'Não informado'}
                      </Text>
                    </HStack>
                  </Box>
                  <Box>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissFgMuted}
                      textTransform="uppercase"
                      letterSpacing="0.1em"
                      mb={1}
                    >
                      E-mail Comercial
                    </Text>
                    <Flex align="center" justify="space-between" gap={2}>
                      <HStack gap={2} fontSize="sm" fontWeight="600" color={swissFgPrimary} textTransform="lowercase" minW={0}>
                        <Box color={swissFgMuted} flexShrink={0} display="inline-flex">
                          <Icon icon="lucide:mail" width={14} height={14} />
                        </Box>
                        <Text truncate>{fornecedor.email || 'Não informado'}</Text>
                      </HStack>
                      {fornecedor.email && (
                        <IconButton
                          type="button"
                          aria-label="Copiar E-mail"
                          title="Copiar E-mail"
                          variant="ghost"
                          size="xs"
                          h="26px"
                          w="26px"
                          rounded="sm"
                          onClick={() => copiarTexto(fornecedor.email, 'E-mail')}
                          color={swissFgMuted}
                          cursor="pointer"
                          _hover={{
                            color: swissAccent,
                            bg: swissSurface,
                          }}
                          flexShrink={0}
                        >
                          <Icon icon="lucide:copy" width={13} height={13} />
                        </IconButton>
                      )}
                    </Flex>
                  </Box>
                </Stack>
              </Box>
            </Grid>
          </Stack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={1.5} fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            <Icon icon="lucide:clock" width={13} height={13} />
            <Text fontVariantNumeric="tabular-nums">
              Cadastrado em:{' '}
              <Text as="strong" fontWeight="700" color={swissFgSecondary}>
                {formatarDataHora(fornecedor.criado_em)}
              </Text>
            </Text>
          </HStack>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            h="36px"
            px={5}
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            fontWeight="600"
            rounded="sm"
            fontSize="xs"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
