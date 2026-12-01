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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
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
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:truck" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Ficha do Fornecedor
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Informações cadastrais e comerciais completas
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Box p={6} overflowY="auto">
          <Stack gap={6}>
            {/* Banner de Destaque */}
            <Flex
              p={5}
              rounded="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              direction={{ base: 'column', sm: 'row' }}
              align={{ sm: 'center' }}
              justify="space-between"
              gap={4}
            >
              <HStack gap={4}>
                <Flex
                  w={14}
                  h={14}
                  bg="brand.600"
                  color="white"
                  rounded="2xl"
                  align="center"
                  justify="center"
                  flexShrink={0}
                  fontSize="xl"
                  fontWeight="bold"
                  textTransform="uppercase"
                  shadow="md"
                >
                  {fornecedor.razao_social?.slice(0, 2) || 'FN'}
                </Flex>
                <Box>
                  <Flex align="center" gap={2} wrap="wrap">
                    <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary">
                      {fornecedor.razao_social}
                    </Heading>
                    <Badge
                      px={2}
                      py={0.5}
                      rounded="md"
                      fontSize="xs"
                      fontFamily="mono"
                      fontWeight="medium"
                      bg="bg.muted"
                      color="fg.secondary"
                      textTransform="none"
                    >
                      #{fornecedor.id}
                    </Badge>
                  </Flex>
                  {fornecedor.nome_fantasia && (
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted" mt={0.5}>
                      Fantasia:{' '}
                      <Text as="span" color="fg.secondary" fontWeight="semibold">
                        {fornecedor.nome_fantasia}
                      </Text>
                    </Text>
                  )}
                </Box>
              </HStack>

              <Box alignSelf={{ base: 'flex-start', sm: 'center' }}>
                {fornecedor.ativo ? (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={3}
                    py={1}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'green.50', _dark: 'rgba(6, 78, 59, 0.25)' }}
                    color={{ base: 'green.700', _dark: 'green.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }}
                    textTransform="none"
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg="green.500" />
                    Cadastro Ativo
                  </Badge>
                ) : (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={3}
                    py={1}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' }}
                    color={{ base: 'red.700', _dark: 'red.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                    textTransform="none"
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg="red.500" />
                    Cadastro Inativo
                  </Badge>
                )}
              </Box>
            </Flex>

            {/* Grid de Informações */}
            <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
              {/* Bloco 1: Identificação */}
              <Stack
                gap={4}
                bg="bg.surface"
                p={4}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <HStack
                  gap={2}
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  <Icon icon="lucide:building-2" width={16} height={16} />
                  <Heading
                    as="h4"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Dados Fiscais
                  </Heading>
                </HStack>
                <Stack gap={3.5}>
                  <Box>
                    <Text
                      fontSize="2xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      mb={1}
                    >
                      CNPJ
                    </Text>
                    <Flex align="center" justify="space-between" gap={2}>
                      <Text fontSize="sm" fontFamily="mono" fontWeight="semibold" color="fg.primary">
                        {maskCNPJ(fornecedor.cnpj || '') || 'Não informado'}
                      </Text>
                      {fornecedor.cnpj && (
                        <IconButton
                          type="button"
                          aria-label="Copiar CNPJ"
                          title="Copiar CNPJ"
                          variant="ghost"
                          size="xs"
                          onClick={() => copiarTexto(maskCNPJ(fornecedor.cnpj), 'CNPJ')}
                          color="fg.muted"
                          _hover={{
                            color: { base: 'brand.600', _dark: 'brand.400' },
                            bg: { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' },
                          }}
                          rounded="lg"
                        >
                          <Icon icon="lucide:copy" width={14} height={14} />
                        </IconButton>
                      )}
                    </Flex>
                  </Box>
                  <Box>
                    <Text
                      fontSize="2xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      mb={1}
                    >
                      Nome Fantasia
                    </Text>
                    <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                      {fornecedor.nome_fantasia || 'Não possui'}
                    </Text>
                  </Box>
                </Stack>
              </Stack>

              {/* Bloco 2: Contato */}
              <Stack
                gap={4}
                bg="bg.surface"
                p={4}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <HStack
                  gap={2}
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  <Icon icon="lucide:phone" width={16} height={16} />
                  <Heading
                    as="h4"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Informações de Contato
                  </Heading>
                </HStack>
                <Stack gap={3.5}>
                  <Box>
                    <Text
                      fontSize="2xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      mb={1}
                    >
                      Telefone Principal
                    </Text>
                    <HStack gap={2} fontSize="sm" fontWeight="semibold" color="fg.primary">
                      <Box color="fg.muted" flexShrink={0}>
                        <Icon icon="lucide:phone" width={14} height={14} />
                      </Box>
                      <Text>{maskTelefone(fornecedor.telefone || '') || 'Não informado'}</Text>
                    </HStack>
                  </Box>
                  <Box>
                    <Text
                      fontSize="2xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      mb={1}
                    >
                      E-mail Comercial
                    </Text>
                    <Flex align="center" justify="space-between" gap={2}>
                      <HStack gap={2} fontSize="sm" fontWeight="semibold" color="fg.primary" textTransform="lowercase" minW={0}>
                        <Box color="fg.muted" flexShrink={0}>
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
                          onClick={() => copiarTexto(fornecedor.email, 'E-mail')}
                          color="fg.muted"
                          _hover={{
                            color: { base: 'brand.600', _dark: 'brand.400' },
                            bg: { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' },
                          }}
                          rounded="lg"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:copy" width={14} height={14} />
                        </IconButton>
                      )}
                    </Flex>
                  </Box>
                </Stack>
              </Stack>
            </Grid>
          </Stack>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={1.5} fontSize="xs" color="fg.muted">
            <Icon icon="lucide:clock" width={14} height={14} />
            <Text>
              Cadastrado em:{' '}
              <Text as="strong" fontWeight="semibold" color="fg.secondary">
                {formatarDataHora(fornecedor.criado_em)}
              </Text>
            </Text>
          </HStack>
          <Button
            type="button"
            onClick={onClose}
            px={5}
            py={2.5}
            h="auto"
            bg="bg.muted"
            _hover={{ opacity: 0.9 }}
            color="fg.primary"
            fontWeight="semibold"
            rounded="xl"
            fontSize="xs"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
