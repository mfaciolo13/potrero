# Velocity y seguimiento de sprints

Registro de lo que se comprometió y lo que se hizo en cada sprint, con los puntos del board de GitHub (proyecto POTRERO). Se actualiza al cerrar cada sprint. La entrega es el 15 de diciembre de 2026.

## Velocity

| Sprint | Fechas | Puntos hechos | Qué pasó |
| --- | --- | --- | --- |
| 0 | 30/10 al 2/11 | 23 | Cerró completo. |
| 1 | 3/11 al 16/11 | 26 | Cerró completo. |
| 2 | 17/11 al 30/11 | 22.5, y 1 más pendiente de merge | Ver el detalle de abajo. |

La velocity de los dos primeros sprints fue de 23 a 26 puntos. Es el número que hay que usar para planificar, no el de lo que se carga en el board.

## Sprint 2

El cierre completo está en [sprint-2.md](sprint-2.md).

Se planificó con 30 puntos: 20 para mí y 10 para Amiel. Después se sumaron tareas chicas que fueron surgiendo y el board llegó a 37.5 puntos.

Amiel no avanzó ninguna de sus 6 tareas (10 puntos) y el 30/11 las reasigné a mi nombre. Las hice en este orden: seed de regiones, declarar la región, crear un equipo, postularse, aceptar o rechazar postulaciones, compartir el link y editar el perfil.

**Hecho (22.5 puntos):** RF-04 región, RF-05 rol, RF-10 crear equipo, RF-11 postularse, RF-12 aceptar o rechazar, RF-13 compartir el link, RF-42 editar el perfil, la migración de la lógica de fixture a `packages/domain`, el despliegue web, las versiones de las políticas en la base, TestFlight, el seed de regiones, el seed de organizador, el logo y la carga animada, el diseño en Figma de DNI, selfie y editar perfil, la documentación de velocity y dos arreglos chicos.

**Pendiente de merge (1 punto):** dos arreglos que salieron de probar en el teléfono, en el PR #162.

**Pasó al Sprint 3 (12 puntos):** RF-03 verificar identidad con DNI y selfie, RF-06 consultar sin cuenta, RF-14 inscribir el equipo a un torneo y RF-15 crear un torneo. No se empezaron.

**Fuera del sprint (3.5 puntos):**

- La revisión con un abogado (#117, 0.5) se descartó: es una app de tesis y no se va a revisar con un abogado.
- Tres tareas del login (#137, #138 y #139, 3 puntos en total) volvieron al backlog para decidir después cuándo entran.

## Decisiones del Sprint 2

- El texto de las políticas pasó de la app a la base de datos, para poder publicar una versión nueva sin un build.
- Elegir "organizador" crea una solicitud pendiente con la descripción vacía, hasta que exista el formulario de RF-07.
- "Jugador verificado" todavía no se exige al crear un equipo ni al postularse, porque la verificación (RF-03) no está hecha. Quedó en #152.
- Lo que el diseño de Figma tiene de más (escudo, formato F5 o F7, "busca jugadores", jugadores libres, torneo en las tarjetas y el resto de Mi equipo) se anotó en las tareas #147 a #153, que quedaron en el backlog.
- Las regiones son cuatro zonas genéricas hasta que se defina el catálogo real.

## Sprint 3

El board tenía 91.5 puntos contra una velocity de 23 a 26, y se recortó a 40: 20 míos, 10 de Amiel y 10 sin asignar. El detalle, lo que quedó afuera y los riesgos están en [sprint-3.md](sprint-3.md).
