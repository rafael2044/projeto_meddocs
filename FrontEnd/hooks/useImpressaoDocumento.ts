'use client';

import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { prepararCabecalhoDocumento } from '@/services/cabecalhoDocumentoStore';

export function useImpressaoDocumento(options: Parameters<typeof useReactToPrint>[0]) {
  return useReactToPrint({
    ...options,
    onBeforePrint: async () => {
      await options.onBeforePrint?.();
      await prepararCabecalhoDocumento(options.contentRef?.current instanceof HTMLElement ? options.contentRef.current : null);
    },
    onPrintError: (local, error) => {
      if (options.onPrintError) options.onPrintError(local, error);
      else toast.error('Não foi possível preparar o documento. Verifique a configuração do cabeçalho e tente novamente.');
    },
  });
}
