'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import { Box, Flex, Heading, Stack, Text } from '@chakra-ui/react';

interface ChamadaAtendimento {
  id: string;
  nome: string;
  consultorio: string;
  medico: string;
  especialidade: string;
  horario: string;
}

export default function PainelAtendimentoPage() {
  const [chamadaAtual, setChamadaAtual] = useState<ChamadaAtendimento | null>(null);
  const [historico, setHistorico] = useState<ChamadaAtendimento[]>([]);
  const [blink, setBlink] = useState(false);
  const [audioAtivado, setAudioAtivado] = useState(false);
  const [vozes, setVozes] = useState<SpeechSynthesisVoice[]>([]);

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
      const ptVoice = vozes.find(v => (v.name.includes('Microsoft') || v.name.includes('Google')) && v.lang.startsWith('pt'))
                    || vozes.find(v => v.lang.startsWith('pt'));
      if (ptVoice) utterance.voice = ptVoice;
      (window as any)._lastUtteranceAtend = utterance;
      window.speechSynthesis.speak(utterance);
    }, 150);
  };

  useEffect(() => {
    const handleChamada = (novaChamada: ChamadaAtendimento) => {
      setChamadaAtual(prev => {
        if (prev) setHistorico(h => [prev, ...h.slice(0, 4)]);
        return novaChamada;
      });
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ultima_chamada_atendimento' && e.newValue) {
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
    window.addEventListener('atendimento-chamado', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('atendimento-chamado', handleCustomEvent);
    };
  }, []);

  useEffect(() => {
    if (chamadaAtual && audioAtivado) {
      setBlink(true);
      tocarAlerta();
      const msg = `Paciente, ${chamadaAtual.nome}. Dirija-se ao, ${chamadaAtual.consultorio}`;
      const timer = setTimeout(() => falar(msg), 1200);
      const blinkTimer = setTimeout(() => setBlink(false), 6000);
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
            bg="emerald.600"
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
            <Text color="emerald.100" fontWeight="bold" opacity={0.8} textTransform="uppercase" letterSpacing="widest" fontSize={{ base: '10px', md: 'sm' }} fontStyle="italic">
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
        shadow="2xl"
        zIndex={10}
        gap={{ base: 4, lg: 0 }}
      >
        <Flex align="center" gap={{ base: 4, lg: 6 }}>
          <Flex
            w={{ base: 10, lg: 16 }}
            h={{ base: 10, lg: 16 }}
            bg="emerald.600"
            rounded={{ base: 'xl', lg: '2xl' }}
            align="center"
            justify="center"
            shadow="lg"
            color="white"
          >
            <Icon icon="lucide:stethoscope" width={36} height={36} />
          </Flex>
          <Box>
            <Heading as="h1" fontSize={{ base: '2xl', lg: '4xl' }} fontWeight="black" letterSpacing="tighter" textTransform="uppercase" fontStyle="italic" lineHeight="none">
              MedDocs
            </Heading>
            <Text color="emerald.400" fontWeight="bold" letterSpacing={{ base: '0.2em', lg: '0.3em' }} textTransform="uppercase" fontSize={{ base: '10px', lg: 'sm' }} mt={1}>
              Painel de Chamada / Consultórios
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
            SISTEMA INTEGRADO DE ATENDIMENTO
          </Text>
        </Box>
      </Flex>

      <Flex as="main" flex={1} direction={{ base: 'column', lg: 'row' }} overflow="hidden">
        {/* CHAMADA ATUAL */}
        <Flex
          flex={{ base: 1, lg: 3 }}
          direction="column"
          align="center"
          justify="center"
          borderRightWidth={{ lg: '1px' }}
          borderColor="slate.800"
          position="relative"
          transition="all 0.7s"
          bg={blink ? 'emerald.600/10' : 'transparent'}
        >
          {chamadaAtual ? (
            <>
              <Flex
                position="absolute"
                top={{ base: 6, lg: 12 }}
                align="center"
                gap={{ base: 2, lg: 4 }}
                bg="emerald.600"
                color="white"
                px={{ base: 4, lg: 8 }}
                py={{ base: 1.5, lg: 3 }}
                rounded="full"
                fontWeight="black"
                fontSize={{ base: 'xs', lg: '2xl' }}
                textTransform="uppercase"
                letterSpacing="widest"
                animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                shadow="lg"
              >
                <Icon icon="lucide:volume-2" width={28} height={28} /> Chamando agora para atendimento
              </Flex>

              <Stack w="full" px={{ base: 6, lg: 20 }} textAlign="center" gap={{ base: 6, lg: 12 }}>
                <Stack gap={{ base: 3, lg: 6 }}>
                  <Text as="span" color="slate.500" fontSize={{ base: 'xl', lg: '4xl' }} fontWeight="black" lineHeight={1.2} textTransform="uppercase" letterSpacing={{ base: '0.3em', lg: '0.5em' }} display="block">
                    Paciente
                  </Text>
                  <Heading
                    as="h2"
                    fontSize={{ base: 'clamp(2.5rem, 10vw, 5rem)', lg: 'clamp(3.5rem, 6.5vw, 7rem)' }}
                    fontWeight="black"
                    lineHeight={1.1}
                    letterSpacing="tighter"
                    transition="all 0.5s"
                    transform={blink ? 'scale(1.04)' : 'scale(1)'}
                    color={blink ? 'emerald.400' : 'white'}
                    filter={blink ? 'drop-shadow(0 0 60px rgba(16,185,129,0.4))' : 'none'}
                  >
                    {chamadaAtual.nome}
                  </Heading>
                </Stack>

                <Flex direction={{ base: 'column', lg: 'row' }} justify="center" gap={{ base: 4, lg: 12 }} align="stretch">
                  <Flex
                    flex={1}
                    bg="slate.900"
                    borderWidth={{ base: '2px', lg: '4px' }}
                    borderColor="slate.800"
                    p={{ base: 6, lg: 10 }}
                    rounded={{ base: '2rem', lg: '3rem' }}
                    shadow="2xl"
                    direction="column"
                    align="center"
                    justify="center"
                  >
                    <Text as="span" color="slate.500" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="widest" mb={{ base: 2, lg: 4 }}>
                      Local
                    </Text>
                    <Text as="span" fontSize={{ base: '3xl', lg: '7xl' }} fontWeight="black" textTransform="uppercase" fontStyle="italic" letterSpacing="tighter" textAlign="center">
                      {chamadaAtual.consultorio}
                    </Text>
                  </Flex>
                  <Flex
                    flex={1}
                    bg="emerald.950/30"
                    borderWidth={{ base: '2px', lg: '4px' }}
                    borderColor="emerald.900/50"
                    p={{ base: 6, lg: 10 }}
                    rounded={{ base: '2rem', lg: '3rem' }}
                    shadow="2xl"
                    direction="column"
                    align="center"
                    justify="center"
                  >
                    <Text as="span" color="emerald.500/70" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="widest" mb={{ base: 2, lg: 4 }}>
                      Profissional
                    </Text>
                    <Text as="span" fontSize={{ base: '2xl', lg: '5xl' }} fontWeight="black" color="emerald.400" textTransform="uppercase" letterSpacing="tighter" mb={{ base: 1, lg: 2 }}>
                      {chamadaAtual.medico}
                    </Text>
                    <Text as="span" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" color="slate.500" textTransform="uppercase" letterSpacing={{ base: '0.1em', lg: '0.2em' }}>
                      {chamadaAtual.especialidade}
                    </Text>
                  </Flex>
                </Flex>
              </Stack>
            </>
          ) : (
            <Box textAlign="center" opacity={0.1} p={6}>
              <Box fontSize={{ base: '15vw', lg: '12vw' }} fontWeight="black" color="slate.700" textTransform="uppercase" fontStyle="italic" letterSpacing="tighter" lineHeight={1}>
                MedDocs
              </Box>
              <Text fontSize={{ base: 'lg', lg: '3xl' }} fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing={{ base: '0.5em', lg: '1em' }} mt={4} textAlign="center">
                Aguardando Atendimento
              </Text>
            </Box>
          )}
        </Flex>

        {/* HISTÓRICO */}
        <Flex h={{ base: '35vh', lg: 'auto' }} flex={{ lg: 1.2 }} direction="column" bg="slate.900/30" color="white">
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
                    _hover={{ bg: 'slate.800/30', borderLeftColor: 'emerald.600' }}
                    transition="all 0.2s"
                    borderLeftWidth={{ base: '4px', lg: '8px' }}
                    borderLeftColor="transparent"
                  >
                    <Flex justify="space-between" align="flex-start" gap={{ base: 2, lg: 4 }}>
                      <Text as="span" fontSize={{ base: 'xl', lg: '4xl' }} fontWeight="black" color="slate.300" letterSpacing="tighter" lineHeight="tight" textTransform="uppercase" truncate>
                        {item.nome}
                      </Text>
                      <Text as="span" color="slate.500" fontWeight="bold" fontSize={{ base: 'xs', lg: 'xl' }} whiteSpace="nowrap">
                        {item.horario}
                      </Text>
                    </Flex>
                    <Flex align="center" justify="space-between">
                      <Flex align="center" gap={{ base: 2, lg: 3 }}>
                        <Box h={{ base: 2, lg: 3 }} w={{ base: 2, lg: 3 }} bg="emerald.600" rounded="full" boxShadow="0 0 10px rgba(16,185,129,1)" />
                        <Text as="span" fontSize={{ base: 'lg', lg: '3xl' }} fontWeight="black" color="emerald.500/70" textTransform="uppercase" fontStyle="italic" letterSpacing="tight">
                          {item.consultorio}
                        </Text>
                      </Flex>
                      <Text as="span" fontSize={{ base: '8px', lg: 'xs' }} fontWeight="black" color="slate.600" textTransform="uppercase" letterSpacing="widest" truncate maxW={{ base: '100px', lg: 'none' }}>
                        {item.especialidade}
                      </Text>
                    </Flex>
                  </Flex>
                ))}
              </Stack>
            )}
          </Box>
          <Box display={{ base: 'none', lg: 'block' }} p={8} bg="slate.950" mt="auto" borderTopWidth="1px" borderColor="slate.800">
            <Flex align="center" gap={6}>
              <Flex w={16} h={16} bg="slate.900" rounded="2xl" align="center" justify="center" borderWidth="1px" borderColor="slate.800" color="slate.600">
                <Icon icon="lucide:user-plus" width={32} height={32} />
              </Flex>
              <Box>
                <Text color="slate.300" fontWeight="black" fontSize="xl" textTransform="uppercase" letterSpacing="tighter" fontStyle="italic">
                  Aguarde ser chamado pelo seu nome
                </Text>
                <Text color="slate.500" fontSize="sm" fontWeight="bold" textTransform="uppercase" mt={1}>
                  Prioridades por lei são respeitadas
                </Text>
              </Box>
            </Flex>
          </Box>
        </Flex>
      </Flex>

      <Flex as="footer" h={{ base: 12, lg: 16 }} bg="emerald.600" align="center" overflow="hidden" flexShrink={0}>
        <Flex whiteSpace="nowrap" animation="ticker 40s linear infinite" align="center" gap={12} color="white">
          {[1, 2, 3].map(i => (
            <Flex key={i} align="center" gap={12} color="white" fontSize={{ base: 'sm', lg: '2xl' }} fontWeight="black" textTransform="uppercase" letterSpacing="widest" fontStyle="italic" lineHeight="none" whiteSpace="nowrap">
              <Text as="span">&bull; Aviso: Dirija-se ao consultório indicado assim que for chamado &bull; Prepare seus exames e receitas &bull; </Text>
            </Flex>
          ))}
        </Flex>
      </Flex>
      <style jsx>{` @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } } `}</style>
    </Flex>
  );
}
