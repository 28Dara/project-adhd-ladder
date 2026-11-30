# ADHD Ladder

ADHD Ladder es una aplicación web para organizar actividades, practicar habilidades y registrar hábitos mediante metas pequeñas. Surgió de dificultades de organización y constancia asociadas al TDAH. El proyecto de portafolio reúne una interfaz React, una API propia y persistencia por cuenta.

- [Abrir la aplicación](https://project-adhd-ladder-client.vercel.app)
- [API pública en Render](https://adhd-ladder-api.onrender.com/api) · [Comprobar disponibilidad](https://adhd-ladder-api.onrender.com/api/healthz)

`/api` es el prefijo de las rutas. La comprobación de disponibilidad se hace en `/api/healthz`.

| Escalera       | Qué permite hacer                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Life**       | Consultar los pasos de hoy y el total de días cerrados, el nivel de Health y la racha. También permite revelar una frase del día obtenida de DummyJSON. |
| **Activities** | Crear, renombrar, marcar, desmarcar y eliminar tarjetas de actividades cotidianas.                                                                      |
| **Learning**   | Organizar prácticas de aprendizaje con las mismas operaciones, en una lista independiente.                                                              |
| **Health**     | Registrar nutrición, sueño y movimiento. Los checks determinan el nivel de bienestar y pueden influir en la racha. Health aporta cero pasos.            |

La aplicación permite registrarse, iniciar y cerrar sesión y editar el nombre visible. Los datos propios se conservan al recargar y al iniciar sesión en otro dispositivo.

## Arquitectura MERN

- [Cliente](client/) · React, React Router, Vite y TypeScript. La interfaz consume la API con Fetch y restaura la sesión a través del perfil autenticado.
- [Servidor](server/) · Node.js 24, Express y TypeScript. La API valida entradas, comprueba identidad y propiedad y coordina las escrituras. Mongoose conecta con MongoDB Atlas.
- **Despliegue** · Vercel sirve el frontend y aplica el [rewrite para rutas internas](client/vercel.json). Render ejecuta la API. Atlas almacena los datos persistentes. npm Workspaces comparte el lockfile y los comandos de desarrollo.

## Instalación y ejecución

Se requiere **Node.js 24.x**, npm y acceso a un despliegue MongoDB que admita transacciones, como un clúster de Atlas. Desde la raíz del repositorio:

```sh
npm ci
```

Copia [client/.env.example](client/.env.example) como `client/.env.local` y [server/.env.example](server/.env.example) como `server/.env`. Completa los valores de tu entorno local.

| Variable                  | Uso                                                                                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`            | Base pública de la API. En desarrollo, `/api` usa el proxy de Vite. Para el frontend desplegado, usa `https://adhd-ladder-api.onrender.com/api`.                            |
| `PORT` y `HOST`           | Puerto y dirección de escucha de Express. En local, `3000` y `127.0.0.1`. En Render, usa el puerto asignado por la plataforma y `HOST=0.0.0.0`.                             |
| `MONGODB_URI`             | URI privada de la base autorizada. Incluye el nombre de la base de destino.                                                                                                 |
| `JWT_SECRET`              | Secreto privado de HS256. Genera al menos 32 bytes aleatorios y codifícalos como texto.                                                                                     |
| `CLIENT_ORIGIN`           | Orígenes exactos permitidos, separados por comas. El proxy local permite dejarlo vacío. Para la demo pública, el origen es `https://project-adhd-ladder-client.vercel.app`. |
| `TRUST_RENDER_FREE_PROXY` | Conserva `false` por defecto. Actívalo únicamente en el entorno Render Free con el ingreso público de Cloudflare previsto por el servidor.                                  |

Los secretos pertenecen al servidor. Las variables `VITE_` son públicas.

Para una base nueva, compila el servidor y ejecuta el aprovisionamiento sobre la base destinada al proyecto. El comando crea las colecciones y sus índices de unicidad, búsqueda y caducidad.

```sh
npm run build --workspace server
npm run db:provision --workspace server
npm run dev
```

Abre la URL que muestra Vite, normalmente `http://localhost:5173`. La API local suele escuchar en `http://127.0.0.1:3000/api`. `GET /api/healthz` puede responder aunque MongoDB no esté disponible.

| Comando                                                | Uso                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| `npm run dev:client` / `npm run dev:server`            | Ejecutar cada workspace en desarrollo.                                |
| `npm run build`                                        | Compilar cliente y servidor.                                          |
| `npm run start --workspace server` / `npm run preview` | Ejecutar el servidor compilado o previsualizar el frontend compilado. |
| `npm run lint` / `npm run format:check`                | Revisar código y formato.                                             |
| `node --test server/test/close-progress.test.mjs`      | Ejecutar las pruebas de cierre diario y racha.                        |

## API y datos

Las rutas siguientes son relativas a `/api`. Las privadas requieren `Authorization: Bearer <token>`. Las escrituras de tarjetas, Health y frases incluyen `X-Day-Token`.

| Método y ruta                                                              | Operación                                                |
| -------------------------------------------------------------------------- | -------------------------------------------------------- |
| `GET /healthz`                                                             | Estado público del proceso.                              |
| `POST /signup` · `POST /signin`                                            | Registro e inicio de sesión.                             |
| `GET /users/me` · `PATCH /users/me`                                        | Consultar el perfil propio y editar el nombre visible.   |
| `GET /progress`                                                            | Leer las tarjetas y el resumen de progreso de la cuenta. |
| `POST /progress/:ladder/cards`                                             | Crear una tarjeta en `activities` o `learning`.          |
| `PATCH /progress/:ladder/cards/:id` · `DELETE /progress/:ladder/cards/:id` | Renombrar o eliminar una tarjeta propia.                 |
| `PUT /progress/:ladder/cards/:id/check`                                    | Guardar el valor deseado del check.                      |
| `GET /health/today` · `PATCH /health/today`                                | Consultar Health y actualizar el valor de una meta.      |
| `GET /quotes/today` · `POST /quotes/today`                                 | Consultar o revelar la frase vigente.                    |

**Modelo.** `User` contiene la identidad, el hash de contraseña y la zona horaria. `Progress` contiene las tarjetas embebidas de Activities y Learning, el día activo, los acumulados y la racha. `Health` conserva los checks por cuenta y fecha durante siete días de calendario. `DailyQuote` almacena una frase vigente por cuenta, con caducidad al comenzar el siguiente día de esa cuenta.

**Por qué las tarjetas están embebidas.** Cada escalera tiene de una a cuatro tarjetas y se consulta como parte del progreso de la cuenta. Embebidas en `Progress`, las operaciones sobre tarjetas con ID estable pueden validar propiedad, límites y día activo y aplicar el cambio en una actualización atómica del documento. La eliminación retira físicamente la tarjeta y su marca actual. Los totales de días cerrados se conservan. Health y frases tienen almacenamiento separado por su ciclo de vida y caducidad propios.

**Cierre diario.** El servidor calcula el día con la zona horaria guardada al registrarse. Al acceder tras un cambio de día, consolida el día abierto, limpia las marcas para el nuevo día y recalcula la racha con los días cerrados. `dayToken` vincula la acción al día que vio la persona. `revision` coordina escrituras concurrentes y permite al cliente descartar snapshots atrasados.

**Seguridad.** La API usa bcrypt, JWT con expiración, autorización por cuenta, validación de entradas, CORS por origen permitido y límites de registro e inicio de sesión. El navegador guarda el token en `localStorage` y lo retira al cerrar sesión. Los servicios públicos usan HTTPS.

## Limitaciones y mantenimiento de la demo

- **QA-02.** En iPhone físico se observaron fallos al confirmar el alta, la edición y el borrado de tarjetas en Safari, Chrome y Edge. La causa y la verificación en E2 siguen pendientes.
- **Arranque en frío de Render.** La instancia gratuita se suspende tras 15 minutos sin tráfico entrante. La primera petición puede tardar alrededor de un minuto mientras se reactiva. Si falla durante el arranque, espera a que responda [la comprobación de disponibilidad](https://adhd-ladder-api.onrender.com/api/healthz) y vuelve a intentar la acción. [Documentación de Render Free](https://render.com/docs/free#spinning-down-on-idle)

Cuotas y condiciones consultadas el **30 de noviembre de 2026**. Son límites de los planes publicados y pueden cambiar.

| Servicio                | Condiciones y mantenimiento                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Vercel Hobby**        | Uso personal y no comercial. Incluye 100 GB de transferencia rápida y un millón de solicitudes CDN al mes. Consulta el consumo antes de publicar una nueva versión. [Plan Hobby](https://vercel.com/docs/plans/hobby) · [Planes y condiciones de uso](https://vercel.com/pricing)                                                                                                                                                                      |
| **Render Free + Hobby** | 750 horas mensuales de instancia gratuita por workspace. El plan Hobby vigente incluye 5 GB de salida y 500 minutos de compilación al mes. Vigila las cuotas en Billing. Al agotarlas puede haber cargos si hay un medio de pago o restricciones de servicio y compilación. [Instancias gratuitas](https://render.com/docs/free) · [Transferencia](https://render.com/docs/outbound-bandwidth) · [Compilación](https://render.com/docs/build-pipeline) |
| **MongoDB Atlas Free**  | Un clúster gratuito por proyecto, 0,5 GB de almacenamiento, 500 conexiones y 100 operaciones por segundo. Atlas puede pausarlo tras 30 días sin conexiones. Revisa el almacenamiento y conserva copias cuando necesites recuperar datos. Las copias gestionadas de Free están en vista previa privada. [Límites de Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)                                                  |

**Autor** · Dara Rangel · [GitHub](https://github.com/28Dara).
