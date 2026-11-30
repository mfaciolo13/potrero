# Sprint 3

Del 1 al 14 de diciembre de 2026. La entrega es el 15.

## Objetivo

Que se pueda mostrar de punta a punta el ciclo de un torneo: un organizador lo crea, los equipos se inscriben, se genera el fixture, se cargan los resultados y la tabla se calcula, y todo se puede consultar sin cuenta.

## Capacidad

El board llegó a tener 91.5 puntos. La velocity de los sprints anteriores fue de 23 a 26, así que se dejaron 40 puntos y el resto volvió al backlog.

| Quién | Puntos |
| --- | --- |
| Mayco | 20 |
| Amiel | 10 |
| Sin asignar | 10 |

## Mayco (20 puntos)

Es el camino principal del torneo, y cada pieza usa a la anterior.

| Historia | Puntos |
| --- | --- |
| RF-15 Crear un torneo (#53) | 3 |
| RF-14 Inscribir el equipo a un torneo de su región (#52) | 3 |
| RF-16 Generar el fixture de liga (#54) | 5 |
| RF-24 Cargar el resultado de un partido (#62) | 3 |
| RF-26 Calcular la tabla con desempates (#64) | 3 |
| RF-06 Consultar torneos, tablas y fixture sin cuenta (#44) | 3 |

La lógica de fixture y tabla ya está en `packages/domain` desde el Sprint 2, así que RF-16 y RF-26 son sobre todo conectarla a la API y a las pantallas.

## Amiel (10 puntos)

Son historias que no dependen del camino del torneo, para que pueda avanzar sin esperar.

| Historia | Puntos |
| --- | --- |
| RF-07 Solicitar ser organizador con descripción y fotos (#45) | 3 |
| RF-08 Aprobar o rechazar solicitudes de organizador (#46) | 2 |
| RF-37 Panel de administración (#75) | 3 |
| RF-43 Borrar la cuenta (#81) | 2 |

RF-07 completa lo que dejó pendiente RF-05: hoy elegir "organizador" crea una solicitud con la descripción vacía. RF-08 y el panel de administración van juntos.

## Sin asignar (10 puntos)

Se pueden tomar cuando el camino principal tenga lo que necesitan.

| Historia | Puntos | Depende de |
| --- | --- | --- |
| RF-17 Asignar día y hora a cada partido (#55) | 2 | RF-16 |
| RF-25 Corregir el resultado de un partido (#63) | 1 | RF-24 |
| RF-19 Avisar el pago de la fecha (#57) | 2 | RF-14 |
| RF-20 Confirmar o rechazar el pago de la fecha (#58) | 2 | RF-19 |
| RF-30 Compartir la tabla y el fixture por WhatsApp (#68) | 1 | RF-26 |
| RF-28 Consultar el perfil y el historial del jugador (#66) | 2 | |

## Fuera del sprint (51.5 puntos, en el backlog)

- **RF-03 Verificar identidad con DNI y selfie (#41, 3):** es el primero que conviene volver a meter si hay lugar. Sin él no se puede hacer #152, que exige identidad verificada al crear un equipo.
- **Pagos y reglas:** RF-21 multa, walkover y baja (#59, 5), RF-22 deuda (#60, 2) y RF-23 habilitar de nuevo (#61, 2).
- **Consulta y calificaciones:** RF-27 estadísticas (#65, 3), RF-29 uso sin conexión (#67, 5), RF-31 calificar un torneo (#69, 2), RF-32 novedades (#70, 2), RF-39 calificar un jugador (#77, 2) y RF-40 calificar un árbitro (#78, 2).
- **Árbitros y admin:** RF-18 invitar árbitros (#56, 2), RF-36 entrar como árbitro (#74, 2), RF-09 dar de baja (#47, 2) y RF-38 catálogo de regiones (#76, 2).
- **Sponsors y notificaciones:** RF-33 (#71, 2), RF-34 (#72, 2) y RF-35 (#73, 5).
- **Tareas de pulido de equipos (#147 a #153, 6.5):** escudo, formato F5 o F7, "busca jugadores", jugadores libres, torneo en las tarjetas, identidad verificada y la pantalla Mi equipo.

## Riesgos

- Amiel no tuvo PR en el Sprint 2. Sus 10 puntos pueden no llegar, y por eso elegí historias que no bloquean a las demás.
- RF-16 es la más grande del sprint y las demás dependen de ella. Conviene arrancar por RF-15 y RF-14 para tener torneos con equipos inscriptos lo antes posible.
- Con 40 puntos el sprint sigue por encima de lo que se hizo en el Sprint 2 (19 hechos). Si a mitad de sprint no se llega, lo primero que se saca es lo sin asignar.
