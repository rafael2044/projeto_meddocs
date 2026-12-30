"""Contrato de prescrição respiratória; sem doses ou fluxos clínicos automáticos."""
import re
import unicodedata
from decimal import Decimal

from rest_framework import serializers
from apps.estoque.models import Medicamento
from .models import Inalador


def via_inalatoria(nome):
    nome = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().upper()
    return nome.startswith(("INAL", "INHAL")) or "RESPIRATOR" in nome


class ComponenteSerializer(serializers.Serializer):
    produto_id = serializers.IntegerField(min_value=1)
    dosagem = serializers.DecimalField(max_digits=12, decimal_places=6, min_value=Decimal("0.000001"), coerce_to_string=True)
    tipo_dosagem_id = serializers.IntegerField(min_value=1)


class TerapiaSerializer(serializers.Serializer):
    modalidade = serializers.ChoiceField(choices=Inalador.Modalidade.choices)
    fluxo_l_min = serializers.DecimalField(max_digits=8, decimal_places=3, min_value=Decimal("0.001"), required=False)
    fio2 = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=21, max_value=100, required=False)
    spo2_min = serializers.IntegerField(min_value=1, max_value=100, required=False)
    spo2_max = serializers.IntegerField(min_value=1, max_value=100, required=False)
    duracao_minutos = serializers.IntegerField(min_value=1, required=False)
    fonte = serializers.ChoiceField(choices=["AR_COMPRIMIDO", "OXIGENIO", "ELETRICO"], required=False)
    frequencia_tipo = serializers.ChoiceField(choices=["CONTINUA", "DE", "VEZES", "AS", "UNICA"])
    frequencia_valor = serializers.CharField(required=False, allow_blank=True, max_length=100, default="")
    condicao = serializers.ChoiceField(choices=["ROTINA", "IMEDIATO", "ATENCAO", "SE_NECESSARIO", "ACM", "CONTINUA"], default="ROTINA")
    indicacao = serializers.CharField(required=False, allow_blank=True, max_length=1000, default="")
    orientacao_original = serializers.CharField(required=False, allow_blank=True, max_length=4000, default="")
    somente_hoje = serializers.BooleanField(default=False)
    drogas_selecionadas_inalacao = ComponenteSerializer(many=True, required=False, default=list)
    diluente = ComponenteSerializer(required=False, allow_null=True, default=None)


def _componente(dados, diluente=False):
    med = Medicamento.objects.select_related("produto").filter(produto_id=dados["produto_id"], produto__ativo=True).first()
    if not med or med.produto.status_cadastro == "PENDENTE":
        raise serializers.ValidationError("Selecione um medicamento ativo e aprovado.")
    if diluente:
        if not med.is_diluente:
            raise serializers.ValidationError("O produto selecionado não é um diluente.")
    elif not any(via_inalatoria(v.via_administracao.nome) for v in med.vias_administracao.select_related("via_administracao").filter(via_administracao__ativo=True)):
        raise serializers.ValidationError("O medicamento deve possuir via inalatória ativa no cadastro.")
    unidade = med.dosagens.select_related("tipo_dosagem").filter(tipo_dosagem_id=dados["tipo_dosagem_id"], tipo_dosagem__ativo=True, fator_conversao__gt=0).first()
    if not unidade:
        raise serializers.ValidationError("Selecione uma unidade ativa vinculada ao medicamento ou diluente, com fator de conversão positivo.")
    return {**dados, "dosagem": str(dados["dosagem"]), "nome": med.produto.nome,
            "tipo_dosagem": unidade.tipo_dosagem.nome, "apresentacao": med.apresentacao or "",
            "concentracao": med.concentracao or ""}


def validar_terapia(inalador_id, detalhes):
    entrada = TerapiaSerializer(data=detalhes or {})
    entrada.is_valid(raise_exception=True)
    d = dict(entrada.validated_data)
    dispositivo = Inalador.objects.filter(pk=inalador_id, ativo=True).first()
    if not dispositivo or dispositivo.modalidade != d["modalidade"]:
        raise serializers.ValidationError({"inalador_id": "Selecione um dispositivo ativo da modalidade escolhida."})
    tipo, valor = d["frequencia_tipo"], d["frequencia_valor"]
    if tipo in ("DE", "VEZES"):
        if not re.fullmatch(r"[1-9]\d*", valor) or (tipo == "VEZES" and int(valor) > 24):
            raise serializers.ValidationError({"frequencia_valor": "Informe um inteiro positivo (vezes ao dia: até 24)."})
        d["frequencia_original"] = f"DE {valor} EM {valor} HORAS" if tipo == "DE" else f"{valor} VEZES AO DIA"
    elif tipo == "AS":
        horarios = []
        for horario in valor.split(","):
            partes = re.fullmatch(r"(\d{1,2})(?::([0-5]\d))?", horario.strip())
            if not partes or int(partes[1]) > 23:
                raise serializers.ValidationError({"frequencia_valor": "Informe horas de 0 a 23 ou horários HH:MM, separados por vírgula."})
            horarios.append(f"{int(partes[1]):02d}:{partes[2] or '00'}")
        if len(set(horarios)) != len(horarios):
            raise serializers.ValidationError({"frequencia_valor": "Informe horários HH:MM distintos, separados por vírgula."})
        d["frequencia_valor"] = ", ".join(horarios)
        d["frequencia_original"] = "ÀS " + d["frequencia_valor"]
    else:
        if valor:
            raise serializers.ValidationError({"frequencia_valor": "Esta frequência não utiliza intervalo."})
        d["frequencia_original"] = "CONTÍNUA" if tipo == "CONTINUA" else "DOSE ÚNICA"
    if d["condicao"] in ("SE_NECESSARIO", "ACM") and not (d["orientacao_original"] or d["indicacao"]):
        raise serializers.ValidationError({"orientacao_original": "Descreva a indicação ou critério para administração nas observações."})
    if d["condicao"] == "CONTINUA" and tipo != "CONTINUA":
        raise serializers.ValidationError("A condição Contínua exige frequência contínua.")
    if tipo == "CONTINUA":
        if d["condicao"] not in ("ROTINA", "CONTINUA"):
            raise serializers.ValidationError("Frequência contínua não pode ser combinada com outra condição de administração.")
        d["condicao"] = "CONTINUA"
    if d["modalidade"] == "OXIGENOTERAPIA":
        if "fluxo_l_min" not in d:
            raise serializers.ValidationError({"fluxo_l_min": "Informe o fluxo prescrito em L/min."})
        if d["drogas_selecionadas_inalacao"] or d["diluente"] or "fonte" in d:
            raise serializers.ValidationError("Oxigenoterapia não utiliza medicamentos, diluente ou fonte de nebulização neste item.")
        if ("spo2_min" in d) != ("spo2_max" in d) or d.get("spo2_min", 0) > d.get("spo2_max", 100):
            raise serializers.ValidationError("Informe os dois limites da meta de SpO₂ em ordem crescente.")
        if tipo != "CONTINUA" and "duracao_minutos" not in d:
            raise serializers.ValidationError({"duracao_minutos": "Informe a duração de cada administração intermitente."})
    else:
        if any(campo in d for campo in ("fio2", "spo2_min", "spo2_max")):
            raise serializers.ValidationError("Metas de oxigenoterapia não pertencem ao item de nebulização.")
        if not d.get("fonte") or not d["drogas_selecionadas_inalacao"]:
            raise serializers.ValidationError("Informe a fonte e pelo menos um medicamento para nebulização.")
        if d["fonte"] != "ELETRICO" and "fluxo_l_min" not in d:
            raise serializers.ValidationError({"fluxo_l_min": "Informe o fluxo prescrito para a fonte de gás."})
        if d["fonte"] == "ELETRICO" and "fluxo_l_min" in d:
            raise serializers.ValidationError("Nebulizador elétrico não utiliza fluxo de gás prescrito neste campo.")
        ids = [c["produto_id"] for c in d["drogas_selecionadas_inalacao"]]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("Não repita o mesmo medicamento na nebulização.")
        d["drogas_selecionadas_inalacao"] = [_componente(c) for c in d["drogas_selecionadas_inalacao"]]
        if d["diluente"]:
            if d["diluente"]["produto_id"] in ids:
                raise serializers.ValidationError("O diluente não deve ser repetido como medicamento.")
            d["diluente"] = _componente(d["diluente"], diluente=True)
    d["via_original"] = "INALATÓRIA"
    return {k: str(v) if isinstance(v, Decimal) else v for k, v in d.items()}


def componentes_inalacao(detalhes):
    if detalhes.get("modalidade") != "NEBULIZACAO":
        return []
    return [*detalhes.get("drogas_selecionadas_inalacao", []), *([detalhes["diluente"]] if detalhes.get("diluente") else [])]
