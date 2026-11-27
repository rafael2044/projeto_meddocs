from datetime import datetime
from django.core.management.base import BaseCommand

from apps.financeiro.services import RecorrenciaAutomaticaService


class Command(BaseCommand):
    help = "Executa a geração automática diária das recorrências financeiras de contas a pagar."

    def add_arguments(self, parser):
        parser.add_argument(
            "--data",
            type=str,
            default=None,
            help="Data de referência no formato YYYY-MM-DD (opcional).",
        )
        parser.add_argument(
            "--forcar",
            action="store_true",
            help="Força a reexecução mesmo se já houver execução registrada para a data.",
        )

    def handle(self, *args, **options):
        data_ref = None
        if options.get("data"):
            data_ref = datetime.strptime(options["data"], "%Y-%m-%d").date()
        resultado = RecorrenciaAutomaticaService().executar(
            data_referencia=data_ref,
            forcar=bool(options.get("forcar")),
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Execução de recorrências concluída: status={resultado.get('status')}, "
                f"geradas={resultado.get('contas_geradas', 0)}, reativadas={resultado.get('contas_reativadas', 0)}"
            )
        )
