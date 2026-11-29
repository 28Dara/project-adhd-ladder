# ADHD Ladder — Dossier integral v2.9

> **Documento normativo del producto · 29 de noviembre de 2026.** Consolida E1 y la decisión MERN de E2 del 27/11/2026, G-01–G-12 y DEC-01–08. Los contratos de §02 describen E1.
>
> **Precedencia de decisiones:** instrucción explícita más reciente del propietario > decisiones `[DECIDIDO]` de este dossier > plan de trabajo > propuestas `[PROP]`. Los puntos `[ABIERTO]` no autorizan implementaciones especulativas. El historial conserva su valor histórico, pero no sustituye las reglas vigentes.

**Producto:** ADHD Ladder · **Entrega:** proyecto final TripleTen, con Etapa 1 y Etapa 2 diferenciadas. El stack por etapa se define en §03.

**Corte:** 29/11/2026 · **E1:** [PR #8](https://github.com/28Dara/project-adhd-ladder/pull/8) de stage-frontend a main, reenviado por el propietario tras la corrección QA-03. Aprobación académica pendiente. **E2:** desarrollo autorizado de forma independiente en stage-fullstack, con PR separado a main, meta 11/12/2026 y cierre definitivo 14/12/2026 sin extensión. Consultar el [plan](plan-de-trabajo.md) para evidencia y calendario.

## Vigencia de arquitectura [DECIDIDO]

E1 permanece con Supabase Auth y estado en memoria. QA-03 es una corrección académica P0 de E1 dentro de DEC-08. Para E2 rigen MERN y G-01–G-12 junto con DEC-01–08 (§03). Las decisiones del propietario del 28/11 aclaran la caducidad de Health y la excepción acotada a la congelación de E1. Los contratos anteriores de SQL/RLS, fecha enviada por cliente, archivado, completación individual, racha y frases tienen el alcance E1 o histórico que indica §02.

---

## 01 · Producto y propósito

ADHD Ladder es una aplicación web de hábitos y progreso personal que convierte pequeñas acciones en escalones visibles. El usuario organiza sus metas en **Health, Activities y Learning** y observa progreso diario y acumulado en **Life**, con la metáfora de una escalera y un personaje. El diseño debe ser claro, amable y manejable.

### Problema y público

Las herramientas de productividad pueden convertir las metas en listas largas y abstractas. La propuesta es mostrar acciones concretas y reconocer avances pequeños, sin prometer eficacia terapéutica. El nombre ADHD Ladder **no implica diagnóstico, tratamiento ni eficacia clínica**. Health refleja metas autodeclaradas, no el estado médico de la persona.

### Propuesta de valor

- Acciones breves y tarjetas fáciles de marcar, añadir y gestionar.
- Áreas reconocibles y progreso diario diferenciado del histórico.
- Retroalimentación visual con paleta crema, verde y naranja; tipografías Patrick Hand y Kalam según el sistema de estilos existente.
- Experiencia accesible, responsive y consistente entre las pantallas privadas.

### Pantallas

| Pantalla | Contenido y función | Alcance vigente |
|---|---|---|
| Landing (`/`, sin sesión) | Logo, navegación pública, escalera, CTA hacia registro | Diseño aprobado |
| Sign Up / Log In | Email/contraseña, navegación de retorno, autenticación de la etapa correspondiente (§03) | Rutas públicas |
| Life (`/` con sesión o `/life`) | Hoy, total histórico, racha, días desde alta, secciones Health/Activities/Learning, frase del día | Privada. Life = Activities + Learning |
| Health (`/health`) | Semáforo textual y tres objetivos fijos | Privada; no suma pasos |
| Activities (`/activities`) | Tareas activas, pasos de hoy, total histórico, añadir y gestionar | Privada; máximo cuatro activas |
| Learning (`/learning`) | Mismas reglas de tareas y contadores que Activities | Privada; máximo cuatro activas |
| About (`/about`) | Misión del producto y presentación del autor | Pública |
| Popups | Edición de nombre, menú de tareas, diálogo de añadir, confirmaciones, tooltips | UI implementada. Alta persistente pendiente |

Las cuatro escaleras comparten criterios visuales, pero **no** necesariamente la misma maquetación interna. Las páginas públicas mantienen sus propios márgenes. Diseño responsive a partir de 320 px; consultar el frontend final aceptado, CSS y tokens vigentes (DEC-07).

### Alcance y prioridades

**[DECIDIDO] Propósito al 25 de noviembre de 2026.** MVP académico y pieza de portafolio para un grupo pequeño de usuarios de demostración. La aplicación debe cumplir la rúbrica, mostrar una implementación funcional y permitir que el desarrollador mantenga y defienda sus decisiones en una entrevista. En E1, Express aporta la base de la API y Supabase Auth gestiona la identidad. Tareas, completaciones y Health permanecen en memoria en Etapa 1. La operación remota requiere su autorización correspondiente.

| Capa de alcance | Qué comprende |
|---|---|
| Requisitos académicos | Etapa 1 exige frontend funcional y API externa mediante `fetch()`. Etapa 2 evalúa autenticación, API y persistencia propias. Ambas requieren su PR. Ver §04 y [07-AUD](07-AUD-cumplimiento-academico.md). |
| Producto esencial | Auth, aislamiento por cuenta, tarjetas, progreso, Health y los flujos aprobados por etapa. E1 conserva completaciones fechadas y archivo en memoria. E2 aplica G-03/04/11. |
| Comportamiento adicional aprobado | Racha, antigüedad, tareas iniciales y frase de sesión en E1 (§§02.6–02.10). Perfil, racha y frase diaria vigente son alcance E2 según G-10. |
| Mejoras opcionales | Pulido cosmético y controles adicionales justificados por evidencia. El plan conserva los pendientes P2. |
| Fuera del MVP | Operación comercial, pruebas de carga, Docker, WSL, analítica clínica e historial permanente de frases. E2 comparte la frase vigente entre dispositivos según G-07. |

Priorizar la conformidad académica y una versión demostrable con seguridad e integridad verificadas. Aplicar §02 a E1 y §03 a E2.

---

## 02 · Especificación funcional y lógica

**Vigencia.** Las reglas de sesión y dominio de esta sección describen E1, con antecedentes de persistencia marcados como históricos. E2 aplica G-01–G-12 y DEC-01–08 de §03. Se preservan diseño y accesibilidad según DEC-07.

### 02.1 Rutas, sesión y seguridad

`/` muestra Landing sin sesión y Life con sesión, tras completar la restauración. `/about` es pública. `/signup` y `/login` son para visitantes y mantienen la redirección a `/life` para sesiones activas. `/life`, `/health`, `/activities` y `/learning` requieren sesión y, sin ella, redirigen a `/login`. El cierre exitoso vuelve a `/`. Life en `/` y `/life` usa el mismo layout privado y estado de cuenta que las demás escaleras.

React Router gobierna la navegación. En E1, el `AuthProvider` registra, autentica y restaura sesiones con Supabase Auth. El área privada se monta por ID de cuenta y mantiene su estado durante la sesión.

### 02.2 Definiciones normativas de los contadores [DECIDIDO]

**Paso:** una completación válida de una tarea de **Activities o Learning** para una fecha calendario local concreta. Una tarea puede aportar como máximo **un paso por día**, aunque se marque repetidamente.

**Fecha local actual (`todayLocalDate`):** `YYYY-MM-DD` calculado con la fecha local del navegador. La misma referencia se usa en las vistas de progreso. La propuesta de §03 llevaría las vistas y escrituras al calendario fijo de la cuenta tras su aprobación.

**Pasos de hoy (`Your steps today`):** número de completaciones de **hoy**; puede subir y bajar al marcar/desmarcar. No es la cantidad de tarjetas creadas ni la cantidad total de hábitos configurados.

**Total histórico (`Your total steps`):** número de completaciones de **fechas estrictamente anteriores a hoy**. No incluye ninguna completación de la fecha actual. Los totales no cambian al marcar o desmarcar hoy.

**Tarjetas activas:** tareas actualmente disponibles para marcar. El máximo es cuatro en Activities y cuatro en Learning. El número de tarjetas activas no define el histórico. Si se muestra una fracción de progreso, su denominador corresponde a las tareas activas de la escalera; **no** confundirlo con `Your total steps`.

### 02.3 Fórmulas únicas de progreso [DECIDIDO]

Para cada completación válida `c`, `c.completed_date` es una fecha local `YYYY-MM-DD` y la tarea asociada pertenece a Activities o Learning.

```text
activitiesToday = nº de completaciones de Activities con completed_date === todayLocalDate
learningToday   = nº de completaciones de Learning   con completed_date === todayLocalDate
lifeToday       = activitiesToday + learningToday

activitiesTotal = nº de completaciones de Activities con completed_date < todayLocalDate
learningTotal   = nº de completaciones de Learning   con completed_date < todayLocalDate
lifeTotal       = activitiesTotal + learningTotal
```

**Interpretación de las SectionCards de Life:** la sección My Activities muestra `activitiesToday`; la sección Learning muestra `learningToday`; Life muestra la suma **de esos números**. Si Learning registra tres pasos, aporta tres, no un solo paso por existir una SectionCard.

**Health nunca aporta pasos** a estas fórmulas. Los contadores históricos incluyen completaciones de días cerrados, independientemente de si las tarjetas originales siguen visibles.

**Evitar dobles fuentes de verdad en E1:** calcular estos valores desde completaciones fechadas. E2 utiliza los acumulados de G-03 y el cierre de G-11. No crear una columna acumulada ni un estado de total persistido independiente salvo decisión arquitectónica posterior explícita. No debe ejecutarse una función de suma exactamente a medianoche.

### 02.4 Operación de las casillas [DECIDIDO]

1. **Marcar hoy:** registrar una sola completación de esa tarea en la fecha actual; el contador diario de su escalera aumenta en uno. La sección de Life y `lifeToday` se actualizan con el nuevo número; los históricos no cambian.
2. **Desmarcar hoy:** revertir la completación de esa tarea **solo para hoy**; su contador diario disminuye en uno y Life refleja la resta. Los registros de fechas anteriores permanecen intactos.
3. **No duplicar:** una misma tarea marcada varias veces en la misma fecha cuenta como máximo una vez. El contador nunca puede ser negativo.
4. **Cambio de día:** cada casilla se determina por la presencia de una completación de **la nueva fecha**. Si no existe, se muestra desmarcada, aunque la misma tarea se completara ayer. Todos los contadores diarios comienzan en cero si nadie registró pasos para ese nuevo día.
5. **Histórico por fechas:** al convertirse ayer en una fecha anterior a hoy, sus completaciones pasan **lógicamente** al total histórico. No borrar, copiar ni trasladar necesariamente esos registros.
6. **Aplicación cerrada:** si la persona no abre la app durante varios días, la próxima consulta debe producir los mismos números, sin incrementar varias veces un total almacenado.
7. **Cuentas distintas:** únicamente se cuentan completaciones del usuario autenticado; nunca las de otra cuenta.

**Precisión temporal:** el histórico es relativo a la fecha local de consulta, no una cifra que se actualice por un proceso nocturno. Cambios posteriores en zona horaria deben manejarse coherentemente, sin reinterpretar silenciosamente fechas ya guardadas; los escenarios de cambio manual de reloj o zona horaria requieren pruebas adicionales, no una nueva regla inventada.

**E1 · AUD-02-01.** Las acciones conservan el día calendario local del dispositivo y sincronizan lectura y escritura. En E2 rige G-12.4 (§03).

**DEC-07-01 [HISTÓRICO para E2].** La propuesta de persistencia validaba la fecha del cliente según DEC-07-04.

**DEC-07-02 [HISTÓRICO como contrato de persistencia E2] · Integridad temporal.** Rechazar registros fechados antes del alta. Usar la fecha real de registro de la cuenta según el contrato de fecha local y proteger los días cerrados. Al persistir un renombrado efectivo o un retiro, confirmar o revertir juntos el cambio de la tarjeta y la eliminación exclusiva de su completación de hoy, conforme a §02.6.

**DEC-07-04 [HISTÓRICO para E2] · Referencia fija de escritura.** La primera operación fechada exitosa fija para la cuenta la zona horaria detectada y declarada por el dispositivo. Durante el MVP se conserva esa referencia sin selector ni modificación posterior. La fecha capturada al realizar cada acción debe coincidir con el día calculado con el reloj del servidor tanto en la zona declarada como en la referencia fija. La referencia también determina la fecha local de alta real y protege los días cerrados. Si los días no coinciden, la escritura se rechaza sin trasladarla automáticamente a otro día. Esto puede impedir temporalmente escribir desde dispositivos con días locales distintos. La futura capa de escritura comprueba la coherencia de la fecha declarada a partir de los datos del navegador.

**Compatibilidad de zonas [HISTÓRICO para E2].** Admitir los identificadores de zona horaria que devuelven los navegadores, previa revisión técnica de su compatibilidad con el entorno de validación que se apruebe. La implementación debe respetar las comprobaciones de DEC-07-04.

### 02.5 Ejemplo vinculante: lunes → martes [DECIDIDO]

Histórico anterior al lunes: Activities 8, Learning 12, Life 20.

| Momento | Activities hoy | Learning hoy | Life hoy | Activities total | Learning total | Life total |
|---|---:|---:|---:|---:|---:|---:|
| Lunes, antes de marcar | 0 | 0 | 0 | 8 | 12 | 20 |
| Lunes, marca 1 de Activities | 1 | 0 | 1 | 8 | 12 | 20 |
| Lunes, desmarca esa tarea | 0 | 0 | 0 | 8 | 12 | 20 |
| Lunes, marca 3 de Learning | 0 | 3 | 3 | 8 | 12 | 20 |
| Martes, sin nuevos checks | 0 | 0 | 0 | 8 | 15 | 23 |

**Lectura:** el lunes, las tres marcas de Learning son progreso diario y **no** elevan Life total de 20. El martes, esas mismas tres completaciones ya son históricas, de modo que Life total es 23 y Life hoy es cero. No hubo transferencia física de datos. Si se desmarcara una de las tres tareas **antes de que termine el lunes**, el martes el histórico aumentaría solo dos.

### 02.6 Integridad del historial y gestión de tareas [DECIDIDO]

- Una tarea pertenece a una escalera (Activities o Learning) y puede completarse una vez por día.
- **[DECIDIDO] Nombre al confirmar:** al crear o renombrar con Submit, se aplica `trim()` y se convierte el primer carácter a mayúscula conservando el resto del texto tal como se escribió. Se rechaza un nombre que quede vacío. El borrador conserva el texto escrito.
- **[DECIDIDO] Renombrado efectivo:** si el nombre normalizado cambia respecto del confirmado, se conservan el ID, la escalera y el propietario. En la misma operación se elimina solo la completación de esa tarea para la fecha local actual, si existe. En ese caso, Today disminuye un paso en la escalera correspondiente y en Life. El histórico permanece intacto. Si se confirma el mismo nombre normalizado o la tarea ya está desmarcada, los contadores se mantienen. Cancel, Escape, clic exterior y envíos inválidos dejan intactas las completaciones.
- Cuentas nuevas reciben **una sola vez** las tareas de ejemplo: Activities — Gym, Read my Book, Guitar Practice; Learning — Learned something new, Studied a language, Studied music theory. No recrearlas automáticamente si el usuario las retira.
- Se permiten hasta **cuatro tareas activas por escalera**. Cuando queda una, Settings oculta **Delete Card** y la operación rechaza su retiro. La vista admite un estado vacío si ocurre por carga, error, importación o datos preexistentes.
- **[DECIDIDO en E1] Retiro mediante `archived_at`.** Confirmar **Delete Card** registra la fecha de archivado, conserva la tarea con su ID, propietario y escalera y la quita de la lista activa. El retiro preserva el registro físico y las completaciones históricas. La confirmación de 06B-05 aplica al estado en memoria.
- **[DECIDIDO en E1] Completación de hoy al retirar.** En la misma actualización que establece `archived_at`, se elimina solo la completación de esa tarea de la fecha local actual, si existe. Today baja un paso en su escalera y en Life cuando la tarjeta estaba marcada. Total permanece intacto. Cancel, Escape y el clic exterior conservan la tarjeta y sus completaciones.
- Las archivadas quedan fuera del límite de tareas activas y se mantienen disponibles para contar el historial. Las operaciones ordinarias de marcar, renombrar y retirar requieren una tarea activa. Una tarjeta nueva recibe un ID propio, aunque su nombre coincida con el de una archivada. La restauración queda fuera del alcance.

### 02.7 Health — progresión diaria [DECIDIDO en 07-10A]

Los tres objetivos diarios son **Good Nutrition, Good Sleep y Daily Movement**. Cada fecha empieza con las tres casillas desmarcadas. El nivel efectivo se comparte entre Health y el círculo de Life. Los objetivos aportan cero pasos.

| Nivel | Color | Descripción |
|---|---|---|
| 3 | Verde | You're doing great! |
| 2 | Amarillo | You got it, keep it up! |
| 1 | Naranja | Good start, but could be better |
| 0 | Rojo | Take a look at your health! |

En E1, una cuenta nueva empieza en rojo. Para E2, el estado inicial y su descenso se rigen por G-12.2 (§03). En un día sin interacciones, el nivel efectivo es el nivel final del día anterior menos uno, con mínimo de cero. Cada día adicional sin interacción resta un nivel hasta llegar a rojo. Con la primera interacción del día, el número de casillas actualmente marcadas pasa a determinar todo el nivel. Desmarcar las tres deja el día en rojo.

La ausencia de un registro diario representa un día sin interacción. Un registro con tres valores `false` representa un día con interacción y cero marcas. Conservar esa diferencia por fecha y cuenta. En Etapa 1, los registros residen en la sesión privada en memoria y se pierden al recargar, cerrar sesión o cambiar de cuenta.

La vista de Health resalta la descripción del nivel efectivo. Para verde o amarillo muestra «Your health is on track!». Para naranja o rojo muestra «Your streak is at risk!». En ambos casos incluye «Be honest with yourself.».

### 02.8 Racha [DECIDIDO en 07-10A]

En E1, Life calcula la racha con **días cerrados**, hasta ayer. Para E2, el cierre se rige por G-11.4 y G-12.4 (§03). La racha acumulada permanece durante el día abierto y se evalúa al cambiar de fecha.

- Health naranja o rojo al cierre reinicia la racha, aun si hubo pasos.
- Con Health verde o amarillo, un día con al menos un paso en Activities o Learning suma un día a la racha.
- Con Health verde o amarillo y cero pasos, la racha se mantiene sin sumar si el día anterior tuvo pasos. Dos días consecutivos sin pasos reinician la racha.

**Días en la escalera** cuenta los días calendario desde el registro, incluido el primero. Today y Total siguen las fórmulas de §02.3.

### 02.9 Antecedente de persistencia [HISTÓRICO para E2]

La tabla conserva el diseño anterior. G-03 y G-11 definen el modelo conceptual y el cierre en E2 (§03). El esquema físico está pendiente de diseño.

| Datos | Contrato |
|---|---|
| Cuenta | Identidad estable y fecha real de alta. Aislamiento por propietario. Siembra única y referencia fija de escritura según DEC-07-04. |
| Tareas | ID estable, escalera, título y estado de archivo. Mantener el histórico de tareas retiradas y el límite de activas de §02.6. |
| Completaciones | Una por tarea y fecha. Aplicar las reglas de propiedad y la atomicidad de renombre y archivo de §02.6. |
| Health | Un registro por cuenta y fecha tras la primera interacción. Mantener independencia entre objetivos y conservar el registro con tres valores `false`. |
| Derivados | Today, Total, Health, racha y días desde alta se calculan a partir de los registros fuente. |

Las fechas de acción son días calendario `YYYY-MM-DD`. Las fechas de alta, creación y archivo son instantes. Estas representaciones pertenecen al antecedente y no fijan el modelo físico de E2.

### 02.10 Quotes API — requisito externo de Etapa 1

La API de frases de terceros se consume mediante `fetch()` en `client/src/utils/quotesApi.ts`, con respuesta verificada y tipada, transformación al tipo interno `Quote`, carga, error con reintento y estado vacío.

**Proveedor [DECIDIDO]** — DummyJSON, mediante `https://dummyjson.com/quotes/random`. Se consulta directamente desde el navegador, sin credenciales ni datos de cuenta. La respuesta debe contener `id` numérico, `quote` y `author` de texto. La aplicación conserva el texto original y lo muestra como texto plano. Se verifica CORS (intercambio de recursos entre orígenes) desde el navegador.

**Interacción aprobada** — Si la fecha local carece de frase asignada, Life muestra «Today's quote for you is...» y «Click to reveal». Solo se solicita una frase a DummyJSON al pulsar el botón. Al revelarla, desaparecen título y botón y se muestra solo la frase. Se conservan los estados de carga, error, vacío y reintento. Las respuestas de otro día o cuenta se descartan.

**Prevención de repeticiones [DECIDIDO]** — Comparar cada frase recibida con las revelaciones exitosas de la cuenta durante hoy y los seis días calendario locales anteriores. Se considera repetición si coincide el identificador o el texto al ignorar mayúsculas, minúsculas y espacios redundantes. Conservar el texto original al mostrarlo. Solicitar alternativas de forma secuencial y mantener la carga hasta obtener una frase válida y diferente o alcanzar cinco solicitudes totales por intento. Si las cinco se repiten, informar y permitir un reintento manual. Una frase revelada hace siete días o más vuelve a ser elegible.

**[DECIDIDO] Alcance del MVP.** La frase y la ventana de comparación se mantienen en memoria de la sesión privada. Recargar, cerrar sesión o cambiar de cuenta reinicia esa memoria. El antiguo DEC-07-03 de historial persistente es histórico. En E1, DummyJSON y su gestión de errores siguen en el navegador. En E2, G-07 y DEC-03 gobiernan la frase vigente y 07-08 se reformula para implementarla.

### 02.11 Estado, persistencia y accesibilidad

- Mantener el estado compartido de las rutas privadas y los borradores en React. Tareas, completaciones y Health viven en memoria durante la sesión privada en Etapa 1. Los hooks usan utilidades tipadas y los componentes se encargan de la presentación.
- Funciones puras para fechas, progreso, Health y racha. UI consistente en Life/Activities/Learning desde la misma fuente de completaciones por usuario y fecha.
- Aislamiento en todas las consultas privadas, verificado con dos cuentas. Controlar carreras de solicitudes, respuestas antiguas tras cambio de cuenta y resultados desconocidos. En E2 aplicar confirmación y reconciliación de G-05 y DEC-04.
- Accesibilidad: `button`, `a`, `label`, teclado, foco visible, estados de carga/error, indicadores de color acompañados de texto, popups cerrables y formularios con validación.
- Responsive a partir de 320 px sin desbordamiento horizontal; no ocultar overflow como remedio para fallos de maquetación.

---

## 03 · Tecnologías, arquitectura y diseño

### E1 · Stack y responsabilidades vigentes [DECIDIDO]

| Capa | Responsabilidad actual |
|---|---|
| Cliente React, TypeScript, Vite y React Router | Presentación, formularios, guardas y estado en memoria por cuenta. Funciones puras de fechas, progreso, Health y racha. |
| Supabase Auth | Registro, inicio y cierre de sesión y restauración en el cliente mediante `@supabase/supabase-js`. |
| Express y TypeScript | Fundación de API con `GET /api/healthz`, respuestas JSON, manejo centralizado de errores y proxy Vite en desarrollo. |
| DummyJSON | Frase externa solicitada directamente por el navegador con Fetch, según §02.10. |

[La referencia Around `5d7db78`](https://github.com/28Dara/web_project_around_full/tree/5d7db784f0443a4c9f72a6b24515f2b217c5fe67) aporta contexto histórico para la organización de cliente y servidor.

### Organización vigente [DECIDIDO]

```text
project-adhd-ladder/
  client/
    src/                         # conserva las carpetas actuales
    public/
    index.html
    package.json
    tsconfig*.json
    vite.config.ts
    .env.example
  server/
    src/
      app.ts
      middleware/
      routes/
        index.ts
      utils/
    package.json
    tsconfig.json
    .env.example
  docs/
  .agents/
  AGENTS.md
  package.json
  README.md
  .gitignore
```

El frontend vive en el workspace `client/` con su entrada HTML, assets, configuración y ejemplo de entorno. Conserva sus módulos internos bajo `client/src/`. El lockfile de npm permanece en la raíz.

La base de 07-EXP vive en el workspace `server/`. `src/app.ts` inicia Express y monta el router de `src/routes/index.ts` bajo `/api`. `src/middleware/error-handler.ts` y `src/utils/errors.ts` definen las respuestas de error JSON. En desarrollo, Vite reenvía `/api` al puerto configurado mediante `PORT`, con `3000` como valor predeterminado. Ambos procesos leen el puerto del entorno o de `server/.env`.

### E2 · Arquitectura MERN y transición [DECIDIDO]

Plan B aprobado el 27/11/2026. React, TypeScript, Vite y React Router; Node.js 24, Express y TypeScript; MongoDB Atlas y Mongoose; autenticación propia con bcrypt y JWT. Se conservan npm Workspaces, DummyJSON, Vercel para frontend, ESLint y Prettier. Hosting del backend [ABIERTO]; Render permanece [PROP]. Conservar el diseño aprobado y reutilizar la estructura y código compatible. Around sirve de referencia.

Se preservan las [migraciones SQL](../supabase/migrations/) y su [guía histórica](../supabase/tests/07-01-task-integrity.md). El diseño preliminar de `92643be` y el plan anterior a 07-PRES (`a04c426`) quedan como antecedentes. La arquitectura conceptual de esta sección no aprueba esquemas físicos ni sustituye la [rúbrica E2](Etapa_2_checklist.md).

**Procedencia y precedencia.** G-01–G-11 se reproducen de «ADHD Ladder — Consolidación arquitectónica de Etapa 2» (27/11/2026, `Pasted text(20261129-003156).txt` citado en la fuente), aprobado por el propietario y recuperado en `proyecto/ADHD-Ladder-transicion-MERN-2026-11-28.md` del paquete `ADHD-Ladder-consolidacion-E2`. G-12 y la aclaración de Health se aprobaron posteriormente. DEC-01–02 y DEC-04–08 fueron aprobadas por el propietario; DEC-03 se resolvió por delegación explícita. G-12.3 resuelve el tratamiento de cuentas existentes. DEC-03 precisa la caída inicial por fecha de alta y la expiración lógica. DEC-08 especifica la excepción para QA-03. La decisión del propietario del 29/11 permite avanzar con el modelo de G-09. El diseño técnico sigue pendiente.

### G-01 — Health

Health tiene una responsabilidad independiente: reflejar el nivel de salud correspondiente a cada fecha.

#### Comportamiento

- Tres objetivos diarios independientes: Good Nutrition, Good Sleep y Daily Movement.
- Cuatro niveles: rojo, naranja, amarillo y verde.
- Cada nuevo día comienza con las tres casillas desmarcadas.
- Sin nuevas interacciones, el indicador desciende un nivel por día hasta llegar a rojo.
- La primera interacción sustituye el nivel heredado por el correspondiente a los checks de hoy.
- Desmarcar explícitamente los tres objetivos establece el nivel rojo.
- Un día sin interacción no equivale a un día con tres valores explícitamente desmarcados.

#### Persistencia aprobada

Modelo B:

- Un registro por usuario y fecha de interacción.
- Almacenar los tres valores booleanos.
- Calcular el color dinámicamente.
- Eliminar registros de siete días de antigüedad mediante TTL.
- No almacenar el color como información redundante.
- No generar registros por el simple transcurso de los días.

Health no administra la racha, no aporta pasos y no necesita conocer el estado de Life.

**Justificación:** preservar el comportamiento funcional aprobado, evitar almacenamiento innecesario y mantener la independencia de responsabilidades.

---

### G-02 — Calendario de la cuenta

- La zona horaria se establece durante el registro de la cuenta.
- Permanece fija aunque el usuario viaje o cambie de dispositivo.
- Express utiliza esa zona para determinar la fecha actual.
- El cambio de día ocurre a medianoche según el calendario registrado.
- Todas las escaleras y la frase diaria comparten la misma referencia temporal.
- Se respetan los cambios naturales de horario de la zona registrada.

No se requieren geolocalización, detección de viajes, comprobaciones de ubicación física ni mecanismos antitrampas avanzados.

**Justificación:** proporcionar un calendario coherente, intuitivo y compartido por toda la aplicación.

---

### G-03 — Contadores diarios e históricos

Activities y Learning administran sus propios contadores.

#### Today Steps

Corresponde al número de tarjetas actualmente marcadas durante el día abierto.

Puede aumentar o disminuir según las casillas marcadas y desmarcadas.

#### Total Steps

Corresponde a los pasos acumulados de todos los días cerrados.

- Nunca disminuye por modificaciones ordinarias de tarjetas.
- No se reinicia.
- No depende de los nombres de las tarjetas.
- No depende de que las tarjetas originales sigan existiendo.
- No incluye los pasos del día abierto.

#### Life

- Life Today Steps = Activities Today Steps + Learning Today Steps.
- Life Total Steps = Activities Total Steps + Learning Total Steps.

No se guardarán contadores duplicados de Life cuando puedan calcularse directamente a partir de las otras escaleras.

#### Persistencia aprobada

Modelo A: contadores acumulados.

Se conserva:

- Fecha activa.
- Tarjetas actuales.
- Checks actuales.
- Total histórico acumulado de Activities.
- Total histórico acumulado de Learning.

Al cambiar de día, los checks se incorporan al histórico y las tarjetas se desmarcan.

No se conserva un historial permanente de completaciones, tareas eliminadas ni cantidades de pasos por fecha.

**Justificación:** ADHD Ladder necesita conocer cuánto ha avanzado el usuario, no reconstruir todas las acciones que produjeron ese avance.

---

### G-04 — Tarjetas de Activities y Learning

#### Comportamiento

- Tres tarjetas predeterminadas al crear la cuenta.
- Mínimo una y máximo cuatro tarjetas activas por escalera.
- Las tarjetas iniciales son placeholders modificables.
- El usuario puede crear, renombrar y eliminar tarjetas.
- Renombrar efectivamente una tarjeta elimina su check actual.
- Renombrarla con un nombre equivalente conserva su check.
- Eliminar una tarjeta marcada reduce Today Steps.
- Ninguna modificación altera los pasos históricos.
- La eliminación es física, sin archivado.

#### Persistencia aprobada

Modelo B: tarjetas agrupadas como subdocumentos dentro de su respectiva escalera.

Cada tarjeta conserva únicamente la información necesaria para su identificación, presentación y funcionamiento actual.

No se conservan tarjetas archivadas, nombres históricos ni completaciones individuales.

La organización física definitiva de estas escaleras se establece en G-11.3.

**Justificación:** las tarjetas están naturalmente limitadas a ocho por usuario entre ambas escaleras, por lo que no necesitan documentos independientes para satisfacer las necesidades del producto.

---

### G-05 — Comunicación Full Stack

Se utilizarán actualizaciones confirmadas.

#### Flujo

1. React solicita una modificación a Express.
2. Express valida la solicitud.
3. MongoDB guarda los cambios.
4. Express devuelve el estado confirmado.
5. React actualiza la interfaz utilizando esa respuesta.

#### Manejo de errores

- No mostrar una modificación como guardada antes de recibir confirmación.
- Conservar los borradores cuando falle una operación.
- Permitir reintentar cuando corresponda.
- Si una interrupción de conexión impide conocer el resultado real de una escritura, reconciliar el estado con el servidor.
- Evitar peticiones adicionales innecesarias.

No se implementarán actualizaciones optimistas inicialmente.

**Justificación:** reducir complejidad, evitar estados inconsistentes y favorecer una implementación fácil de comprender y mantener.

---

### G-06 — Seguridad proporcional al MVP

Se mantienen los requisitos académicos y las medidas necesarias para proteger las cuentas.

#### Incluido

- Hash de contraseñas con bcrypt.
- JWT y expiración.
- Autenticación y autorización.
- Aislamiento de datos por propietario.
- Validación de entradas.
- Protección de variables de entorno.
- Rate limiting.
- Manejo seguro de errores.
- HTTPS.
- Integridad básica de las operaciones.

#### Excluido

- Sistemas antitrampas avanzados.
- Detección de VPN.
- Verificación de ubicación física.
- Auditoría avanzada de actividad.
- Mecanismos destinados exclusivamente a impedir que un usuario manipule su propio progreso.

El carácter académico del proyecto no elimina la responsabilidad de proteger las credenciales y los datos de los usuarios.

**Justificación:** mantener una seguridad adecuada al producto y a la rúbrica sin dedicar recursos a amenazas ajenas al alcance del MVP.

---

### G-07 — Frases motivacionales

#### Comportamiento

- DummyJSON permanece como proveedor externo.
- Una frase diaria por cuenta.
- La misma frase está disponible desde todos los dispositivos.
- Una nueva frase queda disponible a medianoche según G-02.
- La frase anterior deja de estar vigente y se elimina.
- El usuario debe revelar la nueva frase mediante la interacción correspondiente.

#### Persistencia aprobada

Modelo C simplificado:

- MongoDB conserva únicamente la frase vigente por usuario.
- No se conserva un historial de frases.
- No se garantiza la ausencia de repeticiones entre días.
- No se almacena una nueva frase si el usuario no la solicita.

La eliminación física podrá gestionarse mediante TTL o reemplazo seguro del registro anterior, según el diseño técnico aprobado.

La aplicación debe dejar de considerar vigente la frase anterior desde medianoche, aunque su eliminación física se produzca posteriormente.

**Justificación:** garantizar consistencia entre dispositivos sin acumular información innecesaria.

---

### G-08 — Metodología y planificación

Se adapta el plan de trabajo existente en lugar de crear otro desde cero.

#### Reglas

- Conservar los identificadores de objetivos que sigan siendo útiles.
- Reformular los objetivos incompatibles con la arquitectura aprobada.
- Retirar o identificar como históricos los contratos sustituidos.
- Trabajar mediante objetivos pequeños, medibles y verificables.
- Mantener autorización explícita para operaciones Git.
- Reutilizar evidencia válida de objetivos anteriores.

#### Knowledge Graph

Understand Anything debe utilizarse para:

- Localizar archivos, funciones y dependencias relevantes.
- Reducir la cantidad de contexto necesario.
- Evitar revisar repetidamente todo el repositorio.
- Identificar el impacto de modificaciones.
- Dividir auditorías extensas en bloques verificables.
- Reutilizar revisiones previamente aprobadas mientras sigan vigentes.

El grafo no sustituye la inspección del código cuando sea necesario comprobar una implementación.

Debe verificarse su vigencia respecto al estado del repositorio.

#### Skills

Cada prompt de desarrollo debe indicar únicamente las skills relevantes para el objetivo.

#Creator, #Guardian y #Dev deben aplicar los principios correspondientes cuando ayuden a mejorar la planificación, revisión o implementación.

**Justificación:** ahorrar tokens, evitar duplicaciones y mantener una trazabilidad clara.

---

### G-09 — Cumplimiento académico

Se conserva el almacenamiento agrupado de tarjetas, evitando copiar innecesariamente la arquitectura de Around.

El README deberá justificar:

- El límite de cuatro tarjetas por escalera.
- La relación entre tarjetas, checks y contadores.
- Las ventajas de las actualizaciones atómicas.
- La reducción de documentos y consultas.
- Las operaciones CRUD sobre subdocumentos.
- La autorización por propietario.
- La separación de responsabilidades en el código.

La rúbrica no establece expresamente que cada tarjeta deba ser un documento independiente.

El 29/11/2026 el propietario aceptó el riesgo académico del modelo con tarjetas embebidas y autorizó avanzar sin esperar confirmación adicional. Sigue siendo obligatorio demostrar CRUD, eliminación y protección de registros ajenos conforme a la rúbrica. Cualquier evaluación del supervisor o de TripleTen se registra cuando exista evidencia.

La justificación en README no sustituye el cumplimiento efectivo de la rúbrica.

**Justificación:** defender una arquitectura específica para ADHD Ladder, técnicamente razonada y compatible con los objetivos académicos.

---

### G-10 — Alcance del MVP

La prioridad es completar y aprobar Etapa 2.

#### Incluido

- Autenticación propia.
- Persistencia MongoDB.
- Perfil.
- Tarjetas.
- Contadores diarios e históricos.
- Health.
- Racha de Life.
- Frase diaria.
- Seguridad básica.
- Cumplimiento académico.
- Despliegue y documentación.

#### Excluido

- Estadísticas mensuales.
- Promedios de pasos.
- Historial detallado de progreso.
- Mejoras visuales adicionales.
- Actualizaciones optimistas.
- Optimización avanzada.
- Sistemas antitrampas.
- QA-02.

#### QA-02

Incidencia observada en dispositivos iOS utilizando Safari, Chrome y Edge:

- Los popups se abren.
- Los campos permiten escribir.
- Determinadas confirmaciones de creación y edición no funcionan correctamente.
- La confirmación de eliminación tampoco funciona correctamente.

La causa todavía no está confirmada.

QA-02 queda excluido expresamente del MVP académico y se retomará únicamente después de la aprobación del proyecto por TripleTen, como mejora de calidad y valor curricular.

Debe conservarse como limitación conocida.

**Justificación:** evitar que mejoras adicionales comprometan la entrega académica.

---

### G-11 — Racha de Life y coordinación del cierre diario

Esta sección incorpora las decisiones definitivas sobre la racha, la comparación de totales, el almacenamiento compartido y el cierre bajo demanda.

#### G-11.1 — Reglas funcionales

La racha pertenece exclusivamente a Life.

| Pasos del día cerrado | Health | Resultado |
|---|---|---|
| Uno o más | Cualquier color | Incrementar racha en uno |
| Cero | Verde o amarillo, ayer hubo pasos | Mantener racha |
| Cero | Verde o amarillo, ayer no hubo pasos | Reiniciar racha |
| Cero | Naranja o rojo | Reiniciar racha |

**Los pasos tienen prioridad absoluta sobre Health.**

Health únicamente interviene cuando el usuario termina un día sin pasos.

Se permite un único día consecutivo de descanso protegido por Health.

Dos días consecutivos sin pasos reinician la racha. Por consiguiente, tres días completos sin actividad también implican su pérdida.

La racha se evalúa sobre días cerrados. Las acciones realizadas durante el día abierto todavía no consolidan un incremento de racha.

Esta regla sustituye expresamente la versión del PR #8 en la que Health podía impedir el incremento de racha incluso cuando existían pasos.

#### G-11.2 — Evaluación mediante comparación de totales

Life no necesita conocer las tarjetas, sus nombres o sus checks individuales.

Su responsabilidad consiste en determinar si existió progreso.

Se adopta la propuesta del propietario de comparar los totales acumulados.

Ejemplo:

- Total Steps del cierre anterior: 33.
- Total Steps después del nuevo cierre: 38.
- Resultado: hubo progreso y la racha aumenta en uno.

Si ambos totales permanecen iguales, Life aplica las reglas de descanso y Health.

La comparación debe corresponder a un único día evaluado. No debe interpretarse el progreso acumulado de varios días como si perteneciera a uno solo.

#### G-11.3 — Arquitectura combinada

Se aprueba un documento de progreso compartido por usuario.

Este documento agrupa la información de Activities, Learning y Life, manteniendo sus responsabilidades independientes en el código.

Contenido conceptual:

**Progress**

- Identificador del propietario.
- Fecha activa compartida.

**Activities**

- Tarjetas actuales.
- Checks actuales.
- Total histórico acumulado.

**Learning**

- Tarjetas actuales.
- Checks actuales.
- Total histórico acumulado.

**Life**

- Racha acumulada.
- Referencia del total del último cierre evaluado.
- Indicador de si el último día evaluado tuvo pasos.

La fecha activa compartida podrá actuar también como referencia del último cierre, evitando almacenar una fecha redundante, siempre que el diseño garantice que todos los cambios se confirmen conjuntamente.

No se necesita almacenar Life Today Steps ni Life Total Steps como contadores independientes.

Health y las frases conservan su almacenamiento independiente y sus respectivas reglas de caducidad.

#### G-11.4 — Cierre bajo demanda

Se aprueba expresamente el cierre bajo demanda en lugar de un proceso automático ejecutado a medianoche.

Cuando Express recibe una solicitud que necesita consultar o modificar el progreso:

1. Determina la fecha actual según G-02.
2. Comprueba si existe un día pendiente de consolidar.
3. Consolida los pasos guardados de Activities y Learning.
4. Life compara el nuevo total acumulado con su referencia anterior.
5. Evalúa la racha utilizando las reglas de G-11.1.
6. Resuelve los posibles días intermedios sin actividad.
7. Reinicia los checks correspondientes.
8. Actualiza la fecha activa y el estado de Life.
9. Guarda conjuntamente los cambios.
10. Devuelve el estado actualizado o continúa con la operación solicitada.

No es necesario mantener un proceso ejecutándose diariamente para todas las cuentas.

Si el usuario permanece varios días sin abrir la aplicación, la recuperación debe producir el mismo resultado que habría producido la evaluación diaria.

#### Ejemplo de inactividad

El usuario tiene:

- 33 pasos históricos.
- Tres pasos marcados durante el día abierto.
- Una racha de diez días.

Si cierra la aplicación y regresa una semana después:

- Los tres pasos previamente guardados deben incorporarse al histórico.
- Total Steps debe ser 36.
- Today Steps debe comenzar en cero.
- La racha debe haberse reiniciado por los días de inactividad.

No deben perderse pasos por el hecho de que el usuario no haya abierto la aplicación.

#### G-11.5 — Garantías de integridad

El cierre diario debe ser indivisible desde la perspectiva de la información persistida.

Debe evitarse:

- Sumar dos veces los mismos pasos.
- Perder pasos previamente guardados.
- Incrementar dos veces la racha por el mismo día.
- Reiniciar checks antes de conservar su progreso.
- Mezclar totales correspondientes a fechas distintas.
- Dejar desactualizada la referencia utilizada por Life.
- Aceptar acciones del nuevo día sin resolver previamente el cierre correspondiente.

La arquitectura compartida permite realizar el cierre mediante una actualización atómica de un documento MongoDB.

La condición de actualización deberá verificar que la fecha y el estado de origen continúan siendo válidos, evitando que solicitudes simultáneas o cambios concurrentes produzcan consolidaciones incorrectas.

Si la aplicación permanece inactiva durante un periodo que supera la conservación de registros de Health, la racha puede resolverse mediante las reglas de inactividad aprobadas, sin recuperar información histórica eliminada.

#### G-11.6 — Conectividad

Los pasos confirmados y almacenados en MongoDB deben conservarse aunque el usuario cierre la aplicación o pierda conexión.

Las modificaciones que nunca llegaron al servidor o no pudieron confirmarse no deben presentarse como guardadas.

No se incluye sincronización offline avanzada.

#### Alternativas descartadas

- Historial permanente de pasos diarios.
- Historial permanente de completaciones individuales.
- Reconstrucción completa de la racha desde el registro.
- Dependencia de Life respecto a los checks individuales.
- Documentos independientes coordinados mediante transacciones para el cierre de Activities, Learning y Life.
- Procesos automáticos programados a medianoche para todas las cuentas.

**Justificación general:** mantener almacenamiento constante, reducir dependencias innecesarias y representar el progreso mediante contadores acumulados, con un cierre sencillo y consistente.

---

### Arquitectura conceptual E2

La propuesta contempla cuatro grupos principales de información:

#### Users

Responsabilidad:

- Identidad.
- Credenciales.
- Perfil.
- Fecha de registro.
- Zona horaria fija.

#### Progress

Responsabilidad:

- Fecha activa compartida.
- Activities y sus tarjetas.
- Learning y sus tarjetas.
- Contadores acumulados.
- Estado mínimo de la racha de Life.

Un documento de progreso por cuenta.

#### Health

Responsabilidad:

- Objetivos diarios por cuenta y fecha.
- Información necesaria para calcular los cuatro niveles.
- Caducidad de siete días.

#### Daily Quotes

Responsabilidad:

- Frase vigente por cuenta.
- Fecha correspondiente.
- Caducidad.

Sin historial permanente.

Los nombres definitivos de las colecciones, schemas, campos, controladores y rutas deberán establecerse durante el diseño técnico.

---

### G-12 — Decisiones del supervisor aprobadas el 27/11/2026

**G-12.1 — Propiedad y 403 en tarjetas.** La tarjeta se localiza por su `_id` en todos los documentos de Progress (índice multikey). Si no existe: 404. Si existe y pertenece a otro usuario: 403. Si pertenece al usuario autenticado: se aplica la operación. El propietario siempre sale del JWT, nunca del cuerpo de la petición.

**G-12.2 — Nivel inicial de Health.** Una cuenta sin ningún registro de Health muestra amarillo. Desde la primera interacción, el nivel pasa a depender de los checks de ese día, según G-01. Ausencia de registro y registro explícitamente vacío siguen siendo distintos (G-01). Si la cuenta nunca interactúa, el amarillo inicial desciende un nivel por día según G-01: día 1 amarillo, día 2 naranja, día 3 rojo, sin descenso posterior por debajo de rojo.

**G-12.3 — Cuentas de Supabase.** Las cuentas actuales son de prueba y no se migran. En Etapa 2 se crean cuentas nuevas con autenticación propia. La producción de Etapa 1 (rama `stage-frontend`, Supabase) no se modifica hasta que Etapa 2 esté verificada. No eliminar Supabase remoto durante la transición.

**G-12.4 — Invariantes del servidor.**
- La fecha del día siempre la determina el servidor con la zona de la cuenta (G-02); el cliente no la envía.
- Toda escritura sobre el día abierto filtra por `activeDate == hoy`; si no coincide, se ejecuta el cierre (G-11.4) y se reintenta.
- La lógica del cierre vive en una función pura, con pruebas para: 33→36 pasos tras una semana, los cuatro casos de racha y varios días vacíos.

### Garantías técnicas DEC-01–08

Los DEC-07-01/02/03/04 históricos de SQL de §02 se distinguen del **DEC-07 visual** vigente aquí.

- **DEC-01 — Concurrencia (aprobada).** Usar actualizaciones atómicas condicionadas para operaciones simples; cuando el resultado dependa de una lectura previa, validar estado esperado o versión equivalente y reintentar de manera acotada tras releer. Todas las escrituras que puedan invalidar el cierre deben participar en la garantía, no únicamente el propio cierre. Probar límites de tarjetas y cierre simultáneo; no imponer una versión a toda operación si otra condición basta.
- **DEC-02 — Health y Progress (aprobada).** Mantener almacenamiento independiente. Coordinar cierre, lecturas y escrituras de Health para que no se evalúe un día con información obsoleta ni se escriban checks en días cerrados. Decidir el mecanismo mínimo durante el diseño técnico. Una transacción que solo lee Health y escribe Progress no demuestra por sí sola coordinación con todos los escritores: verificar conflictos y pruebas reales. No fusionar colecciones ni imponer transacciones globales.
- **DEC-03 — Caducidad (resuelta por delegación).** Express determina la vigencia lógica mediante la zona fija de la cuenta; MongoDB realiza limpieza física nativa. Health conserva registros por fecha de interacción durante siete días de calendario, con expiración derivada de la fecha local del registro + siete días a medianoche local como opción técnica simple; no asumir 168 horas en cambios de horario. Usar un campo fecha BSON de expiración y un índice TTL apropiado (detalle sujeto al diseño de schemas). Daily Quotes conserva solo la vigente por cuenta; reemplazo seguro o TTL según G-07, sin exigir ambos. No mostrar una frase vencida aunque su documento siga presente. Ni Users ni Progress tienen caducidad automática. Si no hay Health vigente, calcular el nivel con G-01/G-12.2 y la fecha de alta: día de alta amarillo, siguiente naranja, tercero y posteriores rojo en ausencia de interacción vigente; una cuenta antigua no vuelve a amarillo por TTL. En recuperación de varios días no perder los pasos del día abierto; si hay dos días consecutivos cerrados sin pasos, la racha final es cero y no hace falta recuperar Health ya eliminado. Verificar bordes de expiración y cambios de horario. No crear cron, Redis, ni historial adicional.
- **DEC-04 — Idempotencia (aprobada).** Para checks recibir el booleano deseado, no invertir a ciegas. Mantener interacción visual; actualizar UI solo al confirmar servidor. Reconciliar resultado desconocido antes de reintentar, especialmente altas; no repetir automáticamente una acción del día anterior en el nuevo día. No enviar la fecha como autoridad del cliente; diseñar precondición/versión opaca o estrategia equivalente si es necesaria para detectar una intención obsoleta. No crear un historial de peticiones por defecto.
- **DEC-05 — Registro consistente (aprobada).** Garantizar exactamente un Progress por usuario, tres tarjetas por escalera inicializadas una sola vez, sin sobrescribir progreso existente. Resolver con transacción o inicialización recuperable e idempotente según diseño; no exponer una cuenta utilizable con recursos incompletos. No crear Health/Quote sin interacción.
- **DEC-06 — Seguridad e índices (aprobada).** Validar entradas en runtime, lista explícita de campos y tipos, IDs y zona horaria válida; no pasar cuerpos arbitrarios a consultas. bcrypt con límite de 72 bytes (no caracteres), mínimo de contraseña según rúbrica y factor de trabajo inicial recomendado >=10 sujeto a medición. JWT con expiración y payload limitado al ID según rúbrica; secretos fuera del cliente y logs; hash nunca en respuestas. Usar localStorage/Authorization conforme E2-C17, reconocer riesgo XSS, recuperar sesión y borrar token inválido; no añadir refresh tokens por defecto. Rate limiting en signup/signin, HTTPS, CORS origen real, errores centralizados sanitizados. Propiedad desde JWT, 403/404 según G-12.1 y revalidar owner en escritura; error ajeno sin contenido/propietario. Índices de unicidad para email, Progress por owner, Health por owner/fecha y frase vigente por owner; índices de búsqueda por ID embebido según G-12.1. No confiar en multikey único para impedir IDs repetidos dentro del mismo documento; validar integridad de identificadores entre ambas escaleras. Probar dos cuentas, concurrencia y errores negativos. Índices y nombres definitivos quedan al diseño técnico.
- **DEC-07 — Diseño (aprobada).** La última versión del frontend aceptada por el propietario, componentes, CSS y tokens vigentes son la referencia visual; mockups históricos no normativos. No restaurarlos ni rediseñar durante MERN. No eliminar activos del repositorio por esta decisión.
- **DEC-08 — Separación académica (aprobada).** QA-03 P0 se corrige exclusivamente en E1, preservando sus reglas y Supabase; no adelantar G-01–G-12 a E1. La corrección requerida y su publicación autorizada para reenviar PR #8 son una excepción acotada a la congelación de E1 en G-12.3; no cambiar proveedor, rama de producción, datos ni arquitectura MERN allí. Mantener E2 aislada; QA-02 se retoma tras aprobación académica final.

### Diseño técnico pendiente y evidencia académica

Resolver campos y schemas, índices, validaciones, rutas y códigos REST, firma de la función pura de cierre, coordinación de escritores de Health y Progress, bordes de expiración y medianoche, reintentos, recuperación de registro, persistencia de frase entre dispositivos y hosting backend. G-09 requiere evidencias del CRUD embebido en la entrega. Consultar [07-AUD](07-AUD-cumplimiento-academico.md) para E2-C09 y la excepción pública sin datos E2-M05, E2-C17, E2-C19, E2-C21 (perfil protegido), E2-D05 y los criterios de CRUD, propiedad y README. La revisión del supervisor y la aceptación de TripleTen se registran cuando exista evidencia.

### Assets y calidad visual

Ilustraciones de producción en WebP, iconos/logo en SVG según conveniencia, decoración y fondos en CSS, textos y botones accesibles en HTML. Las fuentes preferidas son Patrick Hand y Kalam, con fallback de sistema. Mantener el frontend final aceptado y el estilo orgánico sin introducir imágenes de texto innecesarias. Conservar los mockups como evidencia histórica (DEC-07).

**Guía de vistas privadas:** márgenes laterales de Life, Activities y Learning alineados con Health. Preservar en tablet/móvil la ubicación de ilustraciones, evitando espacios verticales excesivos; el globo de edición del nombre debe centrarse en móvil sin perder la punta que apunta al lápiz. Estas observaciones son requisitos visuales; su cumplimiento final exige verificación real.

---

## 04 · Checklist de desarrollo y evaluación

### A · Condiciones críticas de entrega de TripleTen (Etapa 1)

Fuente oficial y lección 1.2 cotejadas en [07-AUD](07-AUD-cumplimiento-academico.md). La rúbrica evalúa el frontend. Confirmar la modalidad de entrega, la lección 1.1 si está disponible y el acceso del evaluador a la funcionalidad desde `/`.

- [ ] Entregar URL del PR `stage-frontend` → `main` antes del plazo.
- [ ] `npm install`, `npm run dev`, `npm run build` y `npm run lint` sin fallos.
- [ ] API third-party consumida realmente con `fetch()`, datos visibles y estados de carga/error.
- [ ] Si Etapa 1 es la entrega final frontend, aplicación desplegada y rutas internas recargables sin 404. Si continúa a Etapa 2, confirmar cuándo corresponde publicar.
- [ ] Errores críticos de una revisión académica anterior corregidos, si aplica.
- [ ] README con nombre, propósito, stack, proveedor de API y URL pública.

### B · Calidad frontend

La rúbrica original incluye criterios de desempeño valorados en **4,21 puntos cada uno**, buenas prácticas de **1,5 puntos cada una** y recomendaciones de **1 punto cada una**; las categorías siguientes agrupan los requisitos para seguimiento, no sustituyen el documento oficial del curso.

- [ ] TypeScript consistente (incluidos iconos y componentes); componentes reutilizables y props tipadas; hooks fuera de condicionales/bucles; keys estables que no dependan del índice.
- [ ] Estructura de componentes, estilos, assets, utilidades, configuración y recursos externos clara; constantes organizadas en configuración; listeners limpiados al desmontar.
- [ ] Responsive desde 320 px, teclado/focus, semántica HTML, imágenes optimizadas con `alt`, fuentes conectadas con fallback de sistema, normalize/reset y contraste suficiente.
- [ ] Formularios con placeholder, required cuando corresponda, validación y foco; cuenta con estados carga/error y restauración de sesión; enlaces y botones semánticos.
- [ ] Ruta de funcionalidad y ruta sobre la autora con navegación completa, según el PDF. En este proyecto son Life accesible desde `/` con sesión y `/about` pública. El PDF nombra `react-router-dom`. La versión 8 instalada lo reemplaza por `react-router` y sus entradas DOM. Documentar la equivalencia y confirmar el criterio con el evaluador en 07-10. [Migración oficial de React Router](https://reactrouter.com/upgrading/v7#react-router-dom).
- [ ] Fetch con respuesta tipada, manejo de fallos y estado vacío; paginación/cargar más solo si el servicio lo requiere y tiene sentido.
- [ ] `.env` excluido del repo; `.env.example` sin credenciales; sin build ni `node_modules` versionados; sin archivos sobrantes de Vite.

### C · Buenas prácticas y recomendaciones de evaluación

- [ ] Estado inicial tipado, tipos compartidos y nombres legibles; estructura mantenible y sin código muerto.
- [ ] Respuestas vacías explícitas y, si una API devuelve listas largas, paginación o «cargar más» cuando corresponda.
- [ ] Estados hover y focus en controles; iconos SVG e imágenes optimizadas; fuentes alternativas y `alt` descriptivos.
- [ ] Historial Git con mensajes descriptivos cuando el propietario autorice commits.

**Etapa 2.** La rúbrica exige el PR `stage-fullstack → main` y enumera los requisitos de API, autenticación, persistencia y despliegue para el stack literal. La arquitectura aprobada se recoge en §03. [07-AUD](07-AUD-cumplimiento-academico.md#etapa-2--motivos-de-rechazo) registra los requisitos y su evidencia por ID.

### D · QA funcional obligatorio del producto

**E1.** Aplican las siguientes comprobaciones y QA-03. En E2, el plan fase 07 verifica G y DEC, incluidos el borrado físico, el cierre y la frase vigente.

- [ ] Cuentas nuevas reciben las seis tareas de ejemplo una sola vez.
- [ ] Máximo cuatro tareas activas por Activities/Learning; menu Settings oculta Delete Card si solo queda una.
- [ ] Marcar una tarea hoy suma exactamente uno en su escalera; repetir no duplica; desmarcar resta solo hoy.
- [ ] SectionCard de Life refleja exactamente el conteo de cada escalera; Life hoy = Activities hoy + Learning hoy.
- [ ] Los tres contadores históricos excluyen `todayLocalDate`; marcar/desmarcar hoy no los cambia.
- [ ] Tras cambiar de lunes a martes, pasos de lunes figuran en histórico **una sola vez** y hoy empieza en cero.
- [ ] Al avanzar días dentro de la misma sesión E1, comprobar el cálculo sin duplicados. El caso de cierre, reapertura y recuperación persistida pertenece a E2 (G-11.4).
- [ ] Verificar la normalización al confirmar y la desmarcación de hoy al renombrar según §02.6, con el histórico intacto.
- [ ] Verificar el retiro de tarjetas marcadas y desmarcadas según §02.6, con Today correcto, histórico intacto y protección de la última activa.
- [ ] Health empieza con casillas vacías. Verificar progresión E1 y distinguir ausencia de registro de día explícitamente desmarcado. Life y Health muestran el mismo nivel.
- [ ] Racha de días cerrados: Health naranja o rojo reinicia aun con pasos. Probar continuidad en verde o amarillo, la pausa de un día sin pasos y el día abierto.
- [ ] Aislamiento E1 con dos cuentas, guardas y restauración de Supabase Auth. En E2 verificar autorización, expiración y respuestas y logs sin credenciales según DEC-06 y 07-09 del plan.
- [ ] API de frases real visible en Life, con carga, error, reintento y vacío; conservar UX de revelación diaria.
- [ ] Popups: borrador de nombre conservado al cerrar afuera/Escape; Cancel descarta; Submit cambia en React; controles de Health clicables en toda la tarjeta.
- [ ] Recuperación de sesión y cambio de cuenta comprobados. Verificar carga vacía y errores.
- [ ] Revisar móvil/tablet, especialmente ilustración de Life y alineación del popup del Header. QA-02 queda fuera del MVP y se retoma tras la aprobación académica final (G-10).
- [x] QA-03 P0: se verificó en Edge con Auth simulado la conservación del estado al visitar About y volver, el acceso público, la recarga y el aislamiento por cuenta. El propietario reenvió el PR #8. QA-04 también está publicado y verificado en Edge. Los detalles y límites de ambas verificaciones están en el [plan](plan-de-trabajo.md).

### E · Validación de código y release

- [ ] `git diff --check`, `npm run format:check` si existe, build y lint; reportar pruebas realmente ejecutadas.
- [ ] Despliegue con rewrite SPA, restauración de sesión en HTTPS, dos cuentas probadas y README final.
- [ ] URL del PR de cada etapa entregada cuando corresponda. Revisar cambios y solicitar autorización antes de publicar o fusionar.

---

## 05 · Brief, prioridades y plan

### Objetivo y Definition of Done

Publicar una aplicación operativa para administrar pequeñas metas en Health, Activities y Learning, registrar checks y consultar pasos de hoy e históricos coherentes en Life. E2 se completa cuando la autenticación y el aislamiento de cuentas funcionan según G-06 y DEC-06, los datos reales persisten, los contadores respetan la regla de días cerrados, la API externa de frases aporta contenido real, la app es responsive y accesible y se verifican el despliegue y la entrega de Etapa 2. El cierre de Etapa 1 tiene su propio PR y las condiciones de §04.A.

### Priorización

- **P0:** QA-03 para E1, integridad de checks y fechas, Auth y aislamiento, CRUD mínimo, contadores correctos, API third-party, rutas, build/lint, deploy y PR.
- **P1:** progresión diaria de Health, racha, pulido responsive y accesibilidad, confirmaciones de cambios destructivos.
- **P2:** animaciones, estadísticas avanzadas y mejoras cosméticas que no bloquean el MVP.

La UI de popups implementada provisionalmente en 06A no es prueba de que exista CRUD persistente.

### Calendario

El [plan vigente](plan-de-trabajo.md) mantiene el camino crítico y el estado verificable. E2 tiene fecha objetivo 11/12/2026 y cierre definitivo 14/12/2026, sin extensión. El 12–14/12 queda para revisión y contingencias. El estado de E1 y de sus comprobaciones se registra en el plan.

### Flujo de trabajo

El propietario aprueba las decisiones de producto y el alcance. El flujo operativo entre el propietario, ChatGPT y Codex, incluidas las autorizaciones y el commit personal del propietario, se rige por `AGENTS.md`.

---

## 06 · Validación, defensa y riesgos

### Defensa técnica

La presentación de Etapa 1 demuestra la sesión con Supabase Auth, las rutas privadas, el estado compartido de las escaleras y una frase real vía Fetch. El endpoint `/api/healthz` permite mostrar la fundación Express por separado. La defensa de E2 debe demostrar Auth propia, propiedad con dos cuentas y cierre diario con pruebas reales conforme a los contratos G.

### Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Incluir pasos de hoy en históricos | En E1, filtro `completed_date < todayLocalDate`. En E2, acumular solo al cierre (G-03/11). Probar lunes/martes. |
| Duplicar totales al cambiar de día o abrir tras varios días | E1 deriva de completaciones únicas fechadas. E2 verifica cierre atómico bajo demanda y reapertura tras inactividad (G-11/12, DEC-01). |
| Perder histórico al retirar una tarea | E1 archiva según §02.6. E2 borra la tarjeta y conserva los acumulados (G-04). |
| Confundir día sin interacción con un día que acabó desmarcado | Conservar el registro de ceros y comprobar el descenso sin interacción |
| Inconsistencia entre vistas | E1 comparte completaciones por cuenta. E2 coordina Progress y respuestas confirmadas según G-05/11. |
| Consulta sin filtro de propietario | Revisar todos los accesos privados y verificar dos cuentas con referencias cruzadas |
| Mezclar cuentas E1 y E2 | Preservar Supabase E1 y crear cuentas nuevas en E2 (G-12.3 y DEC-08). |
| Desfase de despliegue entre cliente, API y Auth | Probar en el origen HTTPS final la recarga SPA, la API JSON y la restauración de sesión |
| API pública de frases fuera de servicio o CORS | Verificar DummyJSON y el manejo de fallos según G-07 y el contrato de cada etapa. |
| Implementar un contrato de E2 incompleto | Aprobar el diseño técnico contra G/DEC y cotejar el CRUD embebido con la rúbrica antes de cerrar E2 |
| Desbordamiento móvil y popups | Verificar desde 320 px y teclado; no ocultar overflow como arreglo |
| Documentos del repo con reglas antiguas | Aplicar la precedencia de `AGENTS.md` y sincronizar referencias operativas en una tarea aprobada. Ver ARC-02 en el plan. |
| Tiempo insuficiente para requisitos obligatorios | Priorizar P0, congelar pulidos opcionales y desplegar con margen |

### Validación no certificada

El plan registra comprobaciones existentes de frontend y las pendientes sobre el resultado integrado. Para Etapa 1 quedan las comprobaciones manuales y académicas de 07-10. Las verificaciones de persistencia, aislamiento y concurrencia corresponden al diseño que se apruebe para Etapa 2.

---

## 07 · Histórico de decisiones y vigencia

### 19–21 de noviembre de 2026 — Origen

- [DECIDIDO] Proyecto final TripleTen Etapa 1; React/TypeScript/Vite; diseño de escaleras en inglés; paleta verde `#005C3C`, crema `#FDF2E5` y naranja `#FF891C`.
- [CORRECCIÓN] Se descarta persistencia exclusivamente local y Open Library como eje del proyecto; Supabase gestiona cuentas y datos y una API pública separada debe entregar frases. Sin Express ni MongoDB.
- [DECIDIDO] Mockups y enfoque visual; fondos en CSS y arte de escalera optimizado.

### 22 de noviembre de 2026 — Dossier v2.1

- [DECIDIDO] Life suma Activities y Learning; Health no suma pasos.
- [HISTÓRICO] Health usaba la regla B, sustituida por 07-10A. Se aprobaron la racha de días cerrados, la siembra única y la fecha calendario local.
- [PROP en su momento] `archived_at` como mecanismo de retiro. La regla aprobada en §02.6 sustituyó la alternativa de borrado definitivo.
- [CONTEXTO HISTÓRICO] El dossier original declaraba que el repositorio todavía no existía. Era cierto para aquella redacción, **no describe el estado del proyecto el 24/11**.

### 23–24 de noviembre de 2026 — Interfaz y 06A

- [DECIDIDO] Cuatro tareas activas como máximo por Activities/Learning; Delete Card no aparece si solo queda una.
- [DECIDIDO] Popups de edición con Cancel, Submit y cierre exterior preservando borrador; nombre temporal React. Health check desde toda la tarjeta; Life revela una frase aleatoria por fecha y la conserva en sesión.
- [REPORTADO, NO CERTIFICADO] Codex informó que implementó 06A y pasó sus verificaciones. Las frases eran locales y la sesión simulada: **no se conectó la API externa**.
- [PENDIENTE DE VERIFICACIÓN] Regresión de margen vertical de ilustración Life en tablet/móvil y globo de nombre descentrado en móvil, si todavía no se corrigieron localmente.

### 24 de noviembre de 2026 — Nueva regla de contadores v2.2 [DECIDIDO]

- **Sustituye expresamente** cualquier definición anterior de «total de cuenta», «lifetime total» o «total steps» que incluyera completaciones del día actual.
- [DECIDIDO] Hoy suma pasos de Activities y Learning marcados en la fecha local actual; desmarcar resta hoy; Life refleja la suma numérica.
- [DECIDIDO] `Your total steps` refleja **solo días anteriores**; al cambiar de día, el progreso anterior se incorpora lógicamente sin borrar ni mover registros, ni depender de una app abierta a medianoche.
- [DECIDIDO] El histórico no depende de tarjetas activas y no se reduce por renombrar o retirarlas.
- [DECIDIDO] Health aporta cero pasos y sus checks diarios empiezan vacíos. El nivel vigente se define en §02.7.
- [DECIDIDO en 06B-05] El propietario aprobó `archived_at` y la eliminación exclusiva de la completación de hoy al retirar una tarjeta. Las reglas vigentes están en §02.6.

### 25 de noviembre de 2026 — Arquitectura académica v2.3 [HISTÓRICO]

- La API propia Express y el contrato TypeScript-first de §03 sustituyen el acceso directo desde React a datos privados de Supabase como diseño final. Supabase Auth conserva el acceso desde React y PostgreSQL conserva RLS y las operaciones indivisibles.
- Se aprueba el inicio por sesión en `/`, con `/life` y el estado privado compartido vigentes. La persistencia de frases prevista en DEC-07-03 queda aplazada con 07-08.
- [HISTÓRICO] DEC-07-03 preveía conservar una sola asignación por cuenta y fecha, incluso ante concurrencia. La asignación se recuperaría tras recarga o cambio de dispositivo. El historial se conservaría y la prevención de duplicados consultaría hoy y los seis días anteriores. Su ejecución queda fuera de esta entrega.
- La cadena SQL histórica aporta una línea base de revisión. La aplicación de esa cadena quedó pendiente. DEC-07-01, DEC-07-02 y DEC-07-04 conservan sus reglas de producto en v2.4.

### 25 de noviembre de 2026 — MongoDB y autenticación propia v2.4 [HISTÓRICO]

- En `92643be` se registra la adopción inicial de Atlas, Mongoose, bcrypt y jsonwebtoken. 07-PRES suspende esa decisión hasta la aclaración académica. 07-ARQ, 07-ROOT, 07-REL y 07-EXP permanecen registrados como hitos locales. Los artefactos SQL se conservan como antecedentes. Supabase Auth sigue en uso en Etapa 1.

### 25 de noviembre de 2026 — 07-PRES [HISTÓRICO para E2]

07-PRES priorizó E1 con Supabase Auth y Express y dejó abierta la arquitectura E2. La decisión del 27/11 cerró la selección de stack.

### 27 de noviembre de 2026 — MERN y G-12 [DECIDIDO]

La transición de §03 reemplaza la pausa de 07-PRES para la selección del stack. Las cuentas de prueba permanecen en E1. La excepción acotada para corregir y reenviar E1 es DEC-08.

### Referencias

Rúbrica local de TripleTen Etapa 1, [Around en `main`](https://github.com/28Dara/web_project_around_full/tree/main), mockups 01–07, paleta, tokens y [AGENTS.md](../AGENTS.md). La vigencia de las decisiones de producto se indica en este dossier y el plan registra su implementación.

**Regla final para futuras implementaciones.** Aplicar las secciones normativas de producto y arquitectura y la precedencia indicada al inicio del dossier.

### 29 de noviembre de 2026 — Dossier v2.9 [DECIDIDO]

- Se adopta el candidato v2.8 de DOC-SYNC-01 en la rama E2 autorizada. El propietario acepta el riesgo académico de G-09 y confirma el reenvío de E1. QA-02 sigue diferido hasta la aprobación académica final.
