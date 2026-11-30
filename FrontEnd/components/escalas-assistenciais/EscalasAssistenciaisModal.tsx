'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  Badge,
  Box,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import type {
  PontuacoesBraden,
  PontuacoesFugulin,
  PontuacoesGlasgow,
  PontuacoesNews,
  TipoEscala,
} from '@/services/escalaAssistencialService';
import {
  calcularBraden,
  calcularGlasgow,
  camposBraden,
  camposGlasgow,
} from './escalas';
import { camposFugulin } from './fugulin';
import { calcularNews, camposNews } from './news';
import { PainelEscala } from './PainelEscala';
import { PainelFugulin } from './PainelFugulin';

const abas = [
  {
    chave: 'glasgow',
    rotulo: 'Escala de Glasgow',
    subtitulo: 'Avaliação Neurológica (GCS-P)',
    icone: 'lucide:brain',
    totalCampos: camposGlasgow.length,
  },
  {
    chave: 'braden',
    rotulo: 'Escala de Braden',
    subtitulo: 'Risco de Lesão por Pressão',
    icone: 'lucide:shield-alert',
    totalCampos: camposBraden.length,
  },
  {
    chave: 'news',
    rotulo: 'NEWS',
    subtitulo: 'Protocolo local',
    icone: 'lucide:activity',
    totalCampos: camposNews.length,
  },
  {
    chave: 'fugulin',
    rotulo: 'Escala de Fugulin',
    subtitulo: 'Classificação de Complexidade Assistencial (SCP)',
    icone: 'lucide:layers',
    totalCampos: camposFugulin.length,
  },
] as const;

interface EscalasAssistenciaisModalProps {
  internacaoId: number;
  pacienteNome: string;
  ativa: boolean;
  escalaUnica?: TipoEscala;
  onClose: () => void;
}

export function EscalasAssistenciaisModal(props: EscalasAssistenciaisModalProps) {
  return (
    <Can permission="escala_assistencial:pagina">
      <ConteudoEscalasAssistenciais {...props} />
    </Can>
  );
}

function ConteudoEscalasAssistenciais({
  internacaoId,
  pacienteNome,
  ativa,
  escalaUnica,
  onClose,
}: EscalasAssistenciaisModalProps) {
  const id = useId();
  const botoes = useRef<Partial<Record<TipoEscala, HTMLButtonElement | null>>>({});
  const [aba, setAba] = useState<TipoEscala>(escalaUnica ?? 'glasgow');
  const escalaAtual = escalaUnica ?? aba;
  const infoEscalaUnica = escalaUnica ? abas.find((item) => item.chave === escalaUnica) : undefined;
  const [glasgow, setGlasgow] = useState<Partial<PontuacoesGlasgow>>({});
  const [braden, setBraden] = useState<Partial<PontuacoesBraden>>({});
  const [news, setNews] = useState<Partial<PontuacoesNews>>({});
  const [fugulin, setFugulin] = useState<Partial<PontuacoesFugulin>>({});
  const [salvando, setSalvando] = useState(false);

  function navegarAbas(event: KeyboardEvent<HTMLButtonElement>) {
    let destino: TipoEscala;
    const indice = abas.findIndex(({ chave }) => chave === aba);
    switch (event.key) {
      case 'ArrowLeft':
        destino = abas[(indice + abas.length - 1) % abas.length].chave;
        break;
      case 'ArrowRight':
        destino = abas[(indice + 1) % abas.length].chave;
        break;
      case 'Home':
        destino = 'glasgow';
        break;
      case 'End':
        destino = 'fugulin';
        break;
      default:
        return;
    }
    event.preventDefault();
    setAba(destino);
    botoes.current[destino]?.focus();
  }

  const preenchidosPorAba: Record<TipoEscala, number> = {
    glasgow: Object.values(glasgow).filter((v) => v !== undefined).length,
    braden: Object.values(braden).filter((v) => v !== undefined).length,
    news: Object.values(news).filter((v) => v !== undefined).length,
    fugulin: Object.values(fugulin).filter((v) => v !== undefined).length,
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      p={{ base: 2, sm: 4 }}
      backdropFilter="blur(4px)"
    >
      <chakra.section
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !salvando) onClose();
        }}
        display="flex"
        flexDirection="column"
        h="88vh"
        maxH="92vh"
        w="full"
        maxW="5xl"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        color="fg.primary"
        shadow="2xl"
      >
        {/* Cabeçalho */}
        <Flex
          as="header"
          flexShrink={0}
          align="center"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          px={{ base: 4, sm: 6 }}
          py={4}
        >
          <Flex minW={0} align="center" gap={3.5}>
            <Flex
              h={11}
              w={11}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon={infoEscalaUnica?.icone ?? 'lucide:clipboard-check'} width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Flex flexWrap="wrap" align="center" gap={2}>
                <Heading
                  as="h2"
                  id={`${id}-titulo`}
                  fontSize="md"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  {infoEscalaUnica ? infoEscalaUnica.rotulo : 'Escalas Assistenciais'}
                </Heading>
                <Badge
                  colorPalette="blue"
                  variant="subtle"
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                  textTransform="none"
                >
                  <HStack gap={1.5}>
                    <Box h={1.5} w={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    <Text as="span">{infoEscalaUnica ? infoEscalaUnica.subtitulo : 'Glasgow, Braden e NEWS'}</Text>
                  </HStack>
                </Badge>
                {!ativa && (
                  <Badge
                    colorPalette="slate"
                    variant="subtle"
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    textTransform="none"
                  >
                    Internação encerrada
                  </Badge>
                )}
              </Flex>
              <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
                Paciente:{' '}
                <Text as="span" fontWeight="semibold" color="fg.secondary">
                  {pacienteNome}
                </Text>
              </Text>
            </Box>
          </Flex>

          <IconButton
            type="button"
            variant="outline"
            size="sm"
            h={9}
            w={9}
            flexShrink={0}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.muted"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar escalas assistenciais"
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Barra de Abas Segmentada (exibida apenas no modo multi-escala) */}
        {!escalaUnica && (
        <Box
          flexShrink={0}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(15, 23, 42, 0.5)' }}
          px={{ base: 4, sm: 6 }}
          py={2.5}
        >
          <SimpleGrid
            role="tablist"
            aria-label="Escalas assistenciais"
            columns={{ base: 2, sm: 4 }}
            gap={{ base: 1.5, sm: 2 }}
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(241, 245, 249, 0.9)', _dark: 'rgba(30, 41, 59, 0.7)' }}
            p={1.5}
          >
            {abas.map(({ chave, rotulo, subtitulo, icone, totalCampos }) => {
              const selecionada = aba === chave;
              const preenchidos = preenchidosPorAba[chave];
              return (
                <chakra.button
                  key={chave}
                  type="button"
                  role="tab"
                  id={`${id}-${chave}`}
                  ref={(elemento: HTMLButtonElement | null) => {
                    botoes.current[chave] = elemento;
                  }}
                  aria-selected={selecionada}
                  aria-label={rotulo}
                  aria-controls={`${id}-painel-${chave}`}
                  tabIndex={selecionada ? 0 : -1}
                  autoFocus={chave === 'glasgow'}
                  disabled={salvando}
                  onClick={() => setAba(chave)}
                  onKeyDown={navegarAbas}
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={2}
                  rounded="xl"
                  px={{ base: 2, sm: 3.5 }}
                  py={2.5}
                  textAlign="left"
                  cursor="pointer"
                  transition="all 0.15s"
                  borderWidth="1px"
                  borderColor={selecionada ? 'border.subtle' : 'transparent'}
                  bg={selecionada ? { base: 'white', _dark: 'slate.900' } : 'transparent'}
                  color={selecionada ? { base: 'blue.600', _dark: 'blue.400' } : 'fg.muted'}
                  shadow={selecionada ? 'xs' : 'none'}
                  _hover={selecionada ? undefined : { color: 'fg.primary' }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
                  _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                >
                  <Flex align="center" gap={2.5} minW={0}>
                    <Flex
                      display={{ base: 'none', sm: 'flex' }}
                      h={8}
                      w={8}
                      flexShrink={0}
                      align="center"
                      justify="center"
                      rounded="lg"
                      bg={
                        selecionada
                          ? { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }
                          : { base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' }
                      }
                      color={
                        selecionada
                          ? { base: 'blue.600', _dark: 'blue.400' }
                          : 'fg.muted'
                      }
                    >
                      <Icon icon={icone} width={16} height={16} />
                    </Flex>
                    <Box minW={0}>
                      <Text as="span" display="block" truncate fontSize="xs" fontWeight="bold">
                        <Text as="span" display={{ base: 'inline', sm: 'none' }}>
                          {rotulo.replace('Escala de ', '')}
                        </Text>
                        <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                          {rotulo}
                        </Text>
                      </Text>
                      <Text
                        as="span"
                        display={{ base: 'none', sm: 'block' }}
                        truncate
                        fontSize="2xs"
                        fontWeight="medium"
                        color="fg.muted"
                      >
                        {subtitulo}
                      </Text>
                    </Box>
                  </Flex>

                  {ativa && preenchidos > 0 && (
                    <Badge
                      display={{ base: 'none', sm: 'inline-flex' }}
                      flexShrink={0}
                      rounded="full"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                      fontWeight="semibold"
                      fontVariantNumeric="tabular-nums"
                      colorPalette={preenchidos === totalCampos ? 'emerald' : 'blue'}
                      variant="subtle"
                      textTransform="none"
                    >
                      {preenchidos}/{totalCampos}
                    </Badge>
                  )}
                </chakra.button>
              );
            })}
          </SimpleGrid>
        </Box>
        )}

        {/* Painéis das Abas */}
        {abas.map(({ chave }) => (
          <Flex
            key={chave}
            role="tabpanel"
            id={`${id}-painel-${chave}`}
            aria-labelledby={`${id}-${chave}`}
            hidden={escalaAtual !== chave}
            display={escalaAtual === chave ? 'flex' : 'none'}
            minH={0}
            flex={1}
            direction="column"
          >
            {escalaAtual === chave &&
              (chave === 'glasgow' ? (
                <PainelEscala
                  escala="glasgow"
                  campos={camposGlasgow}
                  calcularScore={calcularGlasgow}
                  valores={glasgow}
                  setValores={setGlasgow}
                  internacaoId={internacaoId}
                  ativa={ativa}
                  salvando={salvando}
                  setSalvando={setSalvando}
                />
              ) : chave === 'braden' ? (
                <PainelEscala
                  escala="braden"
                  campos={camposBraden}
                  calcularScore={calcularBraden}
                  valores={braden}
                  setValores={setBraden}
                  internacaoId={internacaoId}
                  ativa={ativa}
                  salvando={salvando}
                  setSalvando={setSalvando}
                />
              ) : chave === 'news' ? (
                <PainelEscala
                  escala="news"
                  campos={camposNews}
                  calcularScore={calcularNews}
                  valores={news}
                  setValores={setNews}
                  internacaoId={internacaoId}
                  ativa={ativa}
                  salvando={salvando}
                  setSalvando={setSalvando}
                />
              ) : (
                <PainelFugulin
                  valores={fugulin}
                  setValores={setFugulin}
                  internacaoId={internacaoId}
                  ativa={ativa}
                  salvando={salvando}
                  setSalvando={setSalvando}
                  onClose={onClose}
                />
              ))}
          </Flex>
        ))}
      </chakra.section>
    </Flex>
  );
}
