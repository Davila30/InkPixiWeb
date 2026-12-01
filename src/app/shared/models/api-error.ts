/** Error que devuelve la API (y que lanzan los servicios simulados). */
export interface ApiError {
  status: number;
  message: string;
  details?: string[];
}
