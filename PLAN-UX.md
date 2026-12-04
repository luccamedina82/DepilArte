# Plan de experiencia de uso — DepilArte

> Revisión del 03/12/2026, con 60 clientas y 9 semanas de turnos inventados. No se cambió la app ni se tocaron datos reales.

## 1. Veredicto

**No hace falta un rediseño completo. Conviene rediseñar tres partes: cobrar, dar un turno y la ficha de la clienta.** El resto necesita ajustes chicos.

- **Lo que funciona:** la agenda se entiende enseguida, el menú es claro en tableta y compu, y la app carga rápido.
- **Lo que falla es la plata.** Hay caminos normales que dejan un cobro fuera de la caja del día o muestran una deuda que ya se pagó.
- **Antes de migrar las planillas hay que hacer la etapa 1.** Si no, los datos reales arrancan con saldos confusos y clientas repetidas.

## 2. Resultados

### Los siete criterios

| Criterio | Resultado | Por qué |
|---|---|---|
| Simplicidad | Con ajustes | Pocas pantallas y palabras claras, pero el formulario de turno muestra unos 10 datos cuando hacen falta 3. |
| Jerarquía visual | Con ajustes | La agenda se lee bien. Cobrar está escondido, y en la ficha DNI y nacimiento ocupan el mejor lugar. |
| Navegación | Con ajustes | Menú claro. Las fichas se abren por la mitad, y al volver a Agenda se pierde el día elegido. |
| Velocidad de carga | Bien | La página pesa unos 167 KB. Los datos bajan en menos de 1 segundo estimado; a los 3 años serían unos 7. |
| Diseño adaptable | Bien en tableta y compu; con ajustes en celular | Ninguna pantalla se sale de ancho entre 768 y 1920 px. En celular, la agenda empieza a mitad de pantalla. |
| Consistencia | Con ajustes | Algunas pantallas guardan solas y otras con botón. Un pago pide confirmación para borrarse; un gasto, no. |
| Accesibilidad | Con ajustes | El texto tiene buen contraste y los botones, buen tamaño. Falla el borde de los campos (1,64 a 1; se pide 3 a 1) y el manejo con teclado. |

### Los flujos

Un desplegable cuenta como 2 toques. "Campo" es algo que se escribe. Los gestos de la planilla son una estimación.

| Flujo | En la app | En la planilla | ¿Anda bien? |
|---|---|---|---|
| Turno a clienta nueva | 5 toques + 1 campo | 1 toque + 1 texto | Sí |
| Turno a clienta existente, desde la agenda | 5 toques + 1 campo | 1 toque + 1 texto | Sí; elige el paquete solo |
| Turno desde la ficha | unos 8 toques + 3 campos | 1 toque + 1 texto | A medias: siempre propone hoy a las 9:00 |
| Confirmar, "asistió" o "no vino" | 2 toques (lista) o 3 (grilla) | 1 toque + texto | Sí |
| Reprogramar | 3 toques + 1 campo | 2 o 3 | Sí, pero sigue "Confirmado" con el horario nuevo |
| Cancelar un turno | 3 toques | 1 | A medias: después no se puede tocar ese hueco para dar otro turno |
| Vender un paquete y ver las sesiones | 7 toques + 2 campos | unas 8 celdas | Sí; mejor que la planilla |
| Entrega y saldo de un paquete | 3 toques + 1 campo; saldar, 2 | 1 celda cada vez | A medias: bien desde "cobrar", mal desde "Registrar pago" |
| Entrega y saldo de un turno suelto | 4 o 5 toques cada vez | 1 celda | **No** |
| Ver quién debe | 1 toque | abrir unas 45 hojas | Sí, pero no dice de qué es la deuda |
| Jornada de depilación | 5 toques + 1 campo por turno; 6 o 7 para asistencia y cobro | 5 a 7 celdas en total | A medias: es el flujo más lento |
| Turnos de la nutricionista | 3 toques + 1 campo | 1 o 2 celdas | A medias: propone siempre el Consultorio 1 |
| Caja del día | 1 toque | sumar a mano | **No**: pueden faltar cobros |

## 3. Problemas, por impacto

Los marcados con ✔ se reprodujeron dos veces: los encontró un agente y después se comprobaron aparte. Los demás los observó o midió un agente.

### Críticos: la plata queda mal

| # | Qué pasa y cuándo molesta | Evidencia | Arreglo |
|---|---|---|---|
| 1 ✔ | **Invita a cobrar dos veces.** Al saldar un paquete con "Registrar pago", baja la deuda de la clienta pero no la del paquete. | Paquete de $130.000, con $50.000 y $80.000 pagados: sigue diciendo "Falta $80.000 · cobrar". [Clientes.tsx:139](src/pages/Clientes.tsx:139), [store.ts:118](src/store.ts:118) | Elegir solo el paquete que debe. Si hay varias deudas, pedir que elija una. |
| 2 ✔ | **Cobros que no aparecen en la caja de hoy.** Un pago hecho desde un turno toma la fecha del turno. Pasa con señas y deudas viejas. | Cobro de hoy por un turno del 26/11: quedó en la caja del 26/11. [TurnoForm.tsx:227](src/components/TurnoForm.tsx:227) | Usar siempre la fecha de hoy; se puede cambiar a mano. |

### Altos: se pierden o se equivocan datos

| # | Qué pasa y cuándo molesta | Evidencia | Arreglo |
|---|---|---|---|
| 3 ✔ | Se marca "Asistió", se cobra y se cierra: **queda el pago, pero el turno sigue "Reservado"**. | Con un pago de $30.000, la clienta figuró con plata a favor. [TurnoForm.tsx:215](src/components/TurnoForm.tsx:215) | Guardar el turno al pasar a cobrar. |
| 4 ✔ | Al saldar un turno con seña, **propone cobrar el total otra vez**. | Debía $5.100 y propuso $25.000. [TurnoForm.tsx:228](src/components/TurnoForm.tsx:228) | Proponer lo que falta. |
| 5 ✔ | **Tocar fuera del formulario borra lo escrito sin preguntar.** En tableta, esa zona es la mitad de la pantalla. | [Modal.tsx:31](src/components/Modal.tsx:31) | No cerrar al tocar afuera. Con Escape o la X, preguntar si hay cambios. |
| 6 ✔ | **El servicio ya viene elegido** y se puede guardar el equivocado. | Todo turno nuevo de la agenda arranca en "Vela". [TurnoForm.tsx:24](src/components/TurnoForm.tsx:24) | Arrancar en "Elegí el servicio". |
| 7 ✔ | **La rueda del mouse cambia los números.** En la compu se modifica un precio sin querer. | Un giro pasó los minutos de 40 a 35. El agente también vio un precio pasar de $30.000 a $29.900. | Campos que no respondan a la rueda. |
| 8 ✔ | **Es fácil duplicar clientas.** Al escribir "adri", lo más visible es "+ Nuevo: adri", aunque exista Adri Casas. | [ClientePicker.tsx:56](src/components/ClientePicker.tsx:56) | Destacar la clienta encontrada y dejar "nueva" como opción chica. |
| 9 ✔ | **La ficha se abre por la mitad**, sin ver el nombre ni la deuda. Se puede cobrar en la ficha equivocada. | El nombre quedó 176 px por encima de la pantalla. [App.tsx:36](src/App.tsx:36) | Abrir siempre arriba; al volver, conservar el lugar de la lista. |
| 10 ✔ | **"Guardar" parece no responder** si falta un dato: el aviso queda fuera de la vista. En pagos, paquetes y gastos no hay aviso. | Aviso a 846 px; lo visible termina a 698. [TurnoForm.tsx:206](src/components/TurnoForm.tsx:206), [PagoForm.tsx:30](src/components/PagoForm.tsx:30) | Mostrar el aviso al lado de "Guardar". |
| 11 ✔ | Si un paquete repite un servicio en dos renglones, **una asistencia descuenta dos sesiones**. | Vela 4 + Vela 1, una asistencia: mostró 1/4 y 1/1. [PaqueteForm.tsx:63](src/components/PaqueteForm.tsx:63) | Sumar los renglones iguales al guardar. |

### Medios: hacen más lento el día

| # | Qué pasa | Evidencia | Arreglo |
|---|---|---|---|
| 12 | Cobrar está escondido: la lista de turnos no tiene botón. | [ListaTurnos.tsx:36](src/components/ListaTurnos.tsx:36) | Etapa 2. |
| 13 | La ficha no dice de qué es la deuda ni qué se pagó con cada pago. | [Clientes.tsx:199](src/pages/Clientes.tsx:199) | Etapa 4. |
| 14 | Un turno cancelado tapa el hueco: al tocarlo se abre el turno viejo. | [Agenda.tsx:150](src/pages/Agenda.tsx:150) | Dejarlo angosto, a un costado. |
| 15 | Nutricionista propone siempre el Consultorio 1. | [Jornadas.tsx:39](src/pages/Jornadas.tsx:39) | Repetir el último que usó. |
| 16 | En la grilla, "Reservado" y "Confirmado" se distinguen solo por dos colores parecidos. | [styles.css:15](src/styles.css:15) | Agregar una marca a los confirmados. |
| 17 | Buscar un teléfono sin guiones anda al dar un turno, pero no en Clientes. | [Clientes.tsx:58](src/pages/Clientes.tsx:58) | Una sola forma de buscar. |
| 18 | Quitar un consultorio o borrar un gasto no pide confirmación. Los turnos del consultorio dejan de verse en la grilla. | [Ajustes.tsx:76](src/pages/Ajustes.tsx:76), [Caja.tsx:112](src/pages/Caja.tsx:112) | Pedir confirmación. |
| 19 | En celular, la agenda empieza a 433 px de 812 y Caja queda fuera del menú visible. | [styles.css:68](src/styles.css:68) | Etapa 5. |
| 20 | Servicios se reordena mientras se escribe. | [Servicios.tsx:25](src/pages/Servicios.tsx:25) | Mantener el orden hasta salir. |
| 21 | Con los años, Clientes se pone lenta y la app tarda más en abrir. | Estimado a 3 años: 15.000 registros. [sync.ts:90](src/sync.ts:90) | Etapa 6. |

### Bajos

- El teclado se sale del formulario y Enter no guarda ([Modal.tsx:30](src/components/Modal.tsx:30)).
- El borde de los campos es muy claro ([styles.css:8](src/styles.css:8)).
- Faltan etiquetas para lectores de pantalla en algunos botones y buscadores.
- El botón "Cancelar" de un pago puede confundirse con "terminar de pagar". Es mejor "Volver" ([PagoForm.tsx:39](src/components/PagoForm.tsx:39)).

## 4. Plan por etapas

### Etapa 1 — Que la plata y los datos queden bien (antes de migrar) — HECHA

Arregla los problemas **1 a 11**. Son cambios chicos y las pantallas se ven casi igual.
Cambian los formularios de turno, pago y paquete, el buscador de clientas y la apertura de las fichas.

**Lista cuando:** todo cobro de hoy aparece en la caja de hoy, la deuda de la clienta coincide con la de sus paquetes y turnos, y no se pierde nada por un toque accidental.

### Etapa 2 — Cobrar desde la lista — HECHA

Cambian Depilación, Nutricionista y la vista Lista de la agenda.

1. Tocar **Asistió** en el renglón de la clienta.
2. Tocar **Cobrar $34.000** (ya muestra lo que falta).
3. Tocar **Efectivo** o **Transferencia**. Queda guardado con fecha de hoy y la opción de deshacer.

Para una entrega parcial, se cambia el monto antes del paso 3. Baja de 6 o 7 toques a 3: en una jornada de 16 clientas, de unos 100 a unos 48.

### Etapa 3 — Dar un turno más rápido — HECHA

Cambia el formulario de turno.

1. Tocar el hueco.
2. Escribir "adri" y tocar a la clienta (o Enter).
3. Tocar el servicio. Primero aparecen los de su paquete.
4. Guardar.

Baja de 5 toques a 4, o a 3 con Enter. Consultorio, profesional, minutos, precio y notas pasan a "Más opciones". También se resuelven los problemas 14 y 15.

### Etapa 4 — Ficha de la clienta — HECHA

- Arriba: cuánto debe y de qué, con "Cobrar" en cada deuda.
- Después: paquetes con sesiones, próximo turno e historial.
- Abajo y plegados: teléfono, DNI y nacimiento. Las contraindicaciones quedan a la vista.

### Etapa 5 — Celular y detalles — HECHA

Agenda del celular en lista, con los días en un solo renglón y Clientes y Caja más a mano. También los problemas 16, 17, 18 y 20, y los bajos.

### Etapa 6 — Antes de cumplir un año de uso — HECHA

Acelerar Clientes y la descarga inicial (problema 21). Hoy no hace falta.

### Qué se deja como está

El menú lateral, la grilla por consultorio, los colores y la letra, la tira de días, los círculos de sesiones, la elección automática del paquete, la hora siguiente en las jornadas, el aviso de superposición, el resumen de Caja y el login.

## 5. Qué no se pudo probar

- Una tableta o un celular reales, con dedo y teclado en pantalla. Se simularon los tamaños.
- La nube, el login funcionando, dos personas a la vez y la velocidad con el internet del local.
- Un lector de pantalla y el envío de mensajes por WhatsApp.
- Una jornada entera: se probaron algunos turnos y se proyectó el resto.
- A la dueña usándola. Se contaron toques, no segundos. El crecimiento de datos supone unos 66 turnos por semana.

## 6. Preguntas para la dueña

1. Cuando cobrás un paquete, ¿te pagan al empezar, en cada sesión o al final?
2. Si alguien con paquete no viene, ¿pierde la sesión? Hoy la app no la descuenta.
3. ¿La plata de la nutricionista entra en tu caja? Hoy, si se registra, se suma.
4. ¿La nutricionista usa siempre el mismo consultorio?
5. En las jornadas de depilación, ¿quién marca la asistencia y quién cobra? ¿Cobrás antes o después?
6. ¿Cuántos turnos das por semana, más o menos?
7. Si cambiás un turno de horario, ¿la clienta tiene que volver a confirmar?
