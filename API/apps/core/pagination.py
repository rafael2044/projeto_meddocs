import math
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.response import Response


class MedDocsPagination(LimitOffsetPagination):
    """
    Paginação compatível tanto com skip/limit (legado FastAPI) quanto offset/limit (padrão DRF).
    Retorna:
    {
        "total": int,
        "total_paginas": int,
        "pagina_atual": int,
        "quantidade_por_pagina": int,
        "dados": [...]
    }
    """

    default_limit = 100
    limit_query_param = "limit"
    offset_query_param = "skip"
    max_limit = 2000

    def get_offset(self, request):
        if "offset" in request.query_params and "skip" not in request.query_params:
            try:
                return max(int(request.query_params["offset"]), 0)
            except (KeyError, ValueError):
                return 0
        return super().get_offset(request)

    def get_paginated_response(self, data):
        limit = self.limit or self.default_limit
        total = self.count or 0
        total_paginas = math.ceil(total / limit) if limit > 0 else 1
        pagina_atual = ((self.offset or 0) // limit) + 1 if limit > 0 else 1

        return Response(
            {
                "total": total,
                "total_paginas": max(total_paginas, 1),
                "pagina_atual": pagina_atual,
                "quantidade_por_pagina": limit,
                "dados": data,
            }
        )
