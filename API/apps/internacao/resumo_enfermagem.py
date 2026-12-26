"""Consulta da enfermagem por episódio, sem efeitos de escrita."""
from datetime import timedelta
from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from apps.internacao.models import (
    EscalaBraden, EscalaFugulin, EscalaGlasgow, EscalaMaddox, EscalaNews,
    Evolucao, RegistroBalancoHidrico, SinalVital,
)
from apps.internacao.serializers import (
    EscalaBradenSerializer, EscalaFugulinSerializer, EscalaGlasgowSerializer,
    EscalaMaddoxSerializer, EscalaNewsSerializer, EvolucaoSerializer,
    RegistroBalancoHidricoSerializer, SinalVitalSerializer,
)

ESCALAS = {
    "glasgow": (EscalaGlasgow, EscalaGlasgowSerializer),
    "braden": (EscalaBraden, EscalaBradenSerializer),
    "news": (EscalaNews, EscalaNewsSerializer),
    "fugulin": (EscalaFugulin, EscalaFugulinSerializer),
    "maddox": (EscalaMaddox, EscalaMaddoxSerializer),
}


def acessos_resumo(usuario):
    def pode(prefixo):
        return all(usuario.has_meddocs_permission(f"{prefixo}:{acao}") for acao in ("pagina", "ler"))
    acessos = {
        "sinais_vitais": pode("sinal_vital"),
        "balanco_hidrico": pode("balanco_hidrico"),
        "evolucao_enfermagem": usuario.has_meddocs_permission("evolucao:ler"),
        "escalas": [tipo for tipo in ESCALAS if pode(f"escala_{tipo}")],
    }
    if not any(acessos.values()):
        raise PermissionDenied("Sem permissão de leitura dos registros de enfermagem.")
    return acessos


def ate_instante(qs, instante):
    local = timezone.localtime(instante)
    return qs.filter(Q(data_registro__lt=local.date()) | Q(data_registro=local.date(), hora_registro__lte=local.time()))


def obter_resumo(internacao, acessos):
    fim = timezone.now()
    inicio = fim - timedelta(hours=24)
    dados = {"internacao_id": internacao.pk, "consultado_em": fim, "acessos": acessos, "escalas": {}}
    if acessos["sinais_vitais"]:
        ultimo = ate_instante(SinalVital.objects.filter(internacao=internacao).select_related("profissional"), fim).order_by("-data_registro", "-hora_registro", "-id").first()
        dados["sinais_vitais"] = SinalVitalSerializer(ultimo).data if ultimo else None
    if acessos["evolucao_enfermagem"]:
        ultimo = Evolucao.objects.filter(internacao=internacao, tipo="ENFERMAGEM", data_evolucao__lte=fim).select_related("profissional__conselho").order_by("-data_evolucao", "-id").first()
        dados["evolucao_enfermagem"] = EvolucaoSerializer(ultimo).data if ultimo else None
    for tipo in acessos["escalas"]:
        modelo, serializer = ESCALAS[tipo]
        ultimo = modelo.objects.filter(internacao=internacao, data_hora_registro__lte=fim).select_related("usuario").order_by("-data_hora_registro", "-id").first()
        dados["escalas"][tipo] = serializer(ultimo).data if ultimo else None
    if acessos["balanco_hidrico"]:
        local_inicio = timezone.localtime(inicio)
        qs = ate_instante(RegistroBalancoHidrico.objects.filter(internacao=internacao), fim).filter(
            Q(data_registro__gt=local_inicio.date()) | Q(data_registro=local_inicio.date(), hora_registro__gte=local_inicio.time()))
        totais = {}
        for tipo, prefixo in (("GANHO", "ganhos"), ("PERDA", "perdas")):
            somas = qs.filter(tipo_registro=tipo).aggregate(ml=Sum("volume_ml"), g=Sum("peso_g"))
            for unidade in ("ml", "g"):
                totais[f"{prefixo}_{unidade}"] = somas[unidade] or Decimal("0.00")
        for unidade in ("ml", "g"):
            totais[f"saldo_{unidade}"] = totais[f"ganhos_{unidade}"] - totais[f"perdas_{unidade}"]
        ultimo = qs.select_related("profissional", "item", "via").order_by("-data_registro", "-hora_registro", "-id").first()
        dados["balanco_hidrico"] = {
            "inicio": inicio, "fim": fim, "quantidade_registros": qs.count(),
            "registros_com_volume": qs.filter(volume_ml__isnull=False).count(),
            "registros_com_peso": qs.filter(peso_g__isnull=False).count(),
            "registros_sem_medida": qs.filter(volume_ml__isnull=True, peso_g__isnull=True).count(),
            **{chave: str(valor.quantize(Decimal("0.01"))) for chave, valor in totais.items()},
            "ultimo_registro": RegistroBalancoHidricoSerializer(ultimo).data if ultimo else None,
        }
    return dados
