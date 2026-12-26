ESCALAS_ASSISTENCIAIS = {
    "glasgow": "Glasgow",
    "braden": "Braden",
    "news": "NEWS",
    "fugulin": "Fugulin",
    "maddox": "Maddox",
}
ACOES_ESCALAS = {
    "pagina": "Acessar o modal da escala de",
    "ler": "Consultar registros da escala de",
    "criar": "Registrar avaliações da escala de",
    "atualizar": "Atualizar registros da escala de",
    "excluir": "Excluir registros da escala de",
}
PERMISSOES_ESCALAS = [
    (f"escala_{escala}:{acao}", f"{descricao} {nome}")
    for escala, nome in ESCALAS_ASSISTENCIAIS.items()
    for acao, descricao in ACOES_ESCALAS.items()
]
PERMISSOES_ESCALAS_LEGADAS = [
    "escala_assistencial:pagina", "escala_assistencial:ler", "escala_assistencial:criar",
]
