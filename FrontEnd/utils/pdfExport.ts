import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';

/**
 * Utilitário para exportar um elemento HTML para PDF.
 * Resolve problema de largura no Mobile forçando o tamanho A4 durante a captura.
 */
export async function exportToPDF(element: HTMLElement | null, fileName: string = 'documento') {
    if (!element) {
        throw new Error('Elemento para exportação não encontrado.');
    }

    try {
        // Armazena estilos originais para restaurar depois
        const originalStyle = {
            width: element.style.width,
            maxWidth: element.style.maxWidth,
            minHeight: element.style.minHeight,
            transform: element.style.transform,
            position: element.style.position
        };

        // FORÇA TAMANHO A4 REAL (794px = 210mm @ 96dpi)
        // Isso impede que o mobile "esprema" o conteúdo
        element.style.width = '794px';
        element.style.maxWidth = 'none';
        element.style.minHeight = '1123px';
        element.style.position = 'relative'; // Garante que renderize fora do fluxo se necessário

        // Pequena pausa para o navegador processar a mudança de layout
        await new Promise(resolve => setTimeout(resolve, 150));

        const dataUrl = await toPng(element, { 
            quality: 1,
            pixelRatio: 2,
            backgroundColor: '#ffffff',
            cacheBust: true,
            // Passamos as dimensões exatas para a lib
            width: 794,
            height: element.scrollHeight > 1123 ? element.scrollHeight : 1123,
        });
        
        // RESTAURA ESTILOS ORIGINAIS imediatamente após a captura
        element.style.width = originalStyle.width;
        element.style.maxWidth = originalStyle.maxWidth;
        element.style.minHeight = originalStyle.minHeight;
        element.style.transform = originalStyle.transform;
        element.style.position = originalStyle.position;

        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = 210;
        const pdfHeight = 297;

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
    }
}
