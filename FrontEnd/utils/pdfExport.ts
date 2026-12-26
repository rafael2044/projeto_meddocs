import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import type { OrientacaoImpressao } from '@/types/core/configuracao';
import { prepararCabecalhoDocumento } from '@/services/cabecalhoDocumentoStore';

/**
 * Utilitário para exportar um elemento HTML para PDF.
 * Resolve problema de largura no Mobile forçando o tamanho A4 durante a captura.
 */
export async function exportToPDF(
    element: HTMLElement | null,
    fileName: string = 'documento',
    options: { orientation?: OrientacaoImpressao } = {},
) {
    if (!element) {
        throw new Error('Elemento para exportação não encontrado.');
    }

    // Restaura os estilos mesmo se a captura ou a geração do PDF falhar.
    const originalStyle = {
        width: element.style.width,
        maxWidth: element.style.maxWidth,
        minHeight: element.style.minHeight,
        transform: element.style.transform,
        position: element.style.position
    };

    try {
        await prepararCabecalhoDocumento(element);
        const landscape = options.orientation === 'landscape';
        const captureWidth = landscape ? 1123 : 794;
        const captureHeight = landscape ? 794 : 1123;

        // Força as dimensões do papel A4 na orientação selecionada.
        // Isso impede que o mobile "esprema" o conteúdo
        element.style.width = `${captureWidth}px`;
        element.style.maxWidth = 'none';
        element.style.minHeight = `${captureHeight}px`;
        element.style.position = 'relative'; // Garante que renderize fora do fluxo se necessário

        // Pequena pausa para o navegador processar a mudança de layout
        await new Promise(resolve => setTimeout(resolve, 150));

        const dataUrl = await toPng(element, { 
            quality: 1,
            pixelRatio: 2,
            backgroundColor: '#ffffff',
            cacheBust: true,
            // Passamos as dimensões exatas para a lib
            width: captureWidth,
            height: Math.max(element.scrollHeight, captureHeight),
        });
        
        // RESTAURA ESTILOS ORIGINAIS imediatamente após a captura
        element.style.width = originalStyle.width;
        element.style.maxWidth = originalStyle.maxWidth;
        element.style.minHeight = originalStyle.minHeight;
        element.style.transform = originalStyle.transform;
        element.style.position = originalStyle.position;

        const pdf = new jsPDF(landscape ? 'l' : 'p', 'mm', 'a4');
        const pdfWidth = landscape ? 297 : 210;
        const pdfHeight = landscape ? 210 : 297;

        // @ts-ignore
        const imgProps = (pdf as any).getImageProperties(dataUrl);
        const imgWidth = pdfWidth;
        const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;

        // Lógica de página única com margem de segurança
        if (imgHeight <= pdfHeight + 10) {
            // Se for próximo de 1 página, força o encaixe perfeito
            pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
        } else {
            // Multi-página para Atendimentos muito longos
            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
            heightLeft -= pdfHeight;

            while (heightLeft > 5) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
                heightLeft -= pdfHeight;
            }
        }
        
        pdf.save(`${fileName}.pdf`);
        return true;
    } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        throw error;
    } finally {
        element.style.width = originalStyle.width;
        element.style.maxWidth = originalStyle.maxWidth;
        element.style.minHeight = originalStyle.minHeight;
        element.style.transform = originalStyle.transform;
        element.style.position = originalStyle.position;
    }
}
