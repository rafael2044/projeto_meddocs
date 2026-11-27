import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardService } from '@/services/dashboardService';
import { DashboardData } from '@/types/core/dashboard';

export function useDashboard() {
  const { user, permissions } = useAuth();

  const nivel_acesso = user?.role_nome || 'Desconhecido';

  const canSeeAdminWidgets = permissions.includes('dashboard:admin');
  const canSeeRecepcaoWidgets = permissions.includes('dashboard:recepcao');
  const canSeeFilaAtendimento = permissions.includes('dashboard:atendimento');
  const canSeeFilaTriagem = permissions.includes('dashboard:triagem');

  const canSeeInternacaoWidgets = permissions.includes('dashboard:internacao');
  const canSeeEstoqueWidgets = permissions.includes('dashboard:estoque');
  const canSeeComercialWidgets = permissions.includes('dashboard:financeiro');

  const [estatisticas, setEstatisticas] = useState<DashboardData>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const carregarEstatisticas = async () => {
      try {
        setIsLoading(true);
        const promessas = [];

        if (canSeeAdminWidgets) promessas.push(dashboardService.obterStatsAdmin().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Admin:", e)));
        if (canSeeRecepcaoWidgets) promessas.push(dashboardService.obterStatsRecepcao().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Recepção:", e)));
        if (canSeeFilaAtendimento) promessas.push(dashboardService.obterStatsProfissional().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Profissional:", e)));
        if (canSeeFilaTriagem) promessas.push(dashboardService.obterStatsTriagem().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Triagem:", e)));

        if (canSeeInternacaoWidgets) promessas.push(dashboardService.obterStatsInternacao().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Internação:", e)));
        if (canSeeEstoqueWidgets) promessas.push(dashboardService.obterStatsEstoque().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Estoque:", e)));
        if (canSeeComercialWidgets) promessas.push(dashboardService.obterStatsComercial().then(d => setEstatisticas(prev => ({ ...prev, ...d }))).catch(e => console.error("Erro Comercial:", e)));

        await Promise.all(promessas);
      } catch (error) {
        console.error("Erro ao carregar os módulos do dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (user) carregarEstatisticas();
  }, [user, permissions, canSeeAdminWidgets, canSeeRecepcaoWidgets, canSeeFilaAtendimento, canSeeFilaTriagem, canSeeInternacaoWidgets, canSeeEstoqueWidgets, canSeeComercialWidgets]);

  const horaAtual = new Date().getHours();
  const saudacao = horaAtual < 12 ? 'Bom dia' : horaAtual < 18 ? 'Boa tarde' : 'Boa noite';

  const taxaOcupacao = estatisticas.total_leitos
    ? Math.round(((estatisticas.leitos_ocupados || 0) / estatisticas.total_leitos) * 100)
    : 0;

  return {
    user,
    nivel_acesso,
    canSeeAdminWidgets,
    canSeeRecepcaoWidgets,
    canSeeFilaAtendimento,
    canSeeFilaTriagem,
    canSeeInternacaoWidgets,
    canSeeEstoqueWidgets,
    canSeeComercialWidgets,
    estatisticas,
    saudacao,
    taxaOcupacao,
    isLoading
  };
}
