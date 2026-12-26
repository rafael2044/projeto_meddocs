import type { RelatorioAgendamentos } from '@/types/relatorios/relatorios';
import { carregarCabecalhoDocumento } from '@/services/cabecalhoDocumentoStore';

const situacoes: Record<string, string> = {
  AGENDADO: 'Agendado', EM_ANDAMENTO: 'Em andamento', REALIZADO: 'Realizado',
  CANCELADO: 'Cancelado', FALTOU: 'Faltou',
};

export const dataPeriodoBr = (data: string) => data.split('-').reverse().join('/');

export function resumoFiltrosAgendamentos(dados: RelatorioAgendamentos): string {
  return [
    `Especialidade: ${dados.filtros.especialidade || 'Todas'}`,
    `Profissional: ${dados.filtros.profissional || 'Todos'}`,
    `Tipo: ${dados.filtros.tipo === 'CONSULTA' ? 'Atendimento' : dados.filtros.tipo === 'EXAME' ? 'Exame' : 'Todos'}`,
  ].join(' | ');
}

export function linhasAgendamentos(dados: RelatorioAgendamentos): string[][] {
  const data = new Intl.DateTimeFormat('pt-BR', { timeZone: dados.fuso_horario, dateStyle: 'short' });
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: dados.fuso_horario, hour: '2-digit', minute: '2-digit' });
  return dados.agendamentos.map((item) => [
    item.nome_paciente,
    data.format(new Date(item.data_hora)),
    hora.format(new Date(item.data_hora)),
    item.especialidade,
    item.profissional,
    item.tipo === 'CONSULTA' ? 'Atendimento' : 'Exame',
    situacoes[item.status] || item.status,
  ]);
}

export const colunasAgendamentos = ['Paciente', 'Data', 'Hora', 'Especialidade', 'Profissional', 'Tipo', 'Situação'];

export async function baixarPdfAgendamentos(dados: RelatorioAgendamentos, usuario: string) {
  const cabecalhoInstituicao = await carregarCabecalhoDocumento(true);
  const nomeInstituicao = cabecalhoInstituicao.nome_instituicao || process.env.NEXT_PUBLIC_CLINIC_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'MedDocs';
  const { default: jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const larguras = [64, 22, 17, 43, 62, 30, 39];
  const margem = 10;
  const largura = pdf.internal.pageSize.getWidth() - margem * 2;
  const limite = pdf.internal.pageSize.getHeight() - 15;

  function cabecalho() {
    const paginaLargura = pdf.internal.pageSize.getWidth();
    for (const lado of ['esquerda', 'direita'] as const) {
      const imagem = cabecalhoInstituicao[`imagem_${lado}`];
      if (!imagem) continue;
      const propriedades = (pdf as unknown as { getImageProperties: (data: string) => { width: number; height: number } }).getImageProperties(imagem);
      const escala = Math.min(35 / propriedades.width, 16 / propriedades.height);
      const w = propriedades.width * escala;
      const h = propriedades.height * escala;
      pdf.addImage(imagem, 'PNG', lado === 'esquerda' ? margem : paginaLargura - margem - w, 8, w, h);
    }
    pdf.setTextColor(0);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    const nomeLinhas: string[] = pdf.splitTextToSize(nomeInstituicao, largura - 80);
    pdf.text(nomeLinhas, paginaLargura / 2, 14, { align: 'center' });
    const inicio = Math.max(30, 14 + nomeLinhas.length * 5 + 8);
    pdf.setDrawColor(0);
    pdf.line(margem, inicio - 6, paginaLargura - margem, inicio - 6);
    pdf.setTextColor(0);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('Relatório de Agendamentos', margem, inicio);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(`Período: ${dataPeriodoBr(dados.periodo.inicio)} a ${dataPeriodoBr(dados.periodo.fim)}`, margem, inicio + 7);
    const filtros: string[] = pdf.splitTextToSize(resumoFiltrosAgendamentos(dados), largura);
    pdf.text(filtros, margem, inicio + 13);
    let y = inicio + 13 + filtros.length * 4;
    pdf.text(`Total: ${dados.total_agendamentos} | Emitido por: ${usuario}`, margem, y);
    y += 5;
    pdf.setFillColor(240);
    pdf.rect(margem, y, largura, 8, 'F');
    pdf.setFont('helvetica', 'bold');
    let x = margem;
    colunasAgendamentos.forEach((titulo, indice) => {
      pdf.text(titulo, x + 2, y + 5);
      x += larguras[indice];
    });
    pdf.setFont('helvetica', 'normal');
    return y + 10;
  }

  let y = cabecalho();
  for (const linha of linhasAgendamentos(dados)) {
    const celulas: string[][] = linha.map((valor, indice) => pdf.splitTextToSize(valor || '', larguras[indice] - 4));
    const altura = Math.max(1, ...celulas.map((celula) => celula.length)) * 4 + 4;
    if (y + altura > limite) {
      pdf.addPage();
      y = cabecalho();
    }
    let x = margem;
    celulas.forEach((celula, indice) => {
      pdf.text(celula, x + 2, y + 3);
      x += larguras[indice];
    });
    pdf.setDrawColor(210);
    pdf.line(margem, y + altura - 2, margem + largura, y + altura - 2);
    y += altura;
  }
  if (!dados.agendamentos.length) pdf.text('Nenhum agendamento encontrado para os filtros informados.', margem, y + 5);
  const totalPaginas = pdf.internal.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    pdf.setPage(pagina);
    pdf.setFontSize(8);
    pdf.text(`Página ${pagina} de ${totalPaginas}`, margem, pdf.internal.pageSize.getHeight() - 7);
  }
  pdf.save(`Relatorio_Agendamentos_${dados.periodo.inicio}_${dados.periodo.fim}.pdf`);
}
