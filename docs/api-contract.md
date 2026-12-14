# Contrato REST de InkPixi

Este archivo era un **borrador (v0.1)** del contrato que se hizo en la web antes de tener backend. Ya no se usa.

El contrato oficial está en el repositorio del backend:

**InkPixiBackend → `docs/api-contract.md`**

Allí están todas las rutas, los datos de cada obra, la respuesta paginada, el formato de los errores y los códigos HTTP. Si hay que cambiar algo de la API se cambia **solo allí**, para no tener dos versiones distintas.

## Diferencias con el borrador antiguo

| Borrador v0.1 (web) | Contrato oficial (backend) |
|---|---|
| Lista paginada con `items` | Lista paginada con `data` |
| Una categoría por obra (`category`) | Varias categorías por obra (`categories: string[]`) |
| `description` siempre es texto | `description` puede ser `null` |
| Error con `status`, `message` y `details` | Error con `status`, `message` y, si hay fallos por campo, `errors: [{ field, message }]` |
| Rutas sin `/api` | Todas las rutas empiezan por `/api` (por ejemplo `GET /api/artworks`) |

## Cómo lo adapta la web

Los componentes siguen usando los modelos de `src/app/shared/models`. Los que traducen son los servicios:

- Las peticiones van a `/api/...`. Con `npm start` el proxy (`proxy.config.json`) las manda al backend en `http://localhost:3000`.
- `ArtworkService` pasa cada obra de la API al modelo `Artwork`:

```ts
description: dto.description ?? '',
category: dto.categories[0] ?? 'Sin categoría',
```

- La respuesta paginada se pasa de `data` a `items`, así los componentes no cambian.
- Los errores de `HttpClient` se pasan a `ApiError` con el `status` y el `message` que manda el backend.
