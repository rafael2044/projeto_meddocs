'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Box, Grid, Image, Text } from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import type { CabecalhoDocumento } from '@/types/core/configuracao';
import { assinarCabecalho, carregarCabecalhoDocumento, limparCabecalhoDocumento, obterSnapshotCabecalho, obterSnapshotServidorCabecalho } from '@/services/cabecalhoDocumentoStore';

export function CabecalhoDocumentoSessao() {
  const { user, isAuthenticated } = useAuth();
  useEffect(() => {
    limparCabecalhoDocumento();
    if (isAuthenticated) void carregarCabecalhoDocumento().catch(() => undefined);
    return () => limparCabecalhoDocumento();
  }, [user?.id, isAuthenticated]);
  return null;
}

export function useCabecalhoDocumento() {
  const dados = useSyncExternalStore(assinarCabecalho, obterSnapshotCabecalho, obterSnapshotServidorCabecalho);
  useEffect(() => { void carregarCabecalhoDocumento().catch(() => undefined); }, []);
  return dados;
}

export function CabecalhoInstituicao({ configuracao, compacto = false }: { configuracao?: CabecalhoDocumento; compacto?: boolean }) {
  const salvo = useCabecalhoDocumento();
  const config = configuracao || salvo;
  const nome = config?.nome_instituicao || process.env.NEXT_PUBLIC_CLINIC_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'MedDocs';
  return (
    <Grid data-cabecalho-instituicao="true" templateColumns="minmax(0, 1fr) minmax(0, 4fr) minmax(0, 1fr)" alignItems="center" gap={compacto ? 1 : 3}
      w="full" minW={0} minH={compacto ? '32px' : '64px'} mb={3} pb={3} borderBottomWidth="1px" borderColor="black" bg="white" color="black"
      flexShrink={0} css={{ breakInside: 'avoid', breakAfter: 'avoid' }}>
      <Box display="flex" justifyContent="flex-start" minW={0}>
        {config?.imagem_esquerda && <Image src={config.imagem_esquerda} alt="Imagem esquerda da instituição" maxH={compacto ? '32px' : '64px'} maxW="100%" objectFit="contain" />}
      </Box>
      <Text textAlign="center" fontFamily="body" fontSize={compacto ? '11px' : '16px'} fontWeight="700" textTransform="uppercase" lineHeight={1.2} overflowWrap="anywhere">{nome}</Text>
      <Box display="flex" justifyContent="flex-end" minW={0}>
        {config?.imagem_direita && <Image src={config.imagem_direita} alt="Imagem direita da instituição" maxH={compacto ? '32px' : '64px'} maxW="100%" objectFit="contain" />}
      </Box>
    </Grid>
  );
}
