from apps.internacao.permissoes_altas import PERMISSOES_ALTAS, PERMISSOES_ALTAS_LEGADAS
from apps.internacao.permissoes_escalas import PERMISSOES_ESCALAS, PERMISSOES_ESCALAS_LEGADAS
import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import Conselho, Permission, Role, RolePermission
from apps.assistencial.models import CID, Exame, Procedimento
from apps.core.models import Configuracao
from apps.estoque.models import CategoriaProduto, FormaFarmaceutica, GrupoFarmacologico, TipoDosagem, UnidadeMedida, ViaAdministracao
from apps.financeiro.models import CategoriaDespesa, TipoMaterialNota
from apps.internacao.models import Monitorizacao, OpcaoInternacao, TipoDietaMedica, ensure_default_leito_catalogs


DEFAULT_ROLES = [
    ("ADMINISTRADOR", "Administrador do Sistema"),
    ("RECEPCIONISTA", "Equipe da Recepção"),
    ("MEDICO", "Médicos e Especialistas"),
    ("TEC_ENFERMAGEM", "Técnicos de Enfermagem"),
    ("ENFERMEIRO", "Enfermeiros e Enfermeiras"),
    ("FISIOTERAPEUTA", "Fisioterapeutas"),
    ("PSICOLOGO", "Psicólogos"),
    ("FARMACEUTICO", "Farmacêuticos"),
    ("NUTRICIONISTA", "Nutricionistas"),
    ("FONOAUDIOLOGO", "Fonoaudiólogos"),
    ("ALMOXARIFE", "Responsável pelo Almoxarifado/Estoque"),
]

# Permissões consolidadas de todas as migrations Alembic (0003 a 0057) + endpoints FastAPI
DEFAULT_PERMISSIONS = [
    # 0003 - Paciente
    ("paciente:pagina", "Acesso à página de pacientes"),
    ("paciente:criar", "Criar um novo paciente"),
    ("paciente:ler", "Visualizar dados de um paciente"),
    ("paciente:atualizar", "Editar dados de um paciente"),
    ("paciente:excluir", "Excluir um paciente"),
    # 0003 - Conselho
    ("conselho:pagina", "Acesso à página de conselhos profissionais"),
    ("conselho:criar", "Criar um conselho profissional"),
    ("conselho:ler", "Visualizar dados de um conselho"),
    ("conselho:atualizar", "Editar dados de um conselho"),
    ("conselho:excluir", "Excluir um conselho"),
    # 0003 - Especialidade
    ("especialidade:pagina", "Acesso à página de especialidades"),
    ("especialidade:criar", "Criar uma nova especialidade"),
    ("especialidade:ler", "Visualizar dados de uma especialidade"),
    ("especialidade:atualizar", "Editar dados de uma especialidade"),
    ("especialidade:excluir", "Excluir uma especialidade"),
    # 0003 - Profissional
    ("profissional:pagina", "Acesso à página de profissionais"),
    ("profissional:criar", "Criar um novo profissional"),
    ("profissional:ler", "Visualizar dados de um profissional"),
    ("profissional:atualizar", "Editar dados de um profissional"),
    ("profissional:excluir", "Excluir um profissional"),
    # 0003 - Atendimento
    ("atendimento:pagina", "Acesso à página de atendimentos"),
    ("atendimento:triagem:pagina", "Acesso à página de triagem"),
    ("atendimento:fila:pagina", "Acesso à fila de atendimento"),
    ("atendimento:ler", "Visualizar fila e dados de atendimento"),
    ("atendimento:criar", "Abrir um novo atendimento"),
    ("atendimento:atualizar", "Editar dados do atendimento"),
    ("atendimento:atualizar_status", "Mudar o status do atendimento"),
    ("atendimento:excluir", "Excluir um atendimento"),
    # 0003 - Agendamento
    ("agendamento:pagina", "Acesso à página de agendamentos"),
    ("agendamento:criar", "Criar um novo agendamento"),
    ("agendamento:ler", "Visualizar dados de um agendamento"),
    ("agendamento:atualizar", "Editar dados de um agendamento"),
    ("agendamento:excluir", "Excluir um agendamento"),
    ("agendamento:atualizar_status", "Mudar o status do agendamento"),
    ("agendamento:cancelar", "Cancelar um agendamento"),
    # 0003 - CID
    ("cid:pagina", "Acesso à página de CIDs"),
    ("cid:ler", "Visualizar dados de um CID"),
    ("cid:criar", "Criar um novo CID"),
    ("cid:atualizar", "Editar dados de um CID"),
    ("cid:excluir", "Excluir um CID"),
    # 0003 - Exame & Tipo Exame
    ("exame:pagina", "Acesso à página de exames"),
    ("exame:criar", "Criar um novo exame"),
    ("exame:ler", "Visualizar dados de um exame"),
    ("exame:atualizar", "Editar dados de um exame"),
    ("exame:excluir", "Excluir um exame"),
    ("tipo_exame:pagina", "Acesso à página de tipos de exame"),
    ("tipo_exame:criar", "Criar tipo de exame"),
    ("tipo_exame:ler", "Visualizar tipo de exame"),
    ("tipo_exame:atualizar", "Atualizar tipo de exame"),
    ("tipo_exame:excluir", "Excluir tipo de exame"),
    ("tipo_exame:deletar", "Deletar tipo de exame"),
    # 0003 - Procedimento
    ("procedimento:pagina", "Acesso à página de procedimentos"),
    ("procedimento:criar", "Criar um novo procedimento"),
    ("procedimento:ler", "Visualizar dados de um procedimento"),
    ("procedimento:atualizar", "Editar dados de um procedimento"),
    ("procedimento:excluir", "Excluir um procedimento"),
    # 0003 - Usuário
    ("usuario:pagina", "Acesso à página de usuários"),
    ("usuario:criar", "Criar um novo usuário"),
    ("usuario:ler", "Visualizar dados de um usuário"),
    ("usuario:atualizar", "Editar dados de um usuário"),
    ("usuario:excluir", "Excluir um usuário"),
    ("usuario:alterar_senha", "Alterar a própria senha"),
    # 0003 - Fornecedor
    ("fornecedor:pagina", "Acesso à página de fornecedores"),
    ("fornecedor:criar", "Criar um novo fornecedor"),
    ("fornecedor:ler", "Visualizar dados de um fornecedor"),
    ("fornecedor:atualizar", "Editar dados de um fornecedor"),
    ("fornecedor:excluir", "Excluir um fornecedor"),
    # 0003 - Setor
    ("setor:pagina", "Acesso à página de setores"),
    ("setor:criar", "Criar um novo setor"),
    ("setor:ler", "Visualizar dados de um setor"),
    ("setor:atualizar", "Editar dados de um setor"),
    ("setor:excluir", "Excluir um setor"),
    # 0003 - Produto
    ("produto:pagina", "Acesso à página de produtos"),
    ("produto:criar", "Criar um novo produto"),
    ("produto:ler", "Visualizar dados de um produto"),
    ("produto:atualizar", "Editar dados de um produto"),
    ("produto:excluir", "Excluir um produto"),
    # 0003 - Movimentação Estoque
    ("movimentacao_estoque:pagina", "Acesso à página de movimentação de estoque"),
    ("movimentacao_estoque:criar", "Criar uma nova movimentação de estoque"),
    ("movimentacao_estoque:ler", "Visualizar dados de movimentação de estoque"),
    ("movimentacao_estoque:atualizar", "Editar dados de movimentação de estoque"),
    ("movimentacao_estoque:excluir", "Excluir uma movimentação de estoque"),
    ("movimentacao_estoque:descartar", "Permite realizar o descarte de lotes vencidos ou avariados"),
    # 0003 - Pacote & Pacote Paciente
    ("pacote:pagina", "Acesso à página de pacotes"),
    ("pacote:criar", "Criar um novo pacote"),
    ("pacote:ler", "Visualizar dados de um pacote"),
    ("pacote:atualizar", "Editar dados de um pacote"),
    ("pacote:excluir", "Excluir um pacote"),
    ("pacote_paciente:pagina", "Acesso à página de pacotes de pacientes"),
    ("pacote_paciente:criar", "Criar vínculo de pacote com paciente"),
    ("pacote_paciente:ler", "Visualizar pacotes de pacientes"),
    ("pacote_paciente:atualizar", "Editar pacote do paciente"),
    ("pacote_paciente:desativar", "Desativar pacote do paciente"),
    # 0003 - Leito & Internação
    ("leito:pagina", "Acesso à página de leitos"),
    ("leito:criar", "Criar um novo leito"),
    ("leito:ler", "Visualizar dados de um leito"),
    ("leito:atualizar", "Editar dados de um leito"),
    ("leito:excluir", "Excluir um leito"),
    ("internacao:pagina", "Acesso à página de internações"),
    ("internacao:criar", "Criar uma nova internação"),
    ("internacao:ler", "Visualizar dados de uma internação"),
    ("internacao:atualizar", "Editar dados de uma internação"),
    # 0003 - Relatório
    ("relatorio:pagina", "Acesso à página de relatórios"),
    ("relatorio:gerar", "Gerar relatórios"),
    ("relatorio:financeiro", "Gerar relatório financeiro"),
    ("relatorio:atendimento", "Gerar relatório de atendimento"),
    ("relatorio:estoque", "Gerar relatório de estoque"),
    ("relatorio:internacao", "Gerar relatório de internação"),
    # 0003 - Permissão & Role
    ("permissao:pagina", "Acesso à página de permissões"),
    ("permissao:ler", "Visualizar permissões"),
    ("permissao:criar", "Criar uma nova permissão"),
    ("permissao:atualizar", "Editar uma permissão"),
    ("permissao:excluir", "Excluir uma permissão"),
    ("role:pagina", "Acesso à página de perfis (roles)"),
    ("role:ler", "Visualizar roles"),
    ("role:criar", "Criar um novo role"),
    ("role:atualizar", "Editar um role"),
    ("role:excluir", "Excluir um role"),
    # 0003 - Dashboard
    ("dashboard:pagina", "Acesso à página de dashboard"),
    ("dashboard:admin", "Acesso ao dashboard de admin"),
    ("dashboard:recepcao", "Acesso ao dashboard de recepção"),
    ("dashboard:atendimento", "Acesso ao dashboard de atendimento"),
    ("dashboard:triagem", "Acesso ao dashboard de triagem"),
    ("dashboard:estoque", "Acesso ao dashboard de estoque"),
    ("dashboard:financeiro", "Acesso ao dashboard financeiro"),
    ("dashboard:internacao", "Acesso ao dashboard de internação"),
    ("dashboard:pagina_geral", "Acesso à página de dashboard geral"),
    # 0003 - Estoque
    ("estoque:pagina", "Acesso à página de estoque"),
    ("estoque:criar", "Criar um novo estoque"),
    ("estoque:ler", "Visualizar dados de um estoque"),
    ("estoque:atualizar", "Editar dados de um estoque"),
    ("estoque:excluir", "Excluir um estoque"),
    # 0003 - Evolução & Modelo Evolução
    ("evolucao:pagina", "Acesso à página de evoluções"),
    ("evolucao:ler", "Ler evoluções clínicas"),
    ("evolucao:criar", "Criar evoluções clínicas"),
    ("evolucao:atualizar", "Editar evoluções clínicas"),
    ("evolucao:excluir", "Deletar evoluções clínicas"),
    ("modelo_evolucao:pagina", "Acesso à página de modelos de evolução"),
    ("modelo_evolucao:ler", "Ler modelos de evolução"),
    ("modelo_evolucao:criar", "Criar modelos de evolução"),
    ("modelo_evolucao:atualizar", "Editar modelos de evolução"),
    ("modelo_evolucao:excluir", "Deletar modelos de evolução"),
    ("modelo_evolucao:deletar", "Deletar modelos de evolução (alias)"),
    # 0003 - Grupo Farmacológico, Pedidos Estoque, Lote, Saldo Estoque
    ("grupo_farmacologico:pagina", "Acesso à página de grupos farmacológicos"),
    ("grupo_farmacologico:criar", "Criar novo grupo farmacológico"),
    ("grupo_farmacologico:ler", "Visualizar grupos farmacológicos"),
    ("grupo_farmacologico:atualizar", "Editar grupo farmacológico"),
    ("grupo_farmacologico:excluir", "Excluir grupo farmacológico"),
    ("pedido_estoque:pagina", "Acesso à página de pedidos"),
    ("pedido_estoque:criar", "Criar novo pedido"),
    ("pedido_estoque:ler", "Visualizar pedidos"),
    ("pedido_estoque:validar", "Validar pedidos"),
    ("pedido_estoque:finalizar", "Finalizar pedidos"),
    ("pedido_estoque:devolver", "Registrar devolução de pedidos de estoque"),
    ("pedido_estoque:cancelar", "Cancelar pedidos"),
    ("lote:pagina", "Acesso à página de lotes"),
    ("lote:criar", "Criar um novo lote"),
    ("lote:ler", "Visualizar dados de um lote"),
    ("lote:atualizar", "Editar dados de um lote"),
    ("lote:excluir", "Excluir um lote"),
    ("saldo_estoque:pagina", "Acesso à página de saldo de estoque"),
    ("saldo_estoque:criar", "Criar um novo saldo de estoque"),
    ("saldo_estoque:ler", "Visualizar dados de saldo de estoque"),
    ("saldo_estoque:atualizar", "Editar dados de saldo de estoque"),
    ("saldo_estoque:excluir", "Excluir um saldo de estoque"),
    # 0003 - Tipo Dosagem, Via Administração, Monitorização, Inalador, Prescrição, Modelo Prescrição
    ("tipo_dosagem:pagina", "Acesso à página de tipos de dosagem"),
    ("tipo_dosagem:criar", "Criar um novo tipo de dosagem"),
    ("tipo_dosagem:ler", "Visualizar dados de um tipo de dosagem"),
    ("tipo_dosagem:atualizar", "Editar dados de um tipo de dosagem"),
    ("tipo_dosagem:excluir", "Excluir um tipo de dosagem"),
    ("via_administracao:pagina", "Acesso à página de vias de administração"),
    ("via_administracao:criar", "Criar uma nova via de administração"),
    ("via_administracao:ler", "Visualizar dados de uma via de administração"),
    ("via_administracao:atualizar", "Editar dados de uma via de administração"),
    ("via_administracao:excluir", "Excluir uma via de administração"),
    ("monitorizacao:pagina", "Acesso à página de monitorizações"),
    ("monitorizacao:criar", "Criar uma nova monitorização"),
    ("monitorizacao:ler", "Visualizar dados de uma monitorização"),
    ("monitorizacao:atualizar", "Editar dados de uma monitorização"),
    ("monitorizacao:excluir", "Excluir uma monitorização"),
    ("inalador:pagina", "Acesso à página de inaladores"),
    ("inalador:criar", "Criar um novo inalador"),
    ("inalador:ler", "Visualizar dados de um inalador"),
    ("inalador:atualizar", "Editar dados de um inalador"),
    ("inalador:excluir", "Excluir um inalador"),
    ("prescricao:pagina", "Acesso à página de prescrições"),
    ("prescricao:criar", "Criar uma nova prescrição"),
    ("prescricao:ler", "Visualizar dados de uma prescrição"),
    ("prescricao:atualizar", "Editar dados de uma prescrição"),
    ("prescricao:excluir", "Excluir uma prescrição"),
    ("modelo_prescricao:pagina", "Acesso à página de modelos de prescrição"),
    ("modelo_prescricao:ler", "Ler modelos de prescrição"),
    ("modelo_prescricao:criar", "Criar modelos de prescrição"),
    ("modelo_prescricao:atualizar", "Editar modelos de prescrição"),
    ("modelo_prescricao:excluir", "Deletar modelos de prescrição"),
    # 0003 - Banco de Sangue
    ("banco_sangue:pagina", "Acesso à página do Banco de Sangue"),
    ("banco_sangue:bolsa:criar", "Registrar entrada de novas bolsas de sangue"),
    ("banco_sangue:bolsa:ler", "Visualizar bolsas de sangue e estoque"),
    ("banco_sangue:bolsa:movimentar", "Registrar saída, descarte ou reserva de bolsas"),
    ("banco_sangue:pedido:criar", "Criar novos pedidos de bolsas de sangue"),
    ("banco_sangue:pedido:ler", "Visualizar pedidos de bolsas de sangue"),
    ("banco_sangue:pedido:atualizar", "Atualizar status de pedidos de bolsas"),
    ("banco_sangue:hemocomponente:pagina", "Acesso à página de hemocomponentes"),
    ("banco_sangue:hemocomponente:criar", "Criar um novo hemocomponente"),
    ("banco_sangue:hemocomponente:ler", "Visualizar dados de um hemocomponente"),
    ("banco_sangue:hemocomponente:atualizar", "Editar dados de um hemocomponente"),
    ("banco_sangue:hemocomponente:excluir", "Excluir um hemocomponente"),
    # 0003 - Auditoria, Inter-Consulta (incl. 0057), Ficha Exame & Laudo
    ("auditoria:ler", "Visualizar logs de auditoria do sistema"),
    ("inter_consulta:listar", "Listar inter-consultas"),
    ("inter_consulta:visualizar", "Visualizar detalhes de inter-consulta"),
    ("inter_consulta:criar", "Solicitar interconsulta para paciente internado"),
    ("inter_consulta:parecer", "Registrar parecer em inter-consulta"),
    ("inter_consulta:editar", "Editar status de inter-consulta"),
    ("ficha_exame:pagina", "Acesso à página de fichas de exame"),
    ("ficha_exame:criar", "Criar ficha de exame"),
    ("ficha_exame:ler", "Visualizar ficha de exame"),
    ("ficha_exame:atualizar", "Atualizar ficha de exame"),
    ("ficha_exame:excluir", "Excluir ficha de exame ou modelo de laudo"),
    ("ficha_exame:status", "Alterar status da ficha de exame"),
    ("ficha_exame:cancelar", "Cancelar ficha de exame"),
    ("laudo:criar", "Emitir laudo de exame"),
    ("laudo:ler", "Visualizar laudo de exame"),
    ("laudo:atualizar", "Editar laudo de exame"),
    ("laudo:excluir", "Excluir laudo de exame"),
    # 0005 - Guichê e Fila de Senhas
    ("guiche:criar", "Criar um novo guichê"),
    ("guiche:ler", "Visualizar guichês"),
    ("guiche:atualizar", "Editar dados de um guichê"),
    ("guiche:excluir", "Excluir um guichê"),
    ("fila:criar", "Gerar nova senha na fila"),
    ("fila:ler", "Visualizar senhas da fila"),
    ("fila:chamar", "Chamar uma senha da fila"),
    ("fila:cancelar", "Cancelar uma senha da fila"),
    ("fila:resetar", "Resetar todas as senhas do dia"),
    # 0006 - Configurações
    ("configuracao:pagina", "Acesso à página de configurações do sistema"),
    ("configuracao:ler", "Visualizar configurações do sistema"),
    ("configuracao:atualizar", "Atualizar configurações do sistema"),
    ("configuracao:testar", "Testar envio de email/WhatsApp"),
    # 0012 - Notas Fiscais e Boletos
    ("nota_fiscal:pagina", "Acessar página de notas fiscais"),
    ("nota_fiscal:ler", "Consultar notas fiscais"),
    ("nota_fiscal:criar", "Cadastrar notas fiscais"),
    ("nota_fiscal:atualizar", "Atualizar notas fiscais e anexos"),
    ("nota_fiscal:excluir", "Excluir notas fiscais"),
    ("boleto:pagina", "Acessar página de boletos"),
    ("boleto:ler", "Consultar boletos"),
    ("boleto:criar", "Cadastrar boletos"),
    ("boleto:atualizar", "Atualizar boletos e anexos"),
    ("boleto:excluir", "Excluir boletos"),
    # 0014 & 0019 - Contas a Pagar
    ("conta_pagar:pagina", "Acessar contas a pagar"),
    ("conta_pagar:ler", "Consultar contas a pagar"),
    ("conta_pagar:criar", "Cadastrar contas a pagar"),
    ("conta_pagar:atualizar", "Atualizar contas a pagar"),
    ("conta_pagar:pagar", "Registrar pagamentos"),
    ("conta_pagar:cancelar", "Cancelar contas a pagar"),
    ("conta_pagar:estornar", "Estornar e corrigir pagamentos"),
    # 0020 - Beneficiários Financeiros
    ("beneficiario_financeiro:ler", "Consultar beneficiários financeiros"),
    ("beneficiario_financeiro:criar", "Cadastrar beneficiários financeiros"),
    ("beneficiario_financeiro:atualizar", "Atualizar beneficiários financeiros"),
    # 0022 - Faturamento
    ("faturamento:pagina", "Acessar o módulo de faturamento"),
    ("faturamento:ler", "Consultar fichas de faturamento"),
    ("faturamento:finalizar", "Finalizar o faturamento de atendimentos"),
    ("faturamento:configurar", "Configurar valores dos procedimentos"),
    # 0028 - Categorias de Produto e Medicamentos
    ("categoria_produto:pagina", "Acessar página de categorias de produto"),
    ("categoria_produto:criar", "Cadastrar categorias de produto"),
    ("categoria_produto:ler", "Consultar categorias de produto"),
    ("categoria_produto:atualizar", "Atualizar categorias de produto"),
    ("categoria_produto:excluir", "Excluir categorias de produto"),
    ("medicamento:pagina", "Acessar página de medicamentos"),
    ("medicamento:criar", "Cadastrar medicamentos"),
    ("medicamento:ler", "Consultar medicamentos"),
    ("medicamento:atualizar", "Atualizar medicamentos"),
    ("medicamento:excluir", "Excluir medicamentos"),
    # 0029 - Unidades de Medida
    ("unidade_medida:pagina", "Acessar página de unidades de medida"),
    ("unidade_medida:criar", "Cadastrar unidades de medida"),
    ("unidade_medida:ler", "Consultar unidades de medida"),
    ("unidade_medida:atualizar", "Atualizar unidades de medida"),
    ("unidade_medida:excluir", "Excluir unidades de medida"),
    # 0033 - Dispensação
    ("dispensacao:pagina", "Acessar a dispensação e visualizar pedidos de prescrição"),
    ("dispensacao:validar", "Validar itens de dispensação"),
    ("dispensacao:finalizar", "Dispensar medicamentos e dar baixa no estoque"),
    ("dispensacao:devolver", "Registrar devolução de medicamentos dispensados ao estoque"),
    ("dispensacao:cancelar", "Cancelar pedidos de dispensação"),
    # 0035 & 0036 - Dietas
    ("dieta:gerenciar", "Gerenciar fichas nutricionais e tipos de dieta"),
    # 0046 & 0052 - Sinais Vitais
    ("sinal_vital:pagina", "Acessar o modal de sinais vitais"),
    ("sinal_vital:ler", "Consultar sinais vitais da internação"),
    ("sinal_vital:criar", "Registrar sinais vitais da internação"),
    # 0047, 0048 & 0052 - Balanço Hídrico
    ("balanco_hidrico:pagina", "Acessar o modal de balanço hídrico"),
    ("balanco_hidrico:ler", "Consultar o balanço hídrico da internação"),
    ("balanco_hidrico:criar", "Registrar o balanço hídrico da internação"),
    ("item_balanco:gerenciar", "Cadastrar e editar itens de balanço hídrico"),
    # 0049 & 0051 - Escalas Assistenciais
    # 0054 - Catálogos de Leito e Quartos
    ("tipo_leito:pagina", "Acessar o cadastro de tipos de leito"),
    ("tipo_leito:ler", "Consultar tipos de leito"),
    ("tipo_leito:criar", "Cadastrar tipos de leito"),
    ("tipo_leito:atualizar", "Editar tipos de leito"),
    ("tipo_leito:excluir", "Excluir tipos de leito"),
    ("status_leito:pagina", "Acessar o cadastro de status de leito"),
    ("status_leito:ler", "Consultar status de leito"),
    ("status_leito:criar", "Cadastrar status de leito"),
    ("status_leito:atualizar", "Editar status de leito"),
    ("status_leito:excluir", "Excluir status de leito"),
    ("atributo_leito:pagina", "Acessar o cadastro de atributos de leito"),
    ("atributo_leito:ler", "Consultar atributos de leito"),
    ("atributo_leito:criar", "Cadastrar atributos de leito"),
    ("atributo_leito:atualizar", "Editar atributos de leito"),
    ("atributo_leito:excluir", "Excluir atributos de leito"),
    ("quarto:pagina", "Acessar o cadastro de quartos"),
    ("quarto:ler", "Consultar quartos"),
    ("quarto:criar", "Cadastrar quartos"),
    ("quarto:atualizar", "Editar quartos"),
    ("quarto:excluir", "Excluir quartos"),
    # 0055 - Acompanhantes
    ("acompanhante:pagina", "Acessar o gerenciamento de acompanhantes"),
    ("acompanhante:ler", "Consultar o histórico de acompanhantes"),
    ("acompanhante:criar", "Registrar entrada e troca de acompanhante"),
    ("acompanhante:registrar_saida", "Registrar saída de acompanhante"),
    # Permissões granulares (separação de ações sensíveis)
    ("role:gerenciar_permissoes", "Gerenciar permissões vinculadas a cargos"),
    ("usuario:gerenciar_permissoes", "Gerenciar permissões diretas de usuários"),
    ("usuario:resetar_senha", "Resetar senha de outros usuários"),
    ("sala_atendimento:ler", "Visualizar salas e consultórios"),
    ("sala_atendimento:criar", "Criar salas e consultórios"),
    ("sala_atendimento:atualizar", "Editar salas e consultórios"),
    ("sala_atendimento:excluir", "Excluir salas e consultórios"),
    ("modelo_laudo:ler", "Visualizar modelos de laudo"),
    ("modelo_laudo:criar", "Criar modelos de laudo"),
    ("modelo_laudo:atualizar", "Editar modelos de laudo"),
    ("modelo_laudo:excluir", "Excluir modelos de laudo"),
    ("internacao:transferir", "Transferir paciente de leito ou setor"),
    ("prescricao:cancelar", "Cancelar prescrições ou itens de prescrição"),
    ("prescricao:suspender_tratamento", "Suspender tratamento antimicrobiano"),
    ("laudo_aih:cancelar", "Cancelar laudo de AIH"),
    ("inter_consulta:cancelar", "Cancelar interconsulta"),
    ("banco_sangue:bolsa:descartar", "Descartar bolsas de sangue"),
    ("banco_sangue:pedido:atender", "Atender pedidos de bolsa de sangue"),
    ("banco_sangue:pedido:cancelar", "Cancelar pedidos de bolsa de sangue"),
    ("nota_fiscal:cancelar", "Cancelar notas fiscais"),
    ("boleto:cancelar", "Cancelar boletos"),
    ("conta_pagar:gerenciar_recorrencias", "Gerenciar recorrências de contas a pagar"),
    ("conta_pagar:gerenciar_contratos", "Gerenciar contratos profissionais e apurações"),
    ("movimentacao_estoque:devolver", "Registrar devoluções de estoque"),
    ("configuracao:notificacoes", "Configurar credenciais de notificações"),
]

DEFAULT_PERMISSIONS += PERMISSOES_ESCALAS + PERMISSOES_ALTAS
DEFAULT_PERMISSIONS += [("resumo_enfermagem:pagina", "Acessar o menu Resumo da Enfermagem")]

OBSOLETE_PERMISSIONS = [
    "banco_sangue:gerenciar",
    "banco_sangue:visualizar",
    "beneficiario_financeiro:pagina",
    "dieta:pagina",
    "dietas:criar",
    "dietas:editar",
    "dietas:excluir",
    "dietas:visualizar",
    "enfermarias:criar",
    "enfermarias:editar",
    "enfermarias:excluir",
    "enfermarias:visualizar",
    "evolucoes:criar",
    "evolucoes:visualizar",
    "inaladores:criar",
    "inaladores:editar",
    "inaladores:excluir",
    "inaladores:visualizar",
    "inter_consultas:criar",
    "inter_consultas:responder",
    "inter_consultas:visualizar",
    "internacoes:criar",
    "internacoes:editar",
    "internacoes:visualizar",
    "leitos:criar",
    "leitos:editar",
    "leitos:excluir",
    "leitos:visualizar",
    "modelos_evolucao:criar",
    "modelos_evolucao:editar",
    "modelos_evolucao:excluir",
    "modelos_evolucao:visualizar",
    "modelos_prescricao:criar",
    "modelos_prescricao:editar",
    "modelos_prescricao:excluir",
    "modelos_prescricao:visualizar",
    "monitorizacoes:criar",
    "monitorizacoes:editar",
    "monitorizacoes:excluir",
    "monitorizacoes:visualizar",
    "prescricoes:criar",
    "prescricoes:editar",
    "prescricoes:visualizar",
]

ROLE_DEFAULT_PERMISSIONS = {
    "RECEPCIONISTA": [
        "paciente:pagina", "paciente:criar", "paciente:ler", "paciente:atualizar",
        "conselho:ler", "especialidade:ler", "profissional:ler",
        "atendimento:pagina", "atendimento:ler", "atendimento:criar", "atendimento:atualizar",
        "agendamento:pagina", "agendamento:criar", "agendamento:ler", "agendamento:atualizar", "agendamento:atualizar_status", "agendamento:cancelar",
        "cid:ler", "exame:ler", "procedimento:ler", "produto:ler", "pacote:pagina", "pacote:ler",
        "pacote_paciente:pagina", "pacote_paciente:criar", "pacote_paciente:ler", "pacote_paciente:atualizar", "pacote_paciente:desativar",
        "setor:ler", "leito:ler", "internacao:pagina", "internacao:criar", "internacao:ler", "internacao:atualizar",
        "dashboard:pagina", "dashboard:recepcao", "dashboard:pagina_geral",
        "estoque:ler", "pedido_estoque:pagina", "pedido_estoque:criar", "pedido_estoque:ler",
        "lote:ler", "saldo_estoque:ler", "tipo_dosagem:pagina", "tipo_dosagem:criar", "tipo_dosagem:ler", "tipo_dosagem:atualizar",
        "via_administracao:pagina", "via_administracao:criar", "via_administracao:ler", "via_administracao:atualizar",
        "monitorizacao:pagina", "monitorizacao:criar", "monitorizacao:ler", "monitorizacao:atualizar",
        "inalador:pagina", "inalador:criar", "inalador:ler", "inalador:atualizar",
        "ficha_exame:pagina", "ficha_exame:criar", "ficha_exame:ler", "laudo:ler",
        "guiche:ler", "fila:criar", "fila:ler", "fila:chamar", "fila:cancelar", "fila:resetar",
        "usuario:alterar_senha",
    ],
    "MEDICO": [
        "paciente:ler", "conselho:ler", "especialidade:ler", "profissional:ler",
        "atendimento:pagina", "atendimento:fila:pagina", "atendimento:ler", "atendimento:atualizar", "atendimento:atualizar_status",
        "agendamento:ler", "cid:ler", "exame:ler", "procedimento:ler", "produto:ler",
        "pacote:ler", "pacote_paciente:ler",
        "setor:ler", "leito:ler",
        "internacao:pagina", "internacao:ler", "internacao:atualizar",
        "dashboard:pagina", "dashboard:atendimento",
        "estoque:ler",
        "evolucao:pagina", "evolucao:ler", "evolucao:criar", "evolucao:atualizar", "evolucao:excluir",
        "modelo_evolucao:ler", "grupo_farmacologico:ler",
        "pedido_estoque:criar", "pedido_estoque:ler",
        "lote:ler", "saldo_estoque:ler",
        "tipo_dosagem:ler", "via_administracao:ler", "monitorizacao:ler", "inalador:ler",
        "prescricao:pagina", "prescricao:criar", "prescricao:ler", "prescricao:atualizar",
        "inter_consulta:listar", "inter_consulta:visualizar", "inter_consulta:criar", "inter_consulta:parecer", "inter_consulta:editar",
        "banco_sangue:pagina", "banco_sangue:pedido:criar", "banco_sangue:pedido:ler",
        "ficha_exame:pagina", "ficha_exame:criar", "ficha_exame:ler", "ficha_exame:atualizar", "ficha_exame:status",
        "laudo:criar", "laudo:ler", "laudo:atualizar", "laudo:excluir",
        "fila:ler",
        "usuario:alterar_senha",
        "modelo_prescricao:ler", "modelo_prescricao:criar",
    ],
    "TEC_ENFERMAGEM": [
        "paciente:ler", "conselho:ler", "especialidade:ler", "profissional:ler",
        "atendimento:pagina", "atendimento:triagem:pagina", "atendimento:ler", "atendimento:atualizar", "atendimento:atualizar_status",
        "agendamento:ler", "cid:ler", "exame:ler", "procedimento:ler", "produto:ler",
        "pacote:ler", "pacote_paciente:ler",
        "setor:ler",
        "leito:pagina", "leito:criar", "leito:ler", "leito:atualizar",
        "internacao:pagina", "internacao:criar", "internacao:ler", "internacao:atualizar",
        "dashboard:pagina", "dashboard:triagem",
        "estoque:ler",
        "evolucao:pagina", "evolucao:ler", "evolucao:criar",
        "modelo_evolucao:ler", "grupo_farmacologico:ler",
        "pedido_estoque:pagina", "pedido_estoque:criar", "pedido_estoque:ler",
        "lote:ler", "saldo_estoque:ler",
        "tipo_dosagem:ler", "via_administracao:ler", "monitorizacao:ler", "inalador:ler", "prescricao:pagina", "prescricao:ler",
        "fila:ler",
        "usuario:alterar_senha",
    ],
    "ENFERMEIRO": [
        "paciente:ler", "conselho:ler", "especialidade:ler", "profissional:ler",
        "atendimento:pagina", "atendimento:triagem:pagina", "atendimento:ler", "atendimento:atualizar", "atendimento:atualizar_status",
        "agendamento:ler", "cid:ler", "exame:ler", "procedimento:ler", "produto:ler",
        "pacote:ler", "pacote_paciente:ler",
        "setor:ler",
        "leito:pagina", "leito:criar", "leito:ler", "leito:atualizar",
        "internacao:pagina", "internacao:criar", "internacao:ler", "internacao:atualizar",
        "dashboard:pagina", "dashboard:triagem",
        "estoque:ler",
        "evolucao:pagina", "evolucao:ler", "evolucao:criar",
        "modelo_evolucao:ler", "grupo_farmacologico:ler",
        "pedido_estoque:pagina", "pedido_estoque:criar", "pedido_estoque:ler",
        "lote:ler", "saldo_estoque:ler",
        "tipo_dosagem:ler", "via_administracao:ler", "monitorizacao:ler", "inalador:ler", "prescricao:pagina", "prescricao:ler",
        "banco_sangue:pagina", "banco_sangue:pedido:criar", "banco_sangue:pedido:ler",
        "fila:ler",
        "usuario:alterar_senha",
    ],
    "ALMOXARIFE": [
        "fornecedor:pagina", "fornecedor:criar", "fornecedor:ler", "fornecedor:atualizar",
        "setor:pagina", "setor:criar", "setor:ler", "setor:atualizar",
        "produto:pagina", "produto:criar", "produto:ler", "produto:atualizar",
        "movimentacao_estoque:pagina", "movimentacao_estoque:criar", "movimentacao_estoque:ler", "movimentacao_estoque:atualizar",
        "dashboard:pagina", "dashboard:estoque", "dashboard:pagina_geral",
        "estoque:pagina", "estoque:criar", "estoque:ler", "estoque:atualizar",
        "grupo_farmacologico:pagina", "grupo_farmacologico:criar", "grupo_farmacologico:ler", "grupo_farmacologico:atualizar",
        "pedido_estoque:pagina", "pedido_estoque:ler", "pedido_estoque:validar", "pedido_estoque:finalizar", "pedido_estoque:devolver", "pedido_estoque:cancelar",
        "lote:pagina", "lote:criar", "lote:ler", "lote:atualizar",
        "saldo_estoque:pagina", "saldo_estoque:criar", "saldo_estoque:ler", "saldo_estoque:atualizar",
        "tipo_dosagem:pagina", "tipo_dosagem:criar", "tipo_dosagem:ler", "tipo_dosagem:atualizar",
        "via_administracao:pagina", "via_administracao:criar", "via_administracao:ler", "via_administracao:atualizar",
        "monitorizacao:pagina", "monitorizacao:criar", "monitorizacao:ler", "monitorizacao:atualizar",
        "inalador:pagina", "inalador:criar", "inalador:ler", "inalador:atualizar",
        "unidade_medida:pagina", "unidade_medida:criar", "unidade_medida:ler", "unidade_medida:atualizar", "unidade_medida:excluir",
        "prescricao:pagina", "prescricao:ler",
        "usuario:alterar_senha",
    ],
}

for _health_role in ("FISIOTERAPEUTA", "PSICOLOGO", "FARMACEUTICO", "NUTRICIONISTA", "FONOAUDIOLOGO"):
    ROLE_DEFAULT_PERMISSIONS[_health_role] = list(ROLE_DEFAULT_PERMISSIONS["MEDICO"])


class Command(BaseCommand):
    help = "Importa dados iniciais médicos, configurações, catálogos e todas as permissões/roles (equivalente às migrations Alembic 0002-0057)."

    def handle(self, *args, **options):
        with transaction.atomic():
            # 1. Roles e Permissões
            roles_map = {}
            for nome, desc in DEFAULT_ROLES:
                role, _ = Role.objects.update_or_create(nome=nome, defaults={"descricao": desc})
                roles_map[nome] = role

            # Remover permissões legadas/pluralizadas obsoletas
            Permission.objects.filter(nome__in=OBSOLETE_PERMISSIONS).delete()

            Permission.objects.filter(nome__in=PERMISSOES_ESCALAS_LEGADAS + PERMISSOES_ALTAS_LEGADAS).update(ativo=False)

            perms_by_name = {}
            for nome, desc in DEFAULT_PERMISSIONS:
                perm, _ = Permission.objects.update_or_create(nome=nome, defaults={"descricao": desc})
                perms_by_name[nome] = perm

            # ADMINISTRADOR recebe 100% das permissões
            admin_role = roles_map["ADMINISTRADOR"]
            existing_admin_perms = set(
                RolePermission.objects.filter(role=admin_role).values_list("permission_id", flat=True)
            )
            novos_admin = [
                RolePermission(role=admin_role, permission=p)
                for p in perms_by_name.values()
                if p.id not in existing_admin_perms
            ]
            if novos_admin:
                RolePermission.objects.bulk_create(novos_admin)

            # Demais Roles
            for role_name, perm_names in ROLE_DEFAULT_PERMISSIONS.items():
                role = roles_map[role_name]
                existing = set(
                    RolePermission.objects.filter(role=role).values_list("permission_id", flat=True)
                )
                novos = [
                    RolePermission(role=role, permission=perms_by_name[pn])
                    for pn in perm_names
                    if pn in perms_by_name and perms_by_name[pn].id not in existing
                ]
                if novos:
                    RolePermission.objects.bulk_create(novos, ignore_conflicts=True)

            # 2. Configurações padrão (0006, 0007, 0009, 0010, 0027)
            default_configs = [
                ("email_enabled", "false", "Habilitar envio de emails (true/false)"),
                ("email_host", "", "Servidor SMTP (ex: smtp.gmail.com)"),
                ("email_port", "587", "Porta SMTP (587 para TLS)"),
                ("email_username", "", "Usuário de autenticação SMTP"),
                ("email_from", "", "Email remetente"),
                ("email_from_name", "CBI MedDocs", "Nome do remetente"),
                ("whatsapp_enabled", "false", "Habilitar envio de WhatsApp via Evolution API"),
                ("triagem_obrigatoria", "true", "Define se a triagem é obrigatória antes do atendimento (true/false)"),
                ("checkin_obrigatorio", "true", "Exigir check-in antes da abertura de fichas agendadas de atendimento e exame (true/false)"),
                ("clinica_tipo_estabelecimento", "", "Tipo de estabelecimento da unidade"),
                ("clinica_tipo_gestao", "", "Tipo de gestão da unidade"),
            ]
            for chave, valor, descricao in default_configs:
                Configuracao.objects.get_or_create(
                    chave=chave,
                    defaults={"valor": valor, "descricao": descricao},
                )

            # 3. Catálogos padrão de Leito (0053), Financeiro (0014, 0015), Estoque (0028, 0029), Nutrição (0036)
            ensure_default_leito_catalogs()

            for nome in (
                "Medicamentos",
                "Materiais hospitalares",
                "Serviços médicos",
                "Serviços terceirizados",
                "Folha de pagamento",
                "Impostos e taxas",
                "Aluguel e condomínio",
                "Utilidades",
                "Sistemas e assinaturas",
                "Manutenção",
                "Outras despesas",
            ):
                CategoriaDespesa.objects.get_or_create(nome=nome, defaults={"ativo": True})

            for nome in (
                "Medicamentos",
                "Materiais hospitalares",
                "Equipamentos",
                "Materiais de escritório",
                "Serviços",
            ):
                TipoMaterialNota.objects.get_or_create(nome=nome, defaults={"ativo": True})

            default_unidades = [
                ("CX", "CAIXA", "Caixa"),
                ("CP", "COMPRIMIDO", "Comprimido"),
                ("AMP", "AMPOLA", "Ampola"),
                ("FR", "FRASCO", "Frasco"),
                ("UN", "UNIDADE", "Unidade"),
                ("ML", "MILILITRO", "Mililitro"),
                ("MG", "MILIGRAMA", "Miligrama"),
                ("G", "GRAMA", "Grama"),
                ("L", "LITRO", "Litro"),
                ("SAC", "SACHÊ", "Sachê"),
                ("BIS", "BISNAGA", "Bisnaga"),
                ("TB", "TUBO", "Tubo"),
                ("ENV", "ENVELOPE", "Envelope"),
                ("BL", "BLISTER", "Blister"),
            ]
            for sigla, nome, desc in default_unidades:
                UnidadeMedida.objects.get_or_create(
                    sigla=sigla,
                    defaults={"nome": nome, "descricao": desc, "ativo": True},
                )

            default_formas = [
                ("Comprimido", False),
                ("Cápsula", False),
                ("Solução Injetável", False),
                ("Pó Liófilo Injetável", True),
                ("Solução Oral", False),
                ("Pomada", False),
            ]
            for nome, permite_rec in default_formas:
                FormaFarmaceutica.objects.get_or_create(
                    nome=nome,
                    defaults={"permite_reconstituicao": permite_rec, "ativo": True},
                )

            default_categorias = [
                ("MEDICAMENTOS", "MED", True, False, False, True),
                ("ANTIMICROBIANOS", "ANT", True, True, False, True),
                ("PSICOTRÓPICOS", "PSI", True, False, True, True),
                ("MATERIAIS MÉDICOS", "MAT-MED", True, False, False, False),
                ("NUTRIÇÃO", "NUTRI", True, False, False, False),
            ]
            for nome, sigla, rastreia, is_atb, is_psico, exige_comp in default_categorias:
                CategoriaProduto.objects.get_or_create(
                    nome=nome,
                    defaults={
                        "sigla": sigla,
                        "rastreia_lote_validade": rastreia,
                        "is_antimicrobiano": is_atb,
                        "is_psicotropico": is_psico,
                        "exige_cadastro_completo": exige_comp,
                        "ativo": True,
                    },
                )

            for nome in (
                "Dieta Branda",
                "Dieta Líquida",
                "Dieta Pastosa",
                "Jejum",
                "Dieta Livre",
                "Dieta Enteral",
            ):
                TipoDietaMedica.objects.get_or_create(nome=nome, defaults={"ativo": True})

            opcoes_internacao_padrao = {
                "procedencia": (
                    "Demanda Espontânea",
                    "Pronto-Socorro / Emergência",
                    "Ambulatório",
                    "Transferência Externa (Outro Hospital)",
                    "UPA / Pronto Atendimento",
                    "SAMU / Resgate",
                    "UBS / Atenção Básica",
                    "Central de Regulação",
                ),
                "carater": (
                    "Eletivo",
                    "Urgência",
                    "Emergência",
                    "Acidente no Local de Trabalho",
                    "Acidente no Trajeto para o Trabalho",
                    "Outros Tipos de Acidente de Trânsito",
                    "Outros Tipos de Lesões e Envenenamentos",
                ),
                "clinica": (
                    "Geral",
                    "Obstetrícia",
                ),
                "vinculo": (
                    "Mãe",
                    "Pai",
                    "Filho(a)",
                    "Cônjuge / Companheiro(a)",
                    "Irmão(ã)",
                    "Avô / Avó",
                    "Neto(a)",
                    "Tio(a)",
                    "Sobrinho(a)",
                    "Primo(a)",
                    "Cunhado(a)",
                    "Genro / Nora",
                    "Amigo(a)",
                    "Cuidador(a)",
                    "Responsável Legal",
                    "Outro",
                ),
            }
            for tipo_opcao, nomes_opcao in opcoes_internacao_padrao.items():
                for nome_opcao in nomes_opcao:
                    OpcaoInternacao.objects.get_or_create(
                        tipo=tipo_opcao,
                        nome=nome_opcao,
                        defaults={"ativo": True},
                    )

            for nome_grupo in (
                "Analgésicos e Antipiréticos",
                "Analgésicos Opioides",
                "Anestésicos Gerais",
                "Anestésicos Locais",
                "Ansiolíticos e Hipnóticos",
                "Anti-hipertensivos",
                "Anti-histamínicos",
                "Anti-inflamatórios Esteroidais (Corticoides)",
                "Anti-inflamatórios Não Esteroidais (AINEs)",
                "Antiagregantes Plaquetários",
                "Antiarrítmicos",
                "Antibacterianos / Antibióticos",
                "Anticoagulantes",
                "Anticonvulsivantes / Antiepilépticos",
                "Antidepressivos",
                "Antidiabéticos / Hipoglicemiantes",
                "Antieméticos e Procinéticos",
                "Antiespasmódicos",
                "Antifúngicos",
                "Antimicrobianos",
                "Antiparasitários",
                "Antipsicóticos / Neurolépticos",
                "Antivirais",
                "Bloqueadores Neuromusculares",
                "Broncodilatadores",
                "Diuréticos",
                "Eletrólitos e Soluções Parenterais",
                "Gastroprotetores / Inibidores da Bomba de Prótons",
                "Hemostáticos e Antifibrinolíticos",
                "Hormônios e Insulinas",
                "Imunossupressores",
                "Laxantes",
                "Mucolíticos e Expectorantes",
                "Relaxantes Musculares",
                "Sedativos",
                "Soluções Antissépticas e Desinfetantes",
                "Vasoativos / Inotrópicos",
                "Vasodilatadores",
                "Vitaminas e Suplementos",
            ):
                GrupoFarmacologico.objects.get_or_create(nome=nome_grupo)

            # 4. Importar dados de dados_iniciais/data_to_import.json (0002)
            file_path = Path(settings.BASE_DIR) / "dados_iniciais" / "data_to_import.json"
            if not file_path.exists():
                self.stdout.write(self.style.WARNING(f"Arquivo {file_path} não encontrado; pulando importação JSON."))
                return

            data = json.loads(file_path.read_text(encoding="utf-8"))

            if data.get("conselhos"):
                existentes = set(Conselho.objects.values_list("sigla", flat=True))
                novos = []
                for c in data["conselhos"]:
                    if c["sigla"] not in existentes:
                        existentes.add(c["sigla"])
                        novos.append(Conselho(nome=c["nome"], sigla=c["sigla"]))
                if novos:
                    Conselho.objects.bulk_create(novos, ignore_conflicts=True)

            if data.get("cids"):
                existentes = set(CID.objects.values_list("codigo", flat=True))
                novos = []
                for c in data["cids"]:
                    if c["codigo"] not in existentes:
                        existentes.add(c["codigo"])
                        novos.append(CID(codigo=c["codigo"], descricao=c["descricao"]))
                if novos:
                    CID.objects.bulk_create(novos, batch_size=1000, ignore_conflicts=True)

            if data.get("procedimentos"):
                existentes = set(Procedimento.objects.values_list("codigo", flat=True))
                novos = []
                for p in data["procedimentos"]:
                    cod = p.get("codigo")
                    if cod and cod not in existentes:
                        existentes.add(cod)
                        novos.append(Procedimento(codigo=cod, nome=p["nome"], ativo=True))
                if novos:
                    Procedimento.objects.bulk_create(novos, batch_size=1000, ignore_conflicts=True)

            if data.get("exames"):
                existentes = set(Exame.objects.values_list("nome", flat=True))
                novos = []
                for e in data["exames"]:
                    nome = e if isinstance(e, str) else e["nome"]
                    if nome not in existentes:
                        existentes.add(nome)
                        novos.append(Exame(nome=nome, ativo=True))
                if novos:
                    Exame.objects.bulk_create(novos, batch_size=1000, ignore_conflicts=True)

            if data.get("tipos_dosagem"):
                existentes = set(TipoDosagem.objects.values_list("nome", flat=True))
                novos = []
                for t in data["tipos_dosagem"]:
                    nome = t["nome"]
                    if nome not in existentes:
                        existentes.add(nome)
                        novos.append(TipoDosagem(nome=nome, ativo=True))
                if novos:
                    TipoDosagem.objects.bulk_create(novos, ignore_conflicts=True)

            if data.get("vias_administracao"):
                existentes = set(ViaAdministracao.objects.values_list("nome", flat=True))
                novos = []
                for v in data["vias_administracao"]:
                    nome = v["nome"]
                    if nome not in existentes:
                        existentes.add(nome)
                        novos.append(ViaAdministracao(nome=nome, ativo=v.get("ativo", True)))
                if novos:
                    ViaAdministracao.objects.bulk_create(novos, ignore_conflicts=True)

            if data.get("monitorizacoes"):
                existentes = set(Monitorizacao.objects.values_list("nome", flat=True))
                novos = []
                for m in data["monitorizacoes"]:
                    nome = m["nome"]
                    if nome not in existentes:
                        existentes.add(nome)
                        novos.append(Monitorizacao(nome=nome, descricao=m.get("descricao"), ativo=m.get("ativo", True)))
                if novos:
                    Monitorizacao.objects.bulk_create(novos, ignore_conflicts=True)

        self.stdout.write(
            self.style.SUCCESS(
                f"Dados iniciais importados com sucesso! Roles={Role.objects.count()}, "
                f"Permissões={Permission.objects.count()}, RolePermissions={RolePermission.objects.count()}, "
                f"CIDs={CID.objects.count()}, Procedimentos={Procedimento.objects.count()}, Exames={Exame.objects.count()}"
            )
        )
