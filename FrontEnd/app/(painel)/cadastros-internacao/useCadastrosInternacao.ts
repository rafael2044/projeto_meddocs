import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { admissaoService, OpcaoInternacao, TipoCadastroInternacao } from '@/services/admissaoService';
import { getApiErrorMessage } from '@/utils/apiError';

export function useCadastrosInternacao() {
  const [tipo, setTipo] = useState<TipoCadastroInternacao>('procedencia');
  const [opcoes, setOpcoes] = useState<OpcaoInternacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [opcaoEditando, setOpcaoEditando] = useState<OpcaoInternacao | null>(null);
  const [opcaoParaAlternarStatus, setOpcaoParaAlternarStatus] = useState<OpcaoInternacao | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  // Busca e filtro (aplicados localmente — a API retorna a lista completa)
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  useEffect(() => {
    carregarOpcoes();
  }, [tipo]);

  async function carregarOpcoes() {
    try {
      setLoading(true);
      const dados = await admissaoService.listar(tipo, true);
      setOpcoes(dados);
      setErro('');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as opções.'));
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
  };

  const alternarStatus = async () => {
    if (!opcaoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !opcaoParaAlternarStatus.ativo;
      await admissaoService.salvar(tipo, { nome: opcaoParaAlternarStatus.nome, ativo: novoStatus }, opcaoParaAlternarStatus.id);
      toast.success(`Opção ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setOpcaoParaAlternarStatus(null);
      await carregarOpcoes();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o status da opção.'));
      setOpcaoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    tipo, setTipo,
    opcoes,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    opcaoEditando, setOpcaoEditando,
    opcaoParaAlternarStatus, setOpcaoParaAlternarStatus,
    isAlterandoStatus,
    buscaInput, setBuscaInput,
    filtroAtivo, setFiltroAtivo,
    handleBusca,
    alternarStatus,
    carregarOpcoes
  };
}
