from django.core.management.base import BaseCommand

from apps.internacao.services import TratamentoAntimicrobianoService


class Command(BaseCommand):
    help = "Suspende automaticamente tratamentos antimicrobianos ativos cujo prazo previsto já foi encerrado."

    def handle(self, *args, **options):
        total = TratamentoAntimicrobianoService.suspender_vencidos()
        self.stdout.write(
            self.style.SUCCESS(f"Verificação concluída: {total} tratamento(s) antimicrobiano(s) suspenso(s).")
        )
