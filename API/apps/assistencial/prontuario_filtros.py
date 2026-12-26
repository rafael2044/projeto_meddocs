"""Filtros e ordenação do prontuário, aplicados antes da paginação."""

from django.db.models import F, Min
from django.db.models.functions import Coalesce
from rest_framework import serializers


class FiltrosProntuarioSerializer(serializers.Serializer):
    data_inicio = serializers.DateField(required=False)
    data_fim = serializers.DateField(required=False)
    ficha = serializers.CharField(required=False, max_length=40, trim_whitespace=True)
    especialidade_id = serializers.IntegerField(required=False, min_value=1)
    profissional_id = serializers.IntegerField(required=False, min_value=1)
    conselho_id = serializers.IntegerField(required=False, min_value=1)
    categoria_profissional = serializers.ChoiceField(required=False, choices=["MEDICO", "NAO_MEDICO"])
    tipo_evolucao = serializers.ChoiceField(required=False, choices=[
        "MEDICA", "ENFERMAGEM", "FISIOTERAPIA", "NUTRICAO", "PSICOLOGIA",
        "SERVICO_SOCIAL", "FONOAUDIOLOGIA", "FARMACIA", "OUTRO",
    ])
    ordering = serializers.CharField(required=False, max_length=80)

    def validate(self, attrs):
        if attrs.get("data_inicio") and attrs.get("data_fim") and attrs["data_inicio"] > attrs["data_fim"]:
            raise serializers.ValidationError({"data_fim": "A data final deve ser igual ou posterior à data inicial."})
        return attrs


# Chaves públicas independentes dos nomes internos dos modelos.
CONFIG = {
    "atendimentos": dict(data="criado_em", ficha="num_ficha", especialidade="especialidade", profissional="profissional",
        ordem={"especialidade": ("especialidade__nome",), "status": ("status",)}),
    "exames": dict(data="_data_prontuario", ficha="num_ficha", especialidade="especialidade", profissional="profissional",
        ordem={"exame": ("exame__nome", "tipo_exame__nome"), "status": ("status",)}),
    "agendamentos": dict(data="data_hora", especialidade="especialidade", profissional="profissional",
        ordem={"tipo": ("tipo",), "especialidade": ("especialidade__nome", "exame__nome"), "status": ("status",), "descricao": ("observacoes",)}),
    "internacoes": dict(data="data_internacao", ficha="num_ficha", especialidade="especialidade", profissional="_profissional_prontuario",
        ordem={"local": ("setor__nome", "leito__numero"), "status": ("status", "data_alta")}),
    "prescricoes": dict(data="criado_em", ficha="internacao__num_ficha", especialidade="profissional__especialidades_m2m", profissional="profissional",
        ordem={"id": ("id",), "local": ("internacao__setor__nome", "internacao__leito__numero"), "especialidade": ("_especialidade_prontuario",), "status": ("status",)}),
    "evolucoes": dict(data="data_evolucao", ficha="internacao__num_ficha", especialidade="profissional__especialidades_m2m", profissional="profissional",
        ordem={"id": ("id",), "tipo": ("tipo",), "descricao": ("_descricao_prontuario",)}),
    "interconsultas": dict(data="data_solicitacao", ficha="internacao__num_ficha", especialidade="especialidade_solicitada", profissional="profissional_solicitante",
        ordem={"especialidade": ("especialidade_solicitada__nome",), "status": ("prioridade", "status")}),
    "sinais_vitais": dict(data="data_registro", ficha="internacao__num_ficha", profissional="profissional",
        ordem={"pa": ("pas", "pad", "pam"), "frequencia": ("frequencia_cardiaca", "frequencia_respiratoria"), "temperatura": ("temperatura", "saturacao_o2"), "glicemia": ("glicemia", "escala_dor")}),
    "hemoterapia": dict(data="data_pedido", ficha="internacao__num_ficha", profissional="usuario",
        ordem={"pedido": ("codigo_pedido",), "tipo_sanguineo": ("tipo_sanguineo_paciente",), "itens": ("_hemocomponente_prontuario",), "status": ("status",)}),
    "pacotes": dict(data="criado_em", especialidade="pacote__especialidade",
        ordem={"pacote": ("pacote__nome", "pacote__especialidade__nome"), "sessoes": ("sessoes_restantes", "sessoes_totais"), "valor": ("valor_final",), "status": ("ativo",)}),
}


def filtrar_ordenar_prontuario(qs, tipo, filtros):
    config = CONFIG[tipo]
    if tipo == "exames":
        qs = qs.annotate(_data_prontuario=Coalesce("data_abertura", "criado_em"))
    elif tipo == "internacoes":
        qs = qs.annotate(_profissional_prontuario=Coalesce("medico__nome", "profissional__nome"))
    elif tipo == "prescricoes":
        qs = qs.prefetch_related("profissional__especialidades_m2m").annotate(
            _especialidade_prontuario=Min("profissional__especialidades_m2m__nome"))
    elif tipo == "evolucoes":
        qs = qs.annotate(_descricao_prontuario=Coalesce("descricao_livre", "avaliacao", "subjetivo"))
    elif tipo == "hemoterapia":
        qs = qs.annotate(_hemocomponente_prontuario=Min("itens__hemocomponente__descricao"))

    campo_data = config["data"] + ("" if tipo == "sinais_vitais" else "__date")
    for parametro, lookup in (("data_inicio", "gte"), ("data_fim", "lte")):
        if parametro in filtros:
            qs = qs.filter(**{f"{campo_data}__{lookup}": filtros[parametro]})
    if "ficha" in filtros and config.get("ficha"):
        qs = qs.filter(**{config["ficha"] + "__icontains": filtros["ficha"]})
    if "especialidade_id" in filtros and config.get("especialidade"):
        qs = qs.filter(**{config["especialidade"] + "__id": filtros["especialidade_id"]}).distinct()
    if tipo == "prescricoes" and "profissional_id" in filtros:
        qs = qs.filter(profissional_id=filtros["profissional_id"], profissional__tipo_de_profissional="MEDICO")
    if tipo == "evolucoes":
        if "categoria_profissional" in filtros:
            qs = qs.filter(profissional__tipo_de_profissional=filtros["categoria_profissional"])
        if "tipo_evolucao" in filtros:
            qs = qs.filter(tipo=filtros["tipo_evolucao"])
        if "conselho_id" in filtros:
            qs = qs.filter(profissional__conselho_id=filtros["conselho_id"])

    campos = {"data": (config["data"],), **config["ordem"]}
    if tipo == "sinais_vitais":
        campos["data"] = ("data_registro", "hora_registro")
    if config.get("ficha"):
        campos["ficha"] = (config["ficha"],)
    if config.get("profissional"):
        campo = config["profissional"]
        campos["profissional"] = (campo if campo.startswith("_") else campo + "__nome",)
    ordering = filtros.get("ordering")
    if ordering:
        campo = ordering.removeprefix("-")
        if campo not in campos:
            raise serializers.ValidationError({"ordering": "Coluna de ordenação inválida para esta seção."})
        desc = ordering.startswith("-")
        ordenacao = [F(nome).desc(nulls_last=True) if desc else F(nome).asc(nulls_last=True) for nome in campos[campo]]
        qs = qs.order_by(*ordenacao, "-id" if desc else "id")
    return qs


def opcoes_filtros_prontuario(user):
    from apps.accounts.models import Conselho, Especialidade, Profissional
    from apps.internacao.models import TipoEvolucao

    return {
        "especialidades": list(Especialidade.objects.order_by("nome", "id").values("id", "nome")),
        "medicos": list(Profissional.objects.filter(tipo_de_profissional="MEDICO").order_by("nome", "id").values("id", "nome")) if user.has_meddocs_permission("prescricao:ler") else [],
        "conselhos": list(Conselho.objects.order_by("nome", "id").values("id", "nome", "sigla")) if user.has_meddocs_permission("evolucao:ler") else [],
        "tipos_evolucao": [{"valor": valor, "nome": nome.replace("_", " ").capitalize()} for valor, nome in TipoEvolucao.choices],
    }
