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

En desarrollo local, deja `VITE_API_URL` vacía en `.env` para que las
solicitudes `/api` usen el proxy de Vite hacia `http://localhost:3000` (que
elimina el prefijo `/api`). Para otros entornos puedes configurar
`VITE_API_URL` con la URL del backend. Configura también `VITE_SUPABASE_URL` y
`VITE_SUPABASE_ANON_KEY` para el flujo Google OAuth. Usa únicamente la clave
anon/publicable en el frontend; nunca agregues una service-role key. Consulta
`.env.example` como referencia.

La ruta `/cuenta` inicia Google OAuth con Supabase y procesa la sesión al volver
del proveedor. En Supabase, agrega la URL local/de producción de `/cuenta` a
Redirect URLs y configura Google como proveedor.

Si las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` no están
configuradas, la aplicación sigue cargando y el acceso con correo permanece
disponible; el botón de Google se deshabilita con una indicación de configuración.

La interfaz consume las rutas existentes de autenticación y pedidos; no define
un catálogo hasta que el backend exponga una ruta para obtener productos.

## Verificación

```bash
npm run build
npm run lint
```
