export interface PaginatedResponse<T> {
  total: number;
  total_paginas: number;
  pagina_atual: number;
  quantidade_por_pagina: number;
  dados: T[];
}