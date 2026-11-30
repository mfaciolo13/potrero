# Sprint 2

Del 17 al 30 de noviembre de 2026. Usuarios y equipos: región, rol, equipos y postulaciones.

## Números

| | Puntos |
| --- | --- |
| Planificados al empezar | 30 (20 míos, 10 de Amiel) |
| En el board al cierre | 37.5 |
| Hechos | 19 |
| En revisión, con PR abierto | 3 |
| Pasaron al Sprint 3 | 12 |
| Salieron del sprint | 3.5 |

La diferencia entre 30 y 37.5 son tareas que se fueron sumando durante el sprint. Con la velocity de los sprints anteriores (23 y 26) el sprint ya estaba pasado de carga desde el primer día.

## Qué se hizo

| Historia o tarea | Puntos | PR |
| --- | --- | --- |
| RF-04 Declarar la región (#42) | 1 | #145 |
| RF-05 Elegir el rol de jugador u organizador (#43) | 1 | #143 |
| RF-10 Crear un equipo (#48) | 2 | #146 |
| RF-11 Postularse a un equipo (#49) | 2 | #154 |
| RF-12 Aceptar o rechazar postulaciones (#50) | 2 | #155 |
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

Son 19 puntos.

## En revisión

- RF-13 Compartir el link del equipo (#51, 1 punto), PR #156.
- RF-42 Editar el perfil (#80, 2 puntos), PR #158.

Cuando se mergeen, el sprint cierra en 22 puntos.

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
