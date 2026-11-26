# Restaurante — Frontend

Interfaz mobile-first en React, TypeScript y Tailwind CSS. La estructura separa
la aplicación y rutas (`src/App.tsx`), componentes compartidos (`src/components`),
funcionalidades (`src/features`), páginas (`src/pages`) y acceso HTTP/tipos
(`src/api`, `src/types`).

## Desarrollo

```bash
npm ci
npm run dev
```

Configura `VITE_API_URL` en `.env` para apuntar al backend (por defecto
`http://localhost:3000`). Consulta `.env.example` como referencia.

La interfaz consume las rutas existentes de autenticación y pedidos; no define
un catálogo hasta que el backend exponga una ruta para obtener productos.

## Verificación

```bash
npm run build
npm run lint
```
