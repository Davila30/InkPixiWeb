/** Portfolio de un artista (tabla Portfolio, relación 1:1 con User). Ver docs/api-contract.md. */
export interface Portfolio {
  id: number;
  userId: number;
  title: string | null;
  description: string | null;
}