# Store Checkout Web

Aplicación web de una tienda con checkout de pago con tarjeta de crédito. Consume la API del repositorio [store-checkout-api](https://github.com/joelalbino19/store-checkout-api).

React 19, TypeScript, Redux Toolkit, Tailwind CSS 4, Three.js, Vite y Jest.

## En línea

| Qué | Enlace |
|---|---|
| Tienda | https://web-store-nodo.duckdns.org |
| API | https://api-store-nodo.duckdns.org/api/v1 |
| Swagger | https://api-store-nodo.duckdns.org/docs |
| OpenAPI en JSON, importable en Postman | https://api-store-nodo.duckdns.org/docs-json |

`web-store-nodo.duckdns.org` redirige a la tienda en CloudFront (https://d33aw5ocjw59ac.cloudfront.net), que también responde `/api` y `/docs`. Los pagos usan el Sandbox de la pasarela: solo funcionan con tarjetas de prueba.

## Ejecución local

Requisitos: Node.js 20.19 o superior y la API en `http://localhost:3000`.

```bash
npm install
npm run dev
```

La aplicación abre en `http://localhost:5173`. Vite redirige `/api` hacia la API, así que no necesita variables de entorno. En producción, `/api` debe apuntar a la API en el mismo dominio.

## Cuentas de demostración

| Tipo | Correo | Contraseña | Qué puede hacer |
|---|---|---|---|
| Cliente | `cliente@nodo.test` | `Cliente-2026` | Comprar y consultar sus compras |
| Premium | `premium@nodo.test` | `Premium-2026` | Lo mismo, con envío gratis |
| Administrador | `admin@nodo.test` | `Admin-2026` | Comprar y ver el resumen de las compras de todos |

Son cuentas públicas: usa datos de entrega ficticios y tarjetas de prueba.

La pantalla de ingreso permite entrar con cada una en un clic. Los productos se pueden ver sin iniciar sesión.

## Flujo

1. **Producto:** dos colores por modelo, cada uno con su foto, precio y unidades disponibles. El color más vendido tiene un precio mayor.
2. **Ingreso:** se pide al pagar y la compra continúa donde iba.
3. **Pago y entrega:** modal con los datos de la tarjeta, detección de Visa y Mastercard, y dirección.
4. **Resumen:** producto, tarifa base y envío en un modal con un componente *backdrop*.
5. **Resultado:** estado del pago, con consulta automática mientras está pendiente.
6. **Producto:** regreso a la tienda con el stock actualizado.

**Mis compras** muestra el historial de la cuenta. El administrador ve las compras de toda la tienda.

## Estructura

```text
src
├── api          Cliente HTTP de la API y tokenización de la tarjeta
├── domain       Tipos, formato de dinero, reglas de tarjeta y validaciones
├── store        Estado global con Redux: sesión, productos, compras y progreso
├── screens      Pantallas de producto, ingreso, resultado y compras
├── components   Modales de pago y resumen, backdrop, campos y demás piezas de interfaz
├── viewer       Vista 3D y modelos de los productos
└── hooks        Foco al cambiar de pantalla y cuenta regresiva
```

## Recuperación y datos sensibles

- El progreso se guarda en `localStorage` durante 30 minutos y se borra al terminar la compra.
- El número de la tarjeta y el CVC viven solo en la memoria del formulario. Se envían directamente a la pasarela, que devuelve un token.
- La sesión vive en una cookie que JavaScript no puede leer. Al salir o cambiar de cuenta se borra el progreso anterior.
- Si la página se recarga durante el cobro, la aplicación retoma la misma transacción y no cobra de nuevo.

## Diseño

- Pensado primero para móvil, desde 320 px de ancho.
- Navegable con teclado, con errores asociados a cada campo y respeto por la preferencia de movimiento reducido.
- Fotos AVIF en cuatro tamaños, de 4 a 46 KB, con WebP como respaldo. Las fuentes se sirven desde el mismo sitio.

## Vista 3D

Arrastra el producto con el mouse o el dedo para verlo desde cualquier ángulo. También funciona con las flechas del teclado y con el botón 360°.

La foto es la vista inicial. Al interactuar se muestra un modelo 3D, recreado a partir de la foto con Three.js y con el color elegido. Al quedarse quieto, la imagen se afina sola promediando varias luces para lograr sombras suaves. El visor (152 KB comprimido) se descarga solo en ese momento; si el navegador no tiene WebGL, se mantiene la foto.

## Despliegue

La web se publica en un bucket S3 privado y se sirve con CloudFront, que agrega HTTPS y los encabezados de seguridad (CSP, HSTS y otros) y envía `/api` y `/docs` a la API en la misma dirección. Así la cookie de sesión nunca sale del mismo sitio.

Cada `push` a `main` ejecuta en GitHub Actions el lint, las pruebas con cobertura, la compilación y `npm audit`. Si todo pasa, sube la compilación a S3 con caché larga para los archivos con huella y sin caché para `index.html`, y renueva la caché de CloudFront. GitHub obtiene credenciales temporales por OIDC, sin llaves guardadas.

La infraestructura y la puesta en marcha están en el [README de la API](https://github.com/joelalbino19/store-checkout-api#despliegue).

## Pruebas

```bash
npm test
npm run test:cov
```

74 pruebas con Jest y Testing Library. El umbral mínimo de 80% se exige en la configuración.

| Sentencias | Ramas | Funciones | Líneas |
|---|---|---|---|
| 99.84% | 96.14% | 99.67% | 100% |
