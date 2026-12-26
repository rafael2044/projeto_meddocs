TIPOS_ALTA = {"alta_medica": "alta médica", "alta_hospitalar": "alta hospitalar"}
ACOES_ALTA = {"pagina": "Acessar página/modal de", "ler": "Consultar", "criar": "Registrar", "atualizar": "Atualizar", "excluir": "Cancelar/excluir"}
PERMISSOES_ALTAS = [(f"{tipo}:{acao}", f"{descricao} {nome}") for tipo, nome in TIPOS_ALTA.items() for acao, descricao in ACOES_ALTA.items()]
PERMISSOES_ALTAS_LEGADAS = ["internacao:realizar_alta", "internacao:cancelar_alta"]
