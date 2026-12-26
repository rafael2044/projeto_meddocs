'use client';

import { useAuth } from '@/contexts/AuthContext';
import { permissaoEscala, permissoesAcessoEscalas } from '@/config/permissoesEscalas';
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
import { PainelMaddox } from './PainelMaddox';
import type { PontuacoesMaddox } from '@/types/internacao/maddox';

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
  { chave: 'maddox', rotulo: 'Escala de Maddox', subtitulo: 'Flebite', icone: 'lucide:syringe', totalCampos: 1 },
] as const;

interface EscalasAssistenciaisModalProps {
  internacaoId: number;
  pacienteNome: string;
  dataInternacao?: string;
  ativa: boolean;
  escalaUnica?: TipoEscala;
  onClose: () => void;
}

export function EscalasAssistenciaisModal(props: EscalasAssistenciaisModalProps) {
  return (
    <Can permission={props.escalaUnica ? permissaoEscala(props.escalaUnica, 'pagina') : undefined} permissions={props.escalaUnica ? undefined : permissoesAcessoEscalas}>
      <ConteudoEscalasAssistenciais {...props} />
    </Can>
  );
}

function ConteudoEscalasAssistenciais({
  internacaoId,
  pacienteNome,
  dataInternacao,
  ativa,
  escalaUnica,
  onClose,
}: EscalasAssistenciaisModalProps) {
  const { hasPermission } = useAuth();
  const abasPermitidas = abas.filter(({ chave }) => hasPermission(permissaoEscala(chave, 'pagina')));
  const id = useId();
  const botoes = useRef<Partial<Record<TipoEscala, HTMLButtonElement | null>>>({});
  const [aba, setAba] = useState<TipoEscala>(escalaUnica ?? abasPermitidas[0]?.chave ?? 'glasgow');
  const escalaAtual = escalaUnica ?? (abasPermitidas.some(({ chave }) => chave === aba) ? aba : abasPermitidas[0]?.chave);
  const infoEscalaUnica = escalaUnica ? abas.find((item) => item.chave === escalaUnica) : undefined;
  const [glasgow, setGlasgow] = useState<Partial<PontuacoesGlasgow>>({});
  const [braden, setBraden] = useState<Partial<PontuacoesBraden>>({});
  const [news, setNews] = useState<Partial<PontuacoesNews>>({});
  const [fugulin, setFugulin] = useState<Partial<PontuacoesFugulin>>({});
  const [maddox, setMaddox] = useState<Partial<PontuacoesMaddox>>({});
  const [salvando, setSalvando] = useState(false);

  function navegarAbas(event: KeyboardEvent<HTMLButtonElement>) {
    if (!abasPermitidas.length) return;
    let destino: TipoEscala;
    const indice = abasPermitidas.findIndex(({ chave }) => chave === escalaAtual);
    switch (event.key) {
      case 'ArrowLeft':
        destino = abasPermitidas[(indice + abasPermitidas.length - 1) % abasPermitidas.length].chave;
        break;
      case 'ArrowRight':
        destino = abasPermitidas[(indice + 1) % abasPermitidas.length].chave;
        break;
      case 'Home':
        destino = abasPermitidas[0].chave;
        break;
      case 'End':
        destino = abasPermitidas[abasPermitidas.length - 1].chave;
        break;
      default:
        return;
    }
    event.preventDefault();
    setAba(destino);
    botoes.current[destino]?.focus();
  }

  const preenchidosPorAba: Record<TipoEscala, number> = {
    maddox: maddox.grau !== undefined ? 1 : 0,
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
      bg="blackAlpha.600"
      p={{ base: 2, sm: 5 }}
      backdropFilter="blur(2px)"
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
        maxH="90vh"
        w="full"
        maxW="5xl"
        overflow="hidden"
        rounded="md"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        bg="bg.surface"
        color="fg.primary"
        shadow="xl"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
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
          bg="bg.surface"
          px={{ base: 4, sm: 6 }}
          py={4}
        >
          <Box minW={0}>
            <Text
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={0.5}
            >
              AVALIAÇÃO CLÍNICA • MEDDOCS
            </Text>
            <Flex flexWrap="wrap" align="center" gap={2.5}>
              <Heading
                as="h2"
                id={`${id}-titulo`}
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {infoEscalaUnica ? infoEscalaUnica.rotulo : 'Escalas Assistenciais'}
              </Heading>
              <Badge
                colorPalette="brand"
                variant="subtle"
                rounded="sm"
                px={2}
                py={0.5}
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
              >
                <HStack gap={1.5}>
                  <Box h={1.5} w={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                  <Text as="span">{infoEscalaUnica ? infoEscalaUnica.subtitulo : 'Avaliações assistenciais'}</Text>
                </HStack>
              </Badge>
              {!ativa && (
                <Badge
                  variant="subtle"
                  rounded="sm"
                  px={2}
                  py={0.5}
                  bg="bg.subtle"
                  color="fg.muted"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  Internação encerrada
                </Badge>
              )}
            </Flex>
            <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
              Paciente:{' '}
              <Text as="span" fontWeight="600" color="fg.secondary">
                {pacienteNome}
              </Text>
            </Text>
          </Box>

          <IconButton
            type="button"
            variant="outline"
            size="sm"
            h="30px"
            w="30px"
            minW="30px"
            flexShrink={0}
            rounded="sm"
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
          bg="bg.subtle"
          px={{ base: 4, sm: 6 }}
          py={2.5}
        >
          <SimpleGrid
            role="tablist"
            aria-label="Escalas assistenciais"
            columns={{ base: 2, sm: 5 }}
            gap={{ base: 1.5, sm: 2 }}
          >
            {abasPermitidas.map(({ chave, rotulo, subtitulo, icone, totalCampos }, indice) => {
              const selecionada = escalaAtual === chave;
              const preenchidos = preenchidosPorAba[chave];
              const numeroAba = String(indice + 1).padStart(2, '0');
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
                  autoFocus={chave === abasPermitidas[0]?.chave}
                  disabled={salvando}
                  onClick={() => setAba(chave)}
                  onKeyDown={navegarAbas}
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={2}
                  rounded="sm"
                  px={{ base: 2.5, sm: 3 }}
                  py={2}
                  textAlign="left"
                  cursor="pointer"
                  transition="all 0.15s"
                  borderWidth="1px"
                  borderColor={selecionada ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'}
                  borderBottomWidth={selecionada ? '2px' : '1px'}
                  bg={selecionada ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'bg.surface'}
                  color={selecionada ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.secondary'}
                  _hover={selecionada ? undefined : { borderColor: 'border.strong', color: 'fg.primary' }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}
                  _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                >
                  <Flex align="center" gap={2.5} minW={0}>
                    <Flex
                      display={{ base: 'none', sm: 'flex' }}
                      h={7}
                      w={7}
                      flexShrink={0}
                      align="center"
                      justify="center"
                      rounded="sm"
                      bg={
                        selecionada
                          ? { base: 'brand.100', _dark: 'brand.900/40' }
                          : 'bg.subtle'
                      }
                      color={
                        selecionada
                          ? { base: 'brand.600', _dark: 'brand.400' }
                          : 'fg.muted'
                      }
                    >
                      <Icon icon={icone} width={15} height={15} />
                    </Flex>
                    <Box minW={0}>
                      <Text
                        as="span"
                        display="block"
                        truncate
                        fontFamily="mono"
                        fontSize="11px"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        textTransform="uppercase"
                      >
                        <Text as="span" display={{ base: 'inline', sm: 'none' }}>
                          {numeroAba} / {rotulo.replace('Escala de ', '')}
                        </Text>
                        <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                          {numeroAba} / {rotulo}
                        </Text>
                      </Text>
                      <Text
                        as="span"
                        display={{ base: 'none', sm: 'block' }}
                        truncate
                        fontSize="10px"
                        fontWeight="500"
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
                      rounded="sm"
                      px={1.5}
                      py={0.5}
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      colorPalette={preenchidos === totalCampos ? 'emerald' : 'brand'}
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
        {abasPermitidas.map(({ chave }) => (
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
              (chave === 'maddox' ? (
                <PainelMaddox valores={maddox} setValores={setMaddox} internacaoId={internacaoId} dataInternacao={dataInternacao} ativa={ativa} salvando={salvando} setSalvando={setSalvando} />
              ) : chave === 'glasgow' ? (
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
