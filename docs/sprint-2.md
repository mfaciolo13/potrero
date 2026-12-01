# Sprint 2

Del 17 al 30 de noviembre de 2026. Usuarios y equipos: región, rol, equipos y postulaciones.

## Números

| | Puntos |
| --- | --- |
| Planificados al empezar | 30 (20 míos, 10 de Amiel) |
| En el board al cierre | 23.5 |
| Hechos | 22.5 |
| Pendiente de merge (PR #162) | 1 |
| Pasaron al Sprint 3 | 12 |
| Salieron del sprint | 3.5 |

El board llegó a tener 37.5 puntos. Al cerrar quedaron 23.5: salieron 12 que pasaron al Sprint 3 y 3.5 que se fueron del sprint, y se sumó 1.5 de la documentación y los dos arreglos que salieron de probar en el teléfono.

La diferencia entre 30 y 37.5 son tareas que se fueron sumando durante el sprint. Con la velocity de los sprints anteriores (23 y 26) el sprint ya estaba pasado de carga desde el primer día.

## Qué se hizo

| Historia o tarea | Puntos | PR |
| --- | --- | --- |
| RF-04 Declarar la región (#42) | 1 | #145 |
| RF-05 Elegir el rol de jugador u organizador (#43) | 1 | #143 |
| RF-10 Crear un equipo (#48) | 2 | #146 |
| RF-11 Postularse a un equipo (#49) | 2 | #154 |
| RF-12 Aceptar o rechazar postulaciones (#50) | 2 | #155 |
| RF-13 Compartir el link del equipo (#51) | 1 | #156 |
| RF-42 Editar el perfil (#80) | 2 | #158 |
| Versiones y texto de las políticas en la base (#118) | 1 | #142 |
| Seed del catálogo de regiones (#131) | 1 | #144 |
| Seed del rol de organizador (#132) | 1 | #141 |
| Tipo compartido para las etapas de acceso (#126) | 0.5 | #140 |
| Parpadeo al iniciar y cerrar sesión (#127) | 0.5 | #133 |
| Logo, ícono, splash y carga animada (#134) | 1 | #135 y #136 |
| Diseño en Figma de DNI, selfie y editar perfil (#130) | 2 | |
| Lógica de fixture, tabla y reglas en `packages/domain` (#92) | 2 | |
| Versión web desplegada (#93) | 1 | |
| App publicada en TestFlight (#119) | 1 | |
| Documentar la velocity y los sprints (#157) | 0.5 | #159 |

Son 22.5 puntos.

## Pendiente de merge

Dos arreglos que salieron de probar el build en un iPhone, juntos en el PR #162 (1 punto):

- Ocultar la pestaña Equipo a quien no es jugador (#160, 0.5). La pestaña y el botón de postularse aparecían para cualquier rol, aunque la API solo los deja usar al jugador.
- Poner el botón volver en el encabezado y evitar el scroll en pantallas cortas (#161, 0.5). Crear equipo y Editar perfil tenían el volver abajo de todo, y la pantalla de error de perfil se scrolleaba sin necesidad.

Cuando se mergee, el sprint cierra en 23.5 puntos.

## Prueba en el teléfono

- Se mandó a TestFlight el build 6 (versión 0.1.0), hecho desde `main` con todo el sprint mergeado.
- Antes de probar hubo que aplicar dos migraciones que no estaban en la base: la de las versiones de las políticas y `storage_buckets`, del Sprint 1. Se aplicaron con `db:deploy` desde `main`. Sin la de políticas, la API fallaba en `/me`.
- Probando salieron los dos arreglos del PR #162. Se publicó con una actualización OTA en el canal de producción, antes de mergear, para verlos en el teléfono.
- Una vez apareció "No pudimos cargar tu perfil" al abrir la app. No se pudo reproducir: la API y la base respondían bien y el usuario se leía sin problema. Se supone que fue pasajero, pero si vuelve a pasar hay que investigarlo.
- Con la cuenta de organizador casi no hay nada para probar: lo propio del organizador es del Sprint 3. Para probar equipos hace falta una cuenta de jugador.

## Lo que no se hizo

- Pasaron al Sprint 3, sin empezar (12 puntos): RF-03 verificar identidad (#41), RF-06 consultar sin cuenta (#44), RF-14 inscribir el equipo a un torneo (#52) y RF-15 crear un torneo (#53).
- Se descartó la revisión con un abogado (#117, 0.5 puntos). Es una app de tesis.
- Volvieron al backlog tres tareas del login (#137, #138 y #139, 3 puntos): mensaje de error del mail, limpiar el formulario después de crear la cuenta y abrir la app desde el link de confirmación.

## Cosas que pasaron

- Amiel no tuvo PR en el sprint y sus 6 tareas (10 puntos) las reasigné el último día. Las hice en este orden: seed de regiones, región, crear equipo, postularse, aceptar o rechazar, compartir el link y editar el perfil.
- Las historias de equipos se hicieron sin lo que el diseño de Figma tiene de más. Eso quedó en las tareas #147 a #153.
- El texto de las políticas pasó de la app a la base, para poder cambiarlo sin hacer un build.
- Elegir "organizador" crea una solicitud pendiente con la descripción vacía, hasta que exista el formulario de RF-07.
- "Jugador verificado" no se exige todavía, porque RF-03 no está hecho.
- Las regiones son cuatro zonas genéricas hasta tener el catálogo real.
