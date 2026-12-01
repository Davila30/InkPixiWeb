# InkPixi Web

Cliente web de InkPixi, hecho con **Angular 22** y **Tailwind CSS**: plataforma donde los artistas
comparten su portfolio y venden sus diseños. El servidor está en
[InkPixiBackend](https://github.com/Davila30/InkPixiBackend).

## Requisitos

- [Node.js](https://nodejs.org) **22.22.3 o superior** (incluye `npm`)
- [Git](https://git-scm.com)

Comprueba que los tienes con estos comandos (cada uno debe mostrar una versión):

```bash
node -v
npm -v
git --version
```

## Puesta en marcha

1. **Clonar el repositorio e instalar dependencias**

   ```bash
   git clone https://github.com/Davila30/InkPixiWeb.git
   cd InkPixiWeb
   npm install
   ```

   `npm install` lee el `package.json` e instala **todas** las dependencias del proyecto en la
   carpeta `node_modules/`. No hace falta instalar Angular ni su CLI por separado. Las principales son:

   | Paquete                                | Para qué sirve                                         |
   | -------------------------------------- | ------------------------------------------------------ |
   | `@angular/core`, `router`, `forms`...  | Framework de la interfaz, rutas y formularios          |
   | `@angular/cli`, `@angular/build`       | Comandos `ng` y compilación (se instalan en el proyecto) |
   | `tailwindcss`, `postcss`               | Estilos                                                |
   | `rxjs`                                 | Programación reactiva (peticiones y eventos)           |
   | `vitest`, `jsdom`                      | Tests unitarios                                        |

   Para comprobar que se instalaron: `npm ls --depth=0`.

   Opcional: si quieres usar el comando `ng` directamente en la terminal, instala el CLI de forma
   global con `npm install -g @angular/cli`. Para este proyecto no es necesario, porque `npm start`
   ya usa el que viene instalado.

2. **Arrancar el cliente**

   ```bash
   npm start
   ```

3. **Abrir la aplicación** en <http://localhost:4200>. Se recarga sola al modificar el código.

> **Nota:** de momento el cliente trabaja con datos de prueba y una sesión simulada, y todavía
> no consume la API. Puedes arrancarlo sin tener el servidor encendido. Para levantar también
> el servidor, sigue el README de [InkPixiBackend](https://github.com/Davila30/InkPixiBackend).

## Scripts disponibles

| Comando         | Qué hace                                              |
| --------------- | ----------------------------------------------------- |
| `npm start`     | Servidor de desarrollo en `http://localhost:4200`     |
| `npm run build` | Compila la versión de producción en `dist/`           |
| `npm test`      | Ejecuta los tests unitarios (Vitest)                  |

## Problemas frecuentes

- **Error de versión de Node al instalar o arrancar**: comprueba con `node -v` que tienes la 22.22.3 o superior.
- **El puerto 4200 está ocupado**: arranca con `npm start -- --port 4300`.
