# Store Checkout Web

Aplicación web de una tienda con checkout de pago con tarjeta de crédito. Consume la API del repositorio [store-checkout-api](https://github.com/joelalbino19/store-checkout-api).

React 19, TypeScript, Redux Toolkit, Tailwind CSS 4, Vite y Jest.

## Ejecución local

Requisitos: Node.js 20.19 o superior y la API en `http://localhost:3000`.

```bash
npm install
npm run dev
```

La aplicación abre en `http://localhost:5173`. Vite redirige `/api` hacia la API, así que no necesita variables de entorno. En producción, `/api` debe apuntar a la API en el mismo dominio.

## Flujo

1. **Producto:** dos colores por modelo, cada uno con su foto, precio y unidades disponibles. El color más vendido tiene un precio mayor.
2. **Pago y entrega:** modal con los datos de la tarjeta, detección de Visa y Mastercard, y dirección.
3. **Resumen:** producto, tarifa base y envío en un componente *backdrop*.
4. **Resultado:** estado del pago, con consulta automática mientras está pendiente.
5. **Producto:** regreso a la tienda con el stock actualizado.

## Estructura

```text
src
├── api          Cliente HTTP de la API y tokenización de la tarjeta
├── domain       Tipos, formato de dinero, reglas de tarjeta y validaciones
├── store        Estado global con Redux y persistencia del progreso
├── screens      Pantallas de producto, resumen y resultado
├── components   Modal de pago, backdrop, campos y demás piezas de interfaz
└── hooks        Foco al cambiar de pantalla y cuenta regresiva
```

## Recuperación y datos sensibles

- El progreso se guarda en `localStorage` durante 30 minutos y se borra al terminar la compra.
- El número de la tarjeta y el CVC viven solo en la memoria del formulario. Se envían directamente a la pasarela, que devuelve un token.
- Si la página se recarga durante el cobro, la aplicación retoma la misma transacción y no cobra de nuevo.

## Diseño

- Pensado primero para móvil, desde 320 px de ancho.
- Navegable con teclado, con errores asociados a cada campo y respeto por la preferencia de movimiento reducido.
- Fotos WebP sin fondo, de 43 a 84 KB, y fuentes servidas desde el mismo sitio.

## Pruebas

```bash
npm test
npm run test:cov
```

47 pruebas con Jest y Testing Library. El umbral mínimo de 80% se exige en la configuración.

| Sentencias | Ramas | Funciones | Líneas |
|---|---|---|---|
| 100% | 96.65% | 100% | 100% |
