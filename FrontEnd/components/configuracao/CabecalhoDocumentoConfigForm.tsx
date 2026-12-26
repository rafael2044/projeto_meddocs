'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Button, Flex, Heading, Input, SimpleGrid, Spinner, Stack, Text, chakra } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can, useCan } from '@/components/Can';
import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';
import { configuracaoService } from '@/services/configuracaoService';
import { definirCabecalhoDocumento } from '@/services/cabecalhoDocumentoStore';
import type { CabecalhoDocumento } from '@/types/core/configuracao';
import { getApiErrorMessage } from '@/utils/apiError';

export function CabecalhoDocumentoConfigForm() {
  const [config, setConfig] = useState<CabecalhoDocumento | null>(null);
  const [nome, setNome] = useState('');
  const [esquerda, setEsquerda] = useState<File | null>(null);
  const [direita, setDireita] = useState<File | null>(null);
  const [removerEsquerda, setRemoverEsquerda] = useState(false);
  const [removerDireita, setRemoverDireita] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [previewEsquerda, setPreviewEsquerda] = useState('');
  const [previewDireita, setPreviewDireita] = useState('');
  const podeEditar = useCan({ permission: 'configuracao:atualizar' });

  useEffect(() => {
    const controller = new AbortController();
    setCarregando(true);
    setErro('');
    configuracaoService.obterCabecalhoDocumento(controller.signal).then((dados) => {
      if (controller.signal.aborted) return;
      setConfig(dados);
      setNome(dados.nome_instituicao);
    }).catch((error) => {
      if (!controller.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível carregar o cabeçalho dos documentos.'));
    }).finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
  }, [tentativa]);

  useEffect(() => {
    if (!esquerda) { setPreviewEsquerda(''); return; }
    const url = URL.createObjectURL(esquerda);
    setPreviewEsquerda(url);
    return () => URL.revokeObjectURL(url);
  }, [esquerda]);
  useEffect(() => {
    if (!direita) { setPreviewDireita(''); return; }
    const url = URL.createObjectURL(direita);
    setPreviewDireita(url);
    return () => URL.revokeObjectURL(url);
  }, [direita]);

  async function salvar() {
    if (!config || !podeEditar || salvando) return;
    if (!nome.trim()) { setErro('Informe o nome da instituição para o cabeçalho.'); return; }
    setSalvando(true);
    setErro('');
    try {
      const dados = await configuracaoService.atualizarCabecalhoDocumento({
        nome_instituicao: nome.trim(), imagem_esquerda: esquerda || undefined, imagem_direita: direita || undefined,
        remover_imagem_esquerda: removerEsquerda, remover_imagem_direita: removerDireita,
      });
      setConfig(dados);
      setNome(dados.nome_instituicao);
      setEsquerda(null);
      setDireita(null);
      setRemoverEsquerda(false);
      setRemoverDireita(false);
      definirCabecalhoDocumento(dados);
      toast.success('Cabeçalho dos documentos atualizado.');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o cabeçalho.'));
    } finally { setSalvando(false); }
  }

  const preview: CabecalhoDocumento = {
    nome_instituicao: nome,
    imagem_esquerda: removerEsquerda ? '' : previewEsquerda || config?.imagem_esquerda || '',
    imagem_direita: removerDireita ? '' : previewDireita || config?.imagem_direita || '',
  };

  return (
    <Box as="section" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden">
      <Box px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle">
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>04 / IDENTIDADE DOS DOCUMENTOS</Text>
        <Heading as="h2" fontSize="xl" fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Cabeçalho de impressão</Heading>
        <Text fontSize="xs" color="fg.muted" mt={1}>Nome da instituição ao centro, com uma imagem opcional de cada lado.</Text>
      </Box>
      <Box p={{ base: 4, md: 6 }}>
        {erro && <Box role="alert" p={3} mb={4} borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm" fontSize="sm" color={{ base: 'rose.600', _dark: 'rose.400' }}>
          {erro}{!config && <Button size="xs" variant="plain" onClick={() => setTentativa((value) => value + 1)}>Tentar novamente</Button>}
        </Box>}
        {carregando ? <Flex role="status" gap={3} align="center" fontSize="sm" color="fg.muted"><Spinner size="sm" /> Carregando cabeçalho…</Flex> : config && <Stack gap={5}>
          <Box>
            <chakra.label htmlFor="cabecalho-nome" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted" mb={2}>Nome da instituição <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text></chakra.label>
            <Input id="cabecalho-nome" value={nome} onChange={(event) => setNome(event.target.value)} maxLength={255} disabled={!podeEditar || salvando} h="38px" rounded="sm" bg="bg.surface" borderColor="border.subtle" aria-required="true" />
          </Box>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <ImagemCabecalho lado="esquerda" imagem={preview.imagem_esquerda} arquivo={esquerda} disabled={!podeEditar || salvando}
              selecionar={(file) => { setEsquerda(file); setRemoverEsquerda(false); }} remover={() => { setEsquerda(null); setRemoverEsquerda(true); }} />
            <ImagemCabecalho lado="direita" imagem={preview.imagem_direita} arquivo={direita} disabled={!podeEditar || salvando}
              selecionar={(file) => { setDireita(file); setRemoverDireita(false); }} remover={() => { setDireita(null); setRemoverDireita(true); }} />
          </SimpleGrid>
          <Box>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" color="fg.muted" mb={2}>Prévia do cabeçalho</Text>
            <Box bg="white" color="black" borderWidth="1px" borderColor="border.subtle" rounded="sm" p={4}><CabecalhoInstituicao configuracao={preview} /></Box>
            <Text fontSize="xs" color="fg.muted" mt={2}>A configuração será aplicada aos documentos impressos e aos PDFs gerados pelo sistema.</Text>
          </Box>
        </Stack>}
      </Box>
      <Can permission="configuracao:atualizar">
        <Flex px={{ base: 4, md: 6 }} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end">
          <Button type="button" h="36px" rounded="sm" fontSize="xs" disabled={carregando || salvando || !config} onClick={salvar}
            bg={{ base: 'brand.600', _dark: 'brand.500' }} _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} color="white">
            {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:save" width={15} height={15} />}{salvando ? 'Salvando…' : 'Salvar cabeçalho'}
          </Button>
        </Flex>
      </Can>
    </Box>
  );
}

function ImagemCabecalho({ lado, imagem, arquivo, disabled, selecionar, remover }: {
  lado: 'esquerda' | 'direita'; imagem: string; arquivo: File | null; disabled: boolean;
  selecionar: (file: File) => void; remover: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!arquivo && input.current) input.current.value = ''; }, [arquivo]);
  return (
    <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" minW={0}>
      <chakra.label htmlFor={`cabecalho-imagem-${lado}`} display="block" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" color="fg.muted" mb={2}>Imagem {lado}</chakra.label>
      <Input ref={input} id={`cabecalho-imagem-${lado}`} type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} h="auto" py={2} px={2} rounded="sm" bg="bg.surface" borderColor="border.subtle" fontSize="xs"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) { toast.error('A imagem deve ter até 2 MB.'); event.target.value = ''; return; }
          selecionar(file);
        }} />
      <Text fontSize="11px" color="fg.muted" mt={2}>PNG, JPEG ou WebP, até 2 MB.</Text>
      {arquivo && <Text fontSize="xs" color="fg.secondary" mt={2} overflowWrap="anywhere">{arquivo.name}</Text>}
      {imagem && <Button type="button" variant="outline" size="xs" rounded="sm" mt={3} disabled={disabled} onClick={() => { remover(); if (input.current) input.current.value = ''; }}>Remover imagem {lado}</Button>}
    </Box>
  );
}
