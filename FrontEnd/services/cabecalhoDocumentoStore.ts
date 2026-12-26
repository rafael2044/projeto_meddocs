'use client';

import { flushSync } from 'react-dom';
import { configuracaoService } from '@/services/configuracaoService';
import type { CabecalhoDocumento } from '@/types/core/configuracao';

let dados: CabecalhoDocumento | null = null;
let requisicao: Promise<CabecalhoDocumento> | null = null;
let geracao = 0;
const ouvintes = new Set<() => void>();

export const obterSnapshotCabecalho = () => dados;
export const obterSnapshotServidorCabecalho = () => null;
export function assinarCabecalho(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
}
function notificar() { ouvintes.forEach((ouvinte) => ouvinte()); }

export function definirCabecalhoDocumento(config: CabecalhoDocumento) {
  geracao++;
  dados = config;
  requisicao = null;
  notificar();
}

export function limparCabecalhoDocumento() {
  geracao++;
  dados = null;
  requisicao = null;
  notificar();
}

export function carregarCabecalhoDocumento(recarregar = false): Promise<CabecalhoDocumento> {
  if (requisicao) return requisicao;
  if (dados && !recarregar) return Promise.resolve(dados);
  const atual = geracao;
  const pendente = configuracaoService.obterCabecalhoDocumento().then((config) => {
    if (atual === geracao) { dados = config; notificar(); }
    return config;
  }).finally(() => { if (requisicao === pendente) requisicao = null; });
  requisicao = pendente;
  return pendente;
}

export async function prepararCabecalhoDocumento(elemento?: HTMLElement | null) {
  const config = await carregarCabecalhoDocumento(true);
  flushSync(notificar);
  if (elemento) {
    const imagens = elemento.querySelectorAll<HTMLImageElement>('[data-cabecalho-instituicao] img');
    await Promise.all(Array.from(imagens, async (imagem) => {
      await imagem.decode();
      if (!imagem.naturalWidth) throw new Error('Não foi possível carregar uma imagem do cabeçalho.');
    }));
  }
  return config;
}
