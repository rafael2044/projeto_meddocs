import logging
from django.utils import timezone

from apps.assistencial.models import Agendamento, Notificacao, StatusNotificacao, TipoNotificacao
from apps.core.services import EmailService, WhatsAppService, get_config_valor

logger = logging.getLogger(__name__)


class NotificacaoAgendamentoService:
    @staticmethod
    def is_email_enabled() -> bool:
        return get_config_valor("email_enabled", "false").lower() == "true"

    @staticmethod
    def is_whatsapp_enabled() -> bool:
        return get_config_valor("whatsapp_enabled", "false").lower() == "true"

    @classmethod
    def enviar_confirmacao(cls, agendamento: Agendamento):
        paciente = agendamento.paciente
        nome = paciente.nome if paciente else agendamento.nome_paciente
        telefone = paciente.telefone if paciente else agendamento.telefone_paciente
        profissional = agendamento.profissional
        especialidade = agendamento.especialidade
        data_fmt = agendamento.data_hora.strftime("%d/%m/%Y")
        hora_fmt = agendamento.data_hora.strftime("%H:%M")

        if cls.is_email_enabled() and paciente and paciente.email:
            assunto = f"Agendamento Confirmado - {data_fmt} às {hora_fmt}"
            corpo_html = (
                f"<p>Olá <strong>{nome}</strong>, seu agendamento para "
                f"{data_fmt} às {hora_fmt} com {profissional.nome} ({especialidade.nome}) foi confirmado.</p>"
            )
            notif = Notificacao.objects.create(
                agendamento=agendamento,
                paciente=paciente,
                tipo=TipoNotificacao.CONFIRMACAO,
                status=StatusNotificacao.PENDENTE,
                email_destino=paciente.email,
                assunto=assunto,
                conteudo=corpo_html,
            )
            ok, erro = EmailService.enviar(paciente.email, assunto, corpo_html)
            notif.status = StatusNotificacao.ENVIADA if ok else StatusNotificacao.FALHOU
            notif.erro = None if ok else erro
            notif.tentativas += 1
            if ok:
                notif.enviado_em = timezone.now()
            notif.save()

        if cls.is_whatsapp_enabled() and telefone:
            msg = (
                f"CBI MedDocs - Agendamento Confirmado\n\n"
                f"Olá {nome},\n"
                f"Data: {data_fmt}\nHorário: {hora_fmt}\n"
                f"Profissional: {profissional.nome}\nEspecialidade: {especialidade.nome}"
            )
            notif = Notificacao.objects.create(
                agendamento=agendamento,
                paciente=paciente,
                tipo=TipoNotificacao.CONFIRMACAO,
                status=StatusNotificacao.PENDENTE,
                email_destino=telefone,
                assunto=f"WhatsApp - Confirmação {data_fmt}",
                conteudo=msg,
            )
            ok, erro = WhatsAppService.enviar(telefone, msg)
            notif.status = StatusNotificacao.ENVIADA if ok else StatusNotificacao.FALHOU
            notif.erro = None if ok else erro
            notif.tentativas += 1
            if ok:
                notif.enviado_em = timezone.now()
            notif.save()

    @classmethod
    def enviar_cancelamento(cls, agendamento: Agendamento):
        paciente = agendamento.paciente
        nome = paciente.nome if paciente else agendamento.nome_paciente
        telefone = paciente.telefone if paciente else agendamento.telefone_paciente
        profissional = agendamento.profissional
        data_fmt = agendamento.data_hora.strftime("%d/%m/%Y")
        hora_fmt = agendamento.data_hora.strftime("%H:%M")

        if cls.is_email_enabled() and paciente and paciente.email:
            assunto = f"Agendamento Cancelado - {data_fmt} às {hora_fmt}"
            corpo_html = (
                f"<p>Olá <strong>{nome}</strong>, seu agendamento de "
                f"{data_fmt} às {hora_fmt} com {profissional.nome} foi cancelado.</p>"
            )
            notif = Notificacao.objects.create(
                agendamento=agendamento,
                paciente=paciente,
                tipo=TipoNotificacao.CANCELAMENTO,
                status=StatusNotificacao.PENDENTE,
                email_destino=paciente.email,
                assunto=assunto,
                conteudo=corpo_html,
            )
            ok, erro = EmailService.enviar(paciente.email, assunto, corpo_html)
            notif.status = StatusNotificacao.ENVIADA if ok else StatusNotificacao.FALHOU
            notif.erro = None if ok else erro
            notif.tentativas += 1
            if ok:
                notif.enviado_em = timezone.now()
            notif.save()

        if cls.is_whatsapp_enabled() and telefone:
            msg = (
                f"CBI MedDocs - Agendamento Cancelado\n\n"
                f"Olá {nome}, seu agendamento de {data_fmt} às {hora_fmt} foi cancelado."
            )
            notif = Notificacao.objects.create(
                agendamento=agendamento,
                paciente=paciente,
                tipo=TipoNotificacao.CANCELAMENTO,
                status=StatusNotificacao.PENDENTE,
                email_destino=telefone,
                assunto=f"WhatsApp - Cancelamento {data_fmt}",
                conteudo=msg,
            )
            ok, erro = WhatsAppService.enviar(telefone, msg)
            notif.status = StatusNotificacao.ENVIADA if ok else StatusNotificacao.FALHOU
            notif.erro = None if ok else erro
            notif.tentativas += 1
            if ok:
                notif.enviado_em = timezone.now()
            notif.save()
