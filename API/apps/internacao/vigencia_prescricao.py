"""Classificação temporal sem confundir complemento, substituição e vencimento."""
from django.utils import timezone
from .models import PrescricaoStatus, PrescricaoTipo

TIPOS_PRINCIPAIS = (PrescricaoTipo.ATUAL, PrescricaoTipo.FUTURA)


def prescricao_vigente(prescricao, agora=None):
    ref = agora or timezone.now()
    return bool(prescricao.status == PrescricaoStatus.ATIVA
                and prescricao.vigencia_inicio is not None
                and prescricao.vigencia_fim is not None
                and prescricao.vigencia_inicio <= ref < prescricao.vigencia_fim)


def situacao_prescricao(prescricao, agora=None):
    ref = agora or timezone.now()
    if prescricao.status != PrescricaoStatus.ATIVA:
        return prescricao.status
    if prescricao.vigencia_fim is not None and ref >= prescricao.vigencia_fim:
        return PrescricaoStatus.EXPIRADA
    if prescricao.vigencia_inicio is not None and ref < prescricao.vigencia_inicio:
        return "PROGRAMADA"
    return PrescricaoStatus.ATIVA
