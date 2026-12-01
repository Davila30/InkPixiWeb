# Contrato REST de InkPixi (borrador v0.1)

> **Estado: BORRADOR.** Está derivado del esquema de Prisma del backend (`prisma/schema.prisma`) y de los
> modelos que ya usa la web. Si el equipo tiene una versión oficial del contrato (Confluence, Jira...),
> esa manda: hay que comparar este fichero con ella y corregir las interfaces de `src/app/shared/models/`.

Base URL: `/api`. Formato: JSON. Autenticación: `Authorization: Bearer <JWT>` (pendiente de implementar).

## Convenciones

- **Paginación** (`GET` de listas): query `page` (empieza en **1**) y `limit` (por defecto 10). Respuesta `PaginatedResponse<T>`.
- **Orden**: query opcional `order=asc|desc` (por defecto `asc`).
- **Errores**: todos los errores devuelven `ApiError` con el código HTTP correspondiente (400, 401, 404, 409, 500).

```jsonc
// PaginatedResponse<T>
{ "items": [], "page": 1, "limit": 10, "total": 54, "totalPages": 6 }

// ApiError
{ "status": 404, "message": "Obra no encontrada", "details": ["..."] } // details es opcional
```

## Modelos

### Artwork (tabla `Image`)

| Campo | Tipo | Origen en la BD |
|---|---|---|
| `id` | number | `Image.id` |
| `title` | string | `Image.title` |
| `description` | string | `Image.description` (null en BD → `""`) |
| `imageUrl` | string \| null | `Image.url` |
| `author` | string | `User.fullName` del autor |
| `authorId` | number | `Image.userId` |
| `category` | string | nombre de la primera categoría (`ImageCategory` → `Category.name`) |
| `price` | number \| null | `Image.price` (null = no está a la venta) |
| `likes` | number | nº de `Favorite` con `type = FAVORITE` de esa imagen |

### Artist (tabla `User`, sin email ni contraseña)

| Campo | Tipo | Origen en la BD |
|---|---|---|
| `id` | number | `User.id` |
| `username` | string | `User.username` |
| `fullName` | string | `User.fullName` |
| `avatarUrl` | string \| null | `User.avatarUrl` |
| `location` | string \| null | `User.location` |

### Portfolio (tabla `Portfolio`, 1:1 con `User`)

| Campo | Tipo | Origen en la BD |
|---|---|---|
| `id` | number | `Portfolio.id` |
| `userId` | number | `Portfolio.userId` |
| `title` | string \| null | `Portfolio.title` |
| `description` | string \| null | `Portfolio.description` |

## Endpoints

| Método | Ruta | Descripción | Respuesta |
|---|---|---|---|
| GET | `/artworks?page&limit&authorId&order` | Lista paginada de obras (filtra por autor) | `PaginatedResponse<Artwork>` |
| GET | `/artworks/:id` | Detalle de una obra | `Artwork` (404 si no existe) |
| POST | `/artworks` | Crea una obra del usuario autenticado | `Artwork` (201) |
| PATCH | `/artworks/:id` | Edita título, descripción, imagen, categoría o precio | `Artwork` |
| DELETE | `/artworks/:id` | Elimina una obra | 204 sin cuerpo |
| GET | `/users/me` | Artista autenticado | `Artist` |
| GET | `/artists/:username` | Perfil público de un artista | `Artist` (404 si no existe) |
| GET | `/artists/:id/portfolio` | Portfolio del artista | `Portfolio` (404 si no tiene) |

Cuerpo de `POST /artworks` y `PATCH /artworks/:id` (`ArtworkInput`; en PATCH todos los campos son opcionales):

```json
{ "title": "Sol y nube", "description": "...", "imageUrl": "https://...", "category": "Escenarios", "price": null }
```

## Pendiente de cerrar con el equipo

- Búsqueda y filtro por categoría en servidor (`q`, `category`): por ahora se filtra en el cliente.
- Subida real de imágenes (multipart + Cloudinary o Supabase Storage).
- Si `category` pasa a ser una lista (`categories: string[]`), porque en la BD la relación es N:M.
