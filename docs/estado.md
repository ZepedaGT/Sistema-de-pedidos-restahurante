# Estado de la aplicación

## Regla de oro

- Los datos del servidor viven exclusivamente en TanStack Query.
- Zustand guarda únicamente estado del cliente: sesión, carrito y avisos.
- Los borradores de formularios viven en React Hook Form y los estados locales solo
  son temporales si representan interacción de UI.
- Los filtros, búsquedas y páginas se representan en la URL con `useSearchParams`.
  Así, recargar o compartir el enlace reproduce la vista.

## Consultas y mutaciones

Los datos se consultan mediante `src/lib/queryClient.ts`. Las claves y las
invalidaciones se generan con las fábricas `productosKeys`, `pedidosKeys` y
`invalidarFeature`.

Las mutaciones no mantienen copias de datos del servidor en Zustand o `useState`.
