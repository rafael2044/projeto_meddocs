'use client';

import { Box, Flex, Text, chakra } from '@chakra-ui/react';

interface EscalaDorVisualProps {
  valor: number;
  onChange: (novoValor: number) => void;
}

const FAIXAS_DOR = [
  {
    titulo: 'Sem dor',
    cor: '#16a34a',
    largura: '9.09091%',
    min: 0,
    max: 0,
    boca: 'M11 25 Q20 30 29 25',
  },
  {
    titulo: 'Dor Leve',
    cor: '#65a30d',
    largura: '27.2727%',
    min: 1,
    max: 3,
    boca: 'M11 25 Q20 28 29 25',
  },
  {
    titulo: 'Dor Moderada',
    cor: '#eab308',
    largura: '27.2727%',
    min: 4,
    max: 6,
    boca: 'M11 25 Q20 25 29 25',
  },
  {
    titulo: 'Dor Forte',
    cor: '#ea580c',
    largura: '27.2727%',
    min: 7,
    max: 9,
    boca: 'M11 26 Q20 21 29 26',
  },
  {
    titulo: 'Dor Insuportável',
    cor: '#dc2626',
    largura: '9.09091%',
    min: 10,
    max: 10,
    boca: 'M11 27 Q20 19 29 27',
  },
];

function corDoNivel(n: number): string {
  const faixa = FAIXAS_DOR.find((f) => n >= f.min && n <= f.max);
  return faixa?.cor || '#16a34a';
}

export function EscalaDorVisual({ valor, onChange }: EscalaDorVisualProps) {
  const faixaAtual = FAIXAS_DOR.find((f) => valor >= f.min && valor <= f.max) || FAIXAS_DOR[0];

  return (
    <Box pt={4} borderTopWidth="1px" borderColor="border.subtle">
      <Flex align="center" justify="space-between" mb={2.5}>
        <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
          Nível de Dor (0–10) <Text as="span" color="red.500">*</Text>
        </Text>
        <Text fontSize="xs" fontWeight="bold" style={{ color: faixaAtual.cor }}>
          {valor} — {faixaAtual.titulo}
        </Text>
      </Flex>

      <Flex gap={1} mb={3}>
        {Array.from({ length: 11 }, (_, n) => {
          const selecionado = valor === n;
          const cor = corDoNivel(n);
          return (
            <chakra.button
              key={n}
              type="button"
              flex={1}
              minW={0}
              h={9}
              rounded="lg"
              fontSize="xs"
              fontWeight="bold"
              borderWidth="1px"
              cursor="pointer"
              transition="all 0.15s"
              bg={selecionado ? undefined : 'bg.surface'}
              borderColor={selecionado ? undefined : 'border.subtle'}
              color={selecionado ? 'white' : 'fg.primary'}
              style={
                selecionado
                  ? {
                      backgroundColor: cor,
                      borderColor: cor,
                      boxShadow: `0 0 0 2px ${cor}40`,
                    }
                  : undefined
              }
              _hover={selecionado ? undefined : { bg: 'bg.muted' }}
              onClick={() => onChange(n)}
            >
              {n}
            </chakra.button>
          );
        })}
      </Flex>

      <Flex align="flex-start">
        {FAIXAS_DOR.map((faixa) => {
          const ativa = valor >= faixa.min && valor <= faixa.max;
          const tamanho = ativa ? 38 : 30;
          return (
            <Flex
              key={faixa.titulo}
              direction="column"
              align="center"
              gap={1}
              style={{ width: faixa.largura }}
            >
              <Box
                w="full"
                px={1}
              >
                <Box
                  h="2px"
                  rounded="full"
                  bg={ativa ? 'blue.500' : 'border.subtle'}
                />
              </Box>
              <svg width={tamanho} height={tamanho} viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="19" fill={faixa.cor} />
                <circle cx="13.6" cy="13.2" r="2.2" fill="white" />
                <circle cx="26.4" cy="13.2" r="2.2" fill="white" />
                <path
                  d={faixa.boca}
                  fill="none"
                  stroke="white"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <Text
                fontSize="10px"
                textAlign="center"
                lineHeight="tight"
                fontWeight={ativa ? 'bold' : 'normal'}
                color={ativa ? 'fg.primary' : 'fg.muted'}
              >
                {faixa.titulo}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
}
