# turnos-web

[![CI](https://github.com/Mrgarcia0/turnos-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Mrgarcia0/turnos-web/actions/workflows/ci.yml)

Frontend de **turnos-api**: la web donde cada negocio gestiona sus colas y turnos, y donde sus clientes toman turno escaneando un QR.

Stack: React 19 + TypeScript (strict) + Vite, React Router, TanStack Query, Tailwind CSS v4 y un cliente tipado con `openapi-fetch` cuyos tipos se generan con `openapi-typescript` desde el OpenAPI de la API. Las pruebas usan Vitest + Testing Library + user-event + MSW.

## Requisitos

- Node.js 20 o superior.
- La API **turnos-api** corriendo (por defecto en `http://localhost:3000`).

## Puesta en marcha

```powershell
npm install
npm run dev
```

Abre la URL que imprime Vite (por defecto `http://localhost:5173`).

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

| Variable              | Descripción                                                                                           | Valor por defecto       |
| --------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------- |
| `VITE_API_URL`        | URL base de turnos-api.                                                                               | `http://localhost:3000` |
| `VITE_PUBLIC_APP_URL` | URL pública usada para armar los enlaces del QR. Si no se define, se usa el origen actual (opcional). | —                       |

## Scripts

| Script              | Qué hace                                                         |
| ------------------- | ---------------------------------------------------------------- |
| `npm run dev`       | Arranca Vite en modo desarrollo.                                 |
| `npm run dev:lan`   | Arranca Vite accesible desde la red local (`vite --host`).       |
| `npm run build`     | Verifica tipos y genera el bundle de producción.                 |
| `npm run preview`   | Sirve el bundle generado.                                        |
| `npm run typecheck` | Verifica tipos con `tsc -b`.                                     |
| `npm run lint`      | Ejecuta ESLint.                                                  |
| `npm run format`    | Formatea con Prettier.                                           |
| `npm test`          | Ejecuta las pruebas con Vitest.                                  |
| `npm run api:types` | Regenera `src/lib/api/schema.d.ts` desde `/docs/json` de la API. |

## Probar desde el celular en la misma red Wi‑Fi

Sirve para escanear el QR de una cola con el teléfono y ver la página pública del cliente.

1. **Obtén la IP del PC.** En PowerShell ejecuta `ipconfig` y busca, en tu adaptador Wi‑Fi o Ethernet, la línea `Dirección IPv4` (por ejemplo `192.168.1.10`).

2. **Apunta el frontend a esa IP.** En el `.env` de este proyecto pon la IP en ambas variables:

   ```dotenv
   VITE_API_URL=http://192.168.1.10:3000
   VITE_PUBLIC_APP_URL=http://192.168.1.10:5173
   ```

   `VITE_API_URL` hace que el teléfono llame a la API en esa IP, y `VITE_PUBLIC_APP_URL` hace que el QR apunte al frontend en esa IP.

3. **Permite ese origen en la API.** En el `.env` de **turnos-api** agrega el origen del frontend a `CORS_ORIGIN` (por ejemplo `CORS_ORIGIN=http://192.168.1.10:5173`) y reinicia la API.

4. **Permite Node en el firewall de Windows.** La primera vez que arranques el servidor en red, Windows pedirá permiso: acepta para _Redes privadas_. Si no aparece el aviso, agrégalo manualmente en _Firewall de Windows Defender → Permitir una aplicación_, o con PowerShell **como administrador**:

   ```powershell
   New-NetFirewallRule -DisplayName "turnos-api (Node)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
   New-NetFirewallRule -DisplayName "turnos-web (Vite)" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
   ```

5. **Arranca en modo LAN.** En turnos-web ejecuta `npm run dev:lan` (y la API con `npm run dev`). Vite imprimirá también una dirección `Network:` como `http://192.168.1.10:5173`.

6. **En el celular**, conectado al mismo Wi‑Fi, abre esa dirección `Network` o escanea el QR de una cola. Si el QR sigue mostrando `localhost`, revisa que `VITE_PUBLIC_APP_URL` esté con la IP y reinicia el servidor de desarrollo (Vite lee las variables de entorno al arrancar).

> Consejo: con `npm run dev:lan` en Windows, la primera vez Windows Firewall puede bloquear el puerto 5173; si el celular no carga la página pero el PC sí, revisa los pasos 3 y 4.
