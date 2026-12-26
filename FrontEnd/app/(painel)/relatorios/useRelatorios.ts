import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { relatorioService } from '@/services/relatorioService';
import { especialidadeService } from '@/services/especialidadeService';
import { profissionalService } from '@/services/profissionalService';
import { conselhoService } from '@/services/conselhoService';
import { movimentacaoService } from '@/services/movimentacaoService';
import { produtoService } from '@/services/produtoService';
import { setorService } from '@/services/setorService';
import { estoqueService } from '@/services/estoqueService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';

import { MovimentacaoEstoque, Produto, Setor, TipoMovimentacao, Estoque } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { StatusInternacao } from '@/types/internacao/internacao';
import { Conselho, Especialidade, Profissional } from '@/types/accounts/profissional';
import { AgrupamentoDespesas, RelatorioAgendamentos, RelatorioAtendimentos, RelatorioDespesas, RelatorioFinanceiro, RelatorioInternacao, RelatorioEstoqueResponse, RelatorioPorPaciente } from '@/types/relatorios/relatorios';
import { TipoAgendamento } from '@/types/assistencial/agendamento';
import { Paciente } from '@/types/assistencial/paciente';
import { pacienteService } from '@/services/pacienteService';
import { contaPagarService } from '@/services/contaPagarService';
import { AuxiliaresFinanceiros, StatusContaPagar, TipoBeneficiario } from '@/types/financeiro/contaPagar';

export function useRelatorios() {
  const { permissions, hasPermission } = useAuth();

  const [categoria, setCategoria] = useState<'atendimentos' | 'agendamentos' | 'financeiro' | 'estoque' | 'internacoes'>('atendimentos');
  const [tipoAgendamento, setTipoAgendamento] = useState<TipoAgendamento | ''>('');
  const [isModalAgendamentosOpen, setIsModalAgendamentosOpen] = useState(false);
  const [dadosAgendamentos, setDadosAgendamentos] = useState<RelatorioAgendamentos | null>(null);

  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [tipoRelatorio, setTipoRelatorio] = useState<string>('geral');
  const [categoriaDespesaId, setCategoriaDespesaId] = useState('');
  const [centroCustoId, setCentroCustoId] = useState('');
  const [statusConta, setStatusConta] = useState<StatusContaPagar | ''>('');
  const [tipoBeneficiario, setTipoBeneficiario] = useState<TipoBeneficiario | ''>('');
  const [auxiliaresFinanceiros, setAuxiliaresFinanceiros] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });

  // IDs de Filtros Clinicos
  const [especialidadeId, setEspecialidadeId] = useState<string>('');
  const [profissionalId, setProfissionalId] = useState<string>('');
  const [conselhoId, setConselhoId] = useState<string>('');

  // ID de Filtro para Enfermaria
  const [enfermariaId, setEnfermariaId] = useState<string>('');

  // IDs de Filtros Estoque
  const [produtoId, setProdutoId] = useState<string>('');
  const [setorId, setSetorId] = useState<string>('');
  const [estoqueId, setEstoqueId] = useState<string>('');
  const [categoriaProdutoId, setCategoriaProdutoId] = useState<string>('');
  const [relatorioAtivo, setRelatorioAtivo] = useState<boolean>(true);
  const [tipoMovimentacao, setTipoMovimentacao] = useState<TipoMovimentacao | ''>('');

  // Filtro Específico para Internações
  const [statusInternacao, setStatusInternacao] = useState<StatusInternacao | ''>('');

  // Filtro Específico para Relatório por Paciente
  const [pacienteId, setPacienteId] = useState<string>('');
  const [pacientes, setPacientes] = useState<Paciente[]>([]);

  // Listas de Apoio Clínicas
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [conselhos, setConselhos] = useState<Conselho[]>([]);

  // Listas de Apoio: Setores de Internação
  const [enfermarias, setEnfermarias] = useState<Setor[]>([]);

  // Listas de Apoio Estoque
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [categoriasProduto, setCategoriasProduto] = useState<CategoriaProduto[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  // Controle de Modais Separados
  const [isModalAtendimentosOpen, setIsModalAtendimentosOpen] = useState(false);
  const [isModalFinanceiroOpen, setIsModalFinanceiroOpen] = useState(false);
  const [isModalDespesasOpen, setIsModalDespesasOpen] = useState(false);
  const [isModalEstoqueOpen, setIsModalEstoqueOpen] = useState(false);
  const [isModalSaldoEstoqueOpen, setIsModalSaldoEstoqueOpen] = useState(false);
  const [isModalGastoSetorOpen, setIsModalGastoSetorOpen] = useState(false);
  const [isModalInternacaoOpen, setIsModalInternacaoOpen] = useState(false);
  const [isModalPorPacienteOpen, setIsModalPorPacienteOpen] = useState(false);

  // Estados dos Dados
  const [dadosAtendimentos, setDadosAtendimentos] = useState<RelatorioAtendimentos | null>(null);
  const [dadosFinanceiro, setDadosFinanceiro] = useState<RelatorioFinanceiro | null>(null);
  const [dadosDespesas, setDadosDespesas] = useState<RelatorioDespesas | null>(null);
  const [dadosEstoque, setDadosEstoque] = useState<MovimentacaoEstoque[]>([]);
  const [dadosSaldoEstoque, setDadosSaldoEstoque] = useState<RelatorioEstoqueResponse | null>(null);
  const [dadosInternacao, setDadosInternacao] = useState<RelatorioInternacao | null>(null);
  const [dadosPorPaciente, setDadosPorPaciente] = useState<RelatorioPorPaciente | null>(null);

  const [nomeFiltroAplicado, setNomeFiltroAplicado] = useState<string>('');

  useEffect(() => {
    async function loadFiltrosClinicos() {
      try {
        const [resEspec, resProf, resConselho, resEnf, resFinanceiro] = await Promise.all([
          especialidadeService.listar(0, 100),
          profissionalService.listar(0, 100),
          conselhoService.listar(0, 100),
          setorService.lists(0, 100, undefined, true, { possui_leitos: true }),
          contaPagarService.auxiliaries().catch(() => ({ categorias: [], centros_custo: [] }))
        ]);
        setEspecialidades(resEspec.dados || []);
        setProfissionais(resProf.dados || []);
        setConselhos(resConselho.dados || []);
        setEnfermarias(resEnf.dados || resEnf);
        setAuxiliaresFinanceiros(resFinanceiro);
      } catch (error) {
        console.error('Erro ao carregar filtros clínicos', error);
      }
    }

    async function loadFiltrosEstoque() {
      try {
        const [resProd, resSetor, resEstoque, resPac, resCategorias] = await Promise.all([
          produtoService.lists(0, 500),
          setorService.lists(0, 100),
          estoqueService.lists(0, 100),
          pacienteService.listar(0, 1000),
          categoriaProdutoService.listar()
        ]);
        setProdutos(resProd.dados || []);
        setSetores(resSetor.dados || []);
        setEstoques(resEstoque.dados || []);
        setPacientes(resPac.dados || []);
        setCategoriasProduto(resCategorias || []);
      } catch (error) {
        console.error('Erro ao carregar filtros de estoque', error);
      }
    }

    if (hasPermission('relatorio:gerar') || hasPermission('relatorio:atendimento')) {
      loadFiltrosClinicos();
      loadFiltrosEstoque();
    }
  }, [permissions, hasPermission]);

  useEffect(() => {
    setTipoRelatorio('geral');
    setTipoAgendamento('');
    setEspecialidadeId('');
    setProfissionalId('');
    setConselhoId('');
    setEnfermariaId('');
    setProdutoId('');
    setSetorId('');
    setEstoqueId('');
    setCategoriaProdutoId('');
    setRelatorioAtivo(true);
    setTipoMovimentacao('');
    setStatusInternacao('');
    setPacienteId('');
    setCategoriaDespesaId('');
    setCentroCustoId('');
    setStatusConta('');
    setTipoBeneficiario('');
  }, [categoria]);

  const getNomeFiltro = () => {
    if (tipoRelatorio === 'especialidade' && especialidadeId) {
      const item = especialidades.find(e => e.id.toString() === especialidadeId);
      return `Especialidade: ${item?.nome || ''}`;
    }
    if (tipoRelatorio === 'profissional' && profissionalId) {
      const item = profissionais.find(p => p.id.toString() === profissionalId);
      return `Profissional: ${item?.nome || ''}`;
    }
    if (tipoRelatorio === 'conselho' && conselhoId) {
      const item = conselhos.find(c => c.id.toString() === conselhoId);
      return `Conselho: ${item?.nome || ''}`;
    }
    if (tipoRelatorio === 'faturamento_pendente') return 'Situação: faturamento pendente';
    if (tipoRelatorio === 'faturados') return 'Situação: faturados';
    if (tipoRelatorio === 'enfermaria' && enfermariaId) {
      const item = enfermarias.find(e => e.id.toString() === enfermariaId);
      return `Enfermaria: ${item?.nome || ''}`;
    }
    if (categoriaDespesaId) return `Categoria: ${auxiliaresFinanceiros.categorias.find(item => item.id.toString() === categoriaDespesaId)?.nome || ''}`;
    if (centroCustoId) return `Centro de custo: ${auxiliaresFinanceiros.centros_custo.find(item => item.id.toString() === centroCustoId)?.nome || ''}`;
    return 'Geral (Todos)';
  };

  const handleGerarRelatorio = async () => {
    if (tipoRelatorio !== 'saldo_atual' && (!dataInicio || !dataFim)) {
      toast.error('Informe a data inicial e final do período.');
      return;
    }
    if (tipoRelatorio !== 'saldo_atual' && (new Date(dataInicio) > new Date(dataFim))) {
      toast.error('A data inicial não pode ser maior que a data final.');
      return;
    }

    setIsLoading(true);
    setNomeFiltroAplicado(getNomeFiltro());

    try {
      if (categoria === 'agendamentos') {
        const dados = await relatorioService.buscarRelatorioAgendamentos({
          data_inicio: dataInicio,
          data_fim: dataFim,
          profissional_id: profissionalId || undefined,
          especialidade_id: especialidadeId || undefined,
          tipo: tipoAgendamento || undefined,
        });
        setDadosAgendamentos(dados);
        setIsModalAgendamentosOpen(true);
      } else if (categoria === 'atendimentos') {
        const e_id = tipoRelatorio === 'especialidade' && especialidadeId ? especialidadeId : undefined;
        const p_id = tipoRelatorio === 'profissional' && profissionalId ? profissionalId : undefined;
        const c_id = tipoRelatorio === 'conselho' && conselhoId ? conselhoId : undefined;

        const situacao = tipoRelatorio === 'faturamento_pendente' ? 'PENDENTE' : tipoRelatorio === 'faturados' ? 'FATURADO' : undefined;
        const dados = await relatorioService.buscarRelatorioAtendimentos(dataInicio, dataFim, e_id, p_id, c_id, situacao);
        setDadosAtendimentos(dados);
        setIsModalAtendimentosOpen(true);

      } else if (categoria === 'financeiro') {
        if (tipoRelatorio.startsWith('despesas_')) {
          const agrupamento = tipoRelatorio.replace('despesas_', '') as AgrupamentoDespesas;
          const dados = await relatorioService.obterDespesas({
            data_inicio: dataInicio,
            data_fim: dataFim,
            agrupamento,
            categoria_id: categoriaDespesaId || undefined,
            centro_custo_id: centroCustoId || undefined,
            status: statusConta || undefined,
            tipo_beneficiario: tipoBeneficiario || undefined,
          });
          setDadosDespesas(dados);
          setIsModalDespesasOpen(true);
          return;
        }
        const e_id = tipoRelatorio === 'especialidade' && especialidadeId ? especialidadeId : undefined;
        const p_id = tipoRelatorio === 'profissional' && profissionalId ? profissionalId : undefined;
        const c_id = tipoRelatorio === 'conselho' && conselhoId ? conselhoId : undefined;

        const dados = await relatorioService.obterFinanceiro(dataInicio, dataFim, e_id, p_id, c_id);
        setDadosFinanceiro(dados);
        setIsModalFinanceiroOpen(true);

      } else if (categoria === 'estoque') {
        if (tipoRelatorio === 'saldo_atual') {
          const dados = await relatorioService.obterRelatorioSaldoEstoque(
            categoriaProdutoId || undefined,
            estoqueId || undefined,
            relatorioAtivo
          );
          setDadosSaldoEstoque(dados);
          setIsModalSaldoEstoqueOpen(true);
        } else if (tipoRelatorio === 'por_paciente') {
          const dados = await relatorioService.obterRelatorioPorPaciente(
            dataInicio, dataFim,
            pacienteId || undefined,
            estoqueId || undefined
          );
          if (dados.quantidade_pacientes === 0) {
            toast.error('Nenhum registro encontrado para estes filtros no período.');
            setIsLoading(false);
            return;
          }
          setDadosPorPaciente(dados);
          setIsModalPorPacienteOpen(true);
        } else {
          const dados = await movimentacaoService.getForReport(
            tipoRelatorio === 'setor' && setorId ? Number(setorId) : undefined,
            tipoRelatorio === 'produto' && produtoId ? Number(produtoId) : undefined,
            tipoRelatorio === 'gasto_por_setor' ? undefined : (tipoMovimentacao || undefined),
            dataInicio, dataFim
          );

          if (dados.length === 0) {
            toast.error('Nenhuma movimentação encontrada para estes filtros.');
            setIsLoading(false);
            return;
          }

          setDadosEstoque(dados);
          if (tipoRelatorio === 'gasto_por_setor') {
            setIsModalGastoSetorOpen(true);
          } else {
            setIsModalEstoqueOpen(true);
          }
        }
      }
      else if (categoria === 'internacoes') {
        const enf_id = tipoRelatorio === 'enfermaria' && enfermariaId ? enfermariaId : undefined;
        const status = statusInternacao || undefined;

        const dados = await relatorioService.obterRelatorioInternacao(dataInicio, dataFim, enf_id, status);

        if (dados.total_internacoes === 0) {
          toast.error('Nenhuma internação encontrada para estes filtros no período.');
          setIsLoading(false);
          return;
        }

        setDadosInternacao({
          ...dados,
          periodo: { inicio: dataInicio, fim: dataFim }
        });
        setIsModalInternacaoOpen(true);
      }

    } catch (error) {
      toast.error('Erro ao gerar relatório.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    tipoAgendamento, setTipoAgendamento,
    isModalAgendamentosOpen, setIsModalAgendamentosOpen,
    dadosAgendamentos,
    categoria, setCategoria,
    dataInicio, setDataInicio,
    dataFim, setDataFim,
    tipoRelatorio, setTipoRelatorio,
    especialidadeId, setEspecialidadeId,
    profissionalId, setProfissionalId,
    conselhoId, setConselhoId,
    enfermariaId, setEnfermariaId,
    produtoId, setProdutoId,
    setorId, setSetorId,
    estoqueId, setEstoqueId,
    categoriaProdutoId, setCategoriaProdutoId,
    categoriasProduto,
    relatorioAtivo, setRelatorioAtivo,
    tipoMovimentacao, setTipoMovimentacao,
    statusInternacao, setStatusInternacao,
    pacienteId, setPacienteId,
    pacientes,
    especialidades,
    profissionais,
    conselhos,
    enfermarias,
    produtos,
    setores,
    estoques,
    isLoading,
    isModalAtendimentosOpen, setIsModalAtendimentosOpen,
    isModalFinanceiroOpen, setIsModalFinanceiroOpen,
    isModalDespesasOpen, setIsModalDespesasOpen,
    isModalEstoqueOpen, setIsModalEstoqueOpen,
    isModalSaldoEstoqueOpen, setIsModalSaldoEstoqueOpen,
    isModalGastoSetorOpen, setIsModalGastoSetorOpen,
    isModalInternacaoOpen, setIsModalInternacaoOpen,
    isModalPorPacienteOpen, setIsModalPorPacienteOpen,
    dadosAtendimentos,
    dadosFinanceiro,
    dadosDespesas,
    dadosEstoque,
    dadosSaldoEstoque,
    dadosInternacao,
    dadosPorPaciente,
    nomeFiltroAplicado,
    categoriaDespesaId, setCategoriaDespesaId,
    centroCustoId, setCentroCustoId,
    statusConta, setStatusConta,
    tipoBeneficiario, setTipoBeneficiario,
    auxiliaresFinanceiros,
    handleGerarRelatorio
  };
}
