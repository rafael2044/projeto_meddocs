export interface Enfermaria {
    id: number;
    nome: string;
    descricao?: string;
}
export interface EnfermariaCreate {
    nome: string;
    descricao?: string;
}
export interface EnfermariaUpdate {
    nome?: string;
    descricao?: string;
}