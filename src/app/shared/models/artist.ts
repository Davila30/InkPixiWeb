/** Perfil público de un usuario (tabla User, sin email ni contraseña). Ver docs/api-contract.md. */
export interface Artist {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  location: string | null;
}
