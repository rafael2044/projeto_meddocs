'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import { Box, Flex, Heading, Stack, Text } from '@chakra-ui/react';

interface Chamada {
  id: string;
  senha: string;
  nome?: string;
  local: string;
  tipo: 'SENHA' | 'NOME';
  horario: string;
}

export default function PainelFichaPage() {
  const [chamadaAtual, setChamadaAtual] = useState<Chamada | null>(null);
  const [historico, setHistorico] = useState<Chamada[]>([]);
  const [blink, setBlink] = useState(false);
  const [audioAtivado, setAudioAtivado] = useState(false);
  const [vozes, setVozes] = useState<SpeechSynthesisVoice[]>([]);

  // Carrega as vozes disponíveis no sistema (Padrão Windows)
  useEffect(() => {
    const carregarVozes = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) setVozes(v);
    };
    carregarVozes();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = carregarVozes;
    }
  }, []);

  const tocarAlerta = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, context.currentTime + start);
        gain.gain.setValueAtTime(0, context.currentTime + start);
        gain.gain.linearRampToValueAtTime(0.3, context.currentTime + start + 0.05);
        gain.gain.linearRampToValueAtTime(0, context.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(context.currentTime + start);
        osc.stop(context.currentTime + start + duration);
      };
      playTone(660, 0, 0.5);
      playTone(523.25, 0.3, 0.6);
    } catch (e) { console.error(e); }
  };

  const falar = (texto: string) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(texto);
      utterance.lang = 'pt-BR';
      utterance.rate = 0.9;
      utterance.pitch = 1;

      const ptVoice = vozes.find(v =>
        (v.name.includes('Microsoft') || v.name.includes('Google')) &&
        (v.lang === 'pt-BR' || v.lang === 'pt_BR')
      ) || vozes.find(v => v.lang.startsWith('pt'));

      if (ptVoice) utterance.voice = ptVoice;

      (window as any)._lastUtterance = utterance;

      window.speechSynthesis.speak(utterance);
    }, 150);
  };

  useEffect(() => {
    const handleChamada = (novaChamada: Chamada) => {
      setChamadaAtual(prev => {
        if (prev) setHistorico(h => [prev, ...h.slice(0, 4)]);
        return novaChamada;
      });
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ultima_chamada_ficha' && e.newValue) {
        handleChamada(JSON.parse(e.newValue));
      }
    };

    // Listener para evento customizado (mesma aba)
    const handleCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        handleChamada(detail);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('senha-chamada', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('senha-chamada', handleCustomEvent);
    };
  }, []);

  useEffect(() => {
    if (chamadaAtual && audioAtivado) {
      setBlink(true);
      tocarAlerta();
      const num = chamadaAtual.senha.split('').join(' ');
      const msg = `Senha, ${num}. Guichê, ${chamadaAtual.local.replace('GUICHÊ ', '')}`;
      const timer = setTimeout(() => falar(msg), 1200);
      const blinkTimer = setTimeout(() => setBlink(false), 5000);
      return () => { clearTimeout(timer); clearTimeout(blinkTimer); };
    }
  }, [chamadaAtual?.id, audioAtivado, vozes]);

  return (
    <Flex
      h="100vh"
      direction="column"
      bg="slate.950"
      fontFamily="body"
      userSelect="none"
      position="relative"
      overflow="hidden"
      color="white"
    >
      {!audioAtivado && (
        <Flex
          onClick={() => { setAudioAtivado(true); tocarAlerta(); setTimeout(() => falar("Áudio ativado"), 800); }}
          position="absolute"
          inset={0}
          zIndex={100}
          bg="slate.950"
          direction="column"
          align="center"
          justify="center"
          cursor="pointer"
          p={{ base: 4, md: 8 }}
        >
          <Flex
            maxW="xl"
            w="full"
            p={{ base: 8, md: 12 }}
            bg="blue.600"
            rounded={{ base: '2rem', md: '3rem' }}
            shadow="2xl"
            direction="column"
            align="center"
            gap={{ base: 6, md: 8 }}
            textAlign="center"
          >
            <Box color="white" animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite">
              <Icon icon="lucide:volume-2" width={128} height={128} />
            </Box>
            <Heading as="h2" fontSize={{ base: '2xl', md: '4xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="tighter">
              Ativar Voz do Painel
            </Heading>
            <Text color="blue.100" fontWeight="bold" opacity={0.8} textTransform="uppercase" letterSpacing="widest" fontSize={{ base: '10px', md: 'sm' }} fontStyle="italic">
              Clique para permitir anúncios por voz
            </Text>
          </Flex>
        </Flex>
      )}

      <Flex
        as="header"
        minH="10vh"
        h={{ lg: '15vh' }}
        direction={{ base: 'column', lg: 'row' }}
        align="center"
        justify="space-between"
        px={{ base: 6, lg: 12 }}
        py={{ base: 4, lg: 0 }}
        borderBottomWidth="1px"
        borderColor="slate.800"
        bg="slate.900/50"
        gap={{ base: 4, lg: 0 }}
      >
        <Flex align="center" gap={{ base: 4, lg: 6 }}>
          <Flex
            w={{ base: 10, lg: 16 }}
            h={{ base: 10, lg: 16 }}
            bg="brand.600"
            rounded={{ base: 'xl', lg: '2xl' }}
            align="center"
            justify="center"
            shadow="lg"
            color="white"
          >
            <Icon icon="lucide:log-in" width={36} height={36} />
          </Flex>
          <Box>
            <Heading as="h1" fontSize={{ base: '2xl', lg: '4xl' }} fontWeight="black" letterSpacing="tighter" textTransform="uppercase" fontStyle="italic" lineHeight={1.05}>
              MedDocs
            </Heading>
            <Text color="brand.400" fontWeight="bold" letterSpacing={{ base: '0.2em', lg: '0.3em' }} textTransform="uppercase" fontSize={{ base: '10px', lg: 'sm' }}>
              Painel de Recepção
            </Text>
          </Box>
        </Flex>
        <Box textAlign={{ base: 'center', lg: 'right' }}>
          <Flex fontSize={{ base: '3xl', lg: '6xl' }} fontWeight="black" align="center" justify={{ base: 'center', lg: 'flex-end' }} gap={{ base: 3, lg: 4 }} color="white">
            <Box color="slate.500">
              <Icon icon="lucide:clock" width={36} height={36} />
            </Box>
            {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </Flex>
          <Text color="slate.500" fontWeight="bold" textTransform="uppercase" letterSpacing="widest" mt={1} fontSize={{ base: '10px', lg: 'xs' }}>
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
          </Text>
        </Box>
      </Flex>

      <Flex as="main" flex={1} direction={{ base: 'column', lg: 'row' }} overflow="hidden">
        {/* CHAMADA ATUAL (DESTAQUE) */}
        <Flex
          flex={{ base: 1, lg: 2.5 }}
          direction="column"
          align="center"
          justify="center"
          borderRightWidth={{ lg: '1px' }}
          borderColor="slate.800"
          position="relative"
          transition="background-color 0.5s"
          bg={blink ? 'blue.600/10' : 'transparent'}
        >
          {chamadaAtual ? (
            <>
              <Flex
                position="absolute"
                top={{ base: 6, lg: 12 }}
                left={{ lg: 12 }}
                align="center"
                gap={{ base: 2, lg: 3 }}
                bg="blue.600"
                color="white"
                px={{ base: 4, lg: 6 }}
                py={{ base: 1.5, lg: 2 }}
                rounded="full"
                fontWeight="black"
                fontSize={{ base: 'xs', lg: 'xl' }}
                textTransform="uppercase"
                letterSpacing="widest"
                animation="bounce 1s infinite"
              >
                <Icon icon="lucide:volume-2" width={24} height={24} /> CHAMANDO AGORA
              </Flex>

              <Stack textAlign="center" align="center" gap={{ base: 6, lg: 10 }} p={4} w="full">
                <Text as="span" color="white" fontSize={{ base: 'xl', lg: '4xl' }} fontWeight="black" lineHeight={1.2} textTransform="uppercase" letterSpacing={{ base: '0.3em', lg: '0.5em' }} display="block">
                  Senha
                </Text>
                <Heading
                  as="h2"
                  fontSize={{ base: 'clamp(4.5rem, 24vw, 9rem)', lg: 'clamp(7rem, 16vw, 15rem)' }}
                  fontWeight="black"
                  lineHeight={1.05}
                  letterSpacing="tighter"
                  transition="all 0.3s"
                  transform={blink ? 'scale(1.06)' : 'scale(1)'}
                  color={blink ? 'blue.500' : 'white'}
                  filter={blink ? 'drop-shadow(0 0 80px rgba(59,130,246,0.6))' : 'none'}
                >
                  {chamadaAtual.senha}
                </Heading>

                <Box pt={{ base: 2, lg: 4 }}>
                  <Flex
                    display="inline-flex"
                    direction="column"
                    align="center"
                    gap={{ base: 2, lg: 4 }}
                    bg="slate.900"
                    borderWidth={{ base: '2px', lg: '4px' }}
                    borderColor="slate.800"
                    px={{ base: 8, lg: 16 }}
                    py={{ base: 4, lg: 8 }}
                    rounded={{ base: '2rem', lg: '3rem' }}
                    shadow="2xl"
                  >
                    <Text as="span" color="slate.500" fontSize={{ base: 'sm', lg: '3xl' }} fontWeight="black" lineHeight={1.2} textTransform="uppercase" letterSpacing="widest">
                      Dirija-se ao
                    </Text>
                    <Text as="span" fontSize={{ base: '4xl', lg: '7xl' }} fontWeight="black" lineHeight={1.1} color="blue.400" textTransform="uppercase" fontStyle="italic" letterSpacing="tighter">
                      {chamadaAtual.local}
                    </Text>
                  </Flex>
                </Box>
              </Stack>
            </>
          ) : (
            <Box textAlign="center" opacity={0.1} p={6}>
              <Box fontSize={{ base: '15vw', lg: '12vw' }} fontWeight="black" color="slate.700" textTransform="uppercase" fontStyle="italic" letterSpacing="tighter" lineHeight={1}>
                MedDocs
              </Box>
              <Text fontSize={{ base: 'lg', lg: '3xl' }} fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing={{ base: '0.5em', lg: '1em' }} mt={4} textAlign="center">
                Aguardando Chamada
              </Text>
            </Box>
          )}
        </Flex>

        {/* HISTÓRICO / ÚLTIMAS CHAMADAS */}
        <Flex h={{ base: '30vh', lg: 'auto' }} flex={{ lg: 1 }} direction="column" bg="slate.900/30" color="white">
          <Box p={{ base: 4, lg: 10 }} borderBottomWidth="1px" borderColor="slate.800" bg="slate.900" shadow="xl">
            <Heading as="h3" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="widest" display="flex" alignItems="center" gap={{ base: 2, lg: 4 }} color="white">
              <Icon icon="lucide:monitor" width={28} height={28} /> Últimas Chamadas
            </Heading>
          </Box>
          <Box flex={1} overflowY={{ base: 'auto', lg: 'hidden' }}>
            {historico.length === 0 ? (
              <Flex h="full" align="center" justify="center" color="slate.700" fontWeight="bold" textTransform="uppercase" letterSpacing="widest" fontSize={{ base: '10px', lg: 'xs' }}>
                Fila do Histórico Vazia
              </Flex>
            ) : (
              <Stack gap={0} divideY="1px" divideColor="slate.800/50">
                {historico.map((item) => (
                  <Flex
                    key={item.id}
                    p={{ base: 4, lg: 10 }}
                    direction="column"
                    gap={{ base: 2, lg: 4 }}
                    _hover={{ bg: 'slate.800/30' }}
                    transition="background-color 0.2s"
                  >
                    <Flex justify="space-between" align="flex-end">
                      <Text as="span" fontSize={{ base: '3xl', lg: '7xl' }} fontWeight="black" color="slate.300" letterSpacing="tighter">
                        {item.senha}
                      </Text>
                      <Text as="span" color="white" fontWeight="bold" fontSize={{ base: 'xs', lg: '2xl' }} mb={{ base: 1, lg: 2 }}>
                        {item.horario}
                      </Text>
                    </Flex>
                    <Flex align="center" gap={{ base: 2, lg: 3 }}>
                      <Box h={{ base: 2, lg: 3 }} w={{ base: 2, lg: 3 }} bg="slate.600" rounded="full" />
                      <Text as="span" fontSize={{ base: 'xl', lg: '4xl' }} fontWeight="black" color="blue.500/70" textTransform="uppercase" fontStyle="italic" letterSpacing="tight">
                        {item.local}
                      </Text>
                    </Flex>
                  </Flex>
                ))}
              </Stack>
            )}
          </Box>
        </Flex>
      </Flex>

      <Flex as="footer" h={{ base: 12, lg: 16 }} bg="brand.600" align="center" overflow="hidden" flexShrink={0}>
        <Flex whiteSpace="nowrap" animation="ticker 30s linear infinite" align="center" gap={12} color="white">
          {[1, 2, 3].map(i => (
            <Flex key={i} align="center" gap={12} whiteSpace="nowrap" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="widest" fontStyle="italic">
              &bull; Aviso: Mantenha a calma e aguarde sua vez &bull; O uso de máscara é recomendado &bull; Acompanhe sua senha no painel &bull;
            </Flex>
          ))}
        </Flex>
      </Flex>
      <style jsx>{` @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } } `}</style>
    </Flex>
  );
}
