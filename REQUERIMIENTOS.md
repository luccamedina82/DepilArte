# DepilArte — Relevamiento de requerimientos

> Versión 0.1 · 03/12/2026 · Basado en las 4 planillas que usa hoy el centro.
> Las secciones marcadas con ❓ son supuestos que hay que confirmar con la dueña.

---

## 1. Situación actual (qué hay en los Excel)

| Planilla | Para qué la usa | Problemas que se ven |
|---|---|---|
| **NUEVA AGENDA DIARIA** | Una hoja por semana (`Martes 1 dic`, `Martes 8`…) más hojas para jornadas especiales (`HIFU 14/12`). Grilla de martes a viernes, de 7:00 a 22:00, con 3 consultorios por día. | Turnos escritos como texto libre en la celda ("09:00 adri cas cada", "17:00 y 17:40 Cintia"). El horario real no coincide con la fila. No hay servicio, precio ni estado. Montos sueltos en celdas ("65", "225"). Hay que copiar la hoja cada semana. |
| **FICHAS DE PACIENTES** | Una hoja por cliente (unas 45). Lista de sesiones de un paquete (VELA ×4, MIO ×2, CRIOLIPOLISIS) con la fecha en que se hizo cada una, más precio y estado de pago. | Nombres en las pestañas, sin datos de contacto. Formato distinto en cada hoja. Muchas hojas vacías (Hoja2…Hoja23). Pagos anotados a mano ("20/08 entrega 100.000", "PAGADO 31/08", "12.600 ACTUALIZADO"). No hay forma de ver cuántas sesiones le quedan a cada cliente ni quién debe plata. |
| **2022 – Depilación definitiva** | Planilla diaria de las jornadas de depilación definitiva: turnos cada 20 o 30 min, cliente, zona o promo, monto, confirmación, asistencia, motivo de cancelación y medio de pago. | Es el formato más completo, pero se arma a mano para cada fecha. Solo la jornada del lunes 14 de marzo tiene, al pie, las etiquetas TOTAL COBRADO / ALQUILER MAQUINA / PAGO OPERADORA / GANANCIA TOTAL, **con las celdas vacías**. Las demás jornadas no tienen cierre. No está claro si ese cierre se sigue haciendo. |
| **cintia nutricionista** | Agenda de una profesional externa (nutricionista) que atiende en el local los jueves. | Separada de la agenda principal; los mismos turnos aparecen anotados en los dos lugares. |

### Lo que contó la dueña (audio)
- **Agenda diaria**: ahí anota todo lo de la semana.
- **Depilación definitiva**: carpeta aparte, organizada por las fechas en que se hace. Sigue en uso: aunque el archivo se llama "2022", tiene jornadas que por día y fecha coinciden con 2026, incluidos dos sábados (17/10 y 12/12).
- **Nutricionista**: lista por día con paciente y hora. Anotan las dos, y es la parte que peor funciona porque la nutricionista "anota en cualquier lado".
- **Ficha de pago**: una por persona y tratamiento, con nombre y apellido, sesiones que va haciendo, monto que se cobra, cuánto va pagando y si cancela o no. "Cancelar" significa **terminar de pagar lo que falta**, no anular el turno (confirmado).

### Datos del negocio que surgen de las planillas
- **Servicios**: depilación definitiva (por zona o por promo 1 a 6), Vela / Vela Velvet, MIO / Mio Up, criolipolisis, electrodos, HIFU, facial y rostro (zona chica), abdomen y flancos.
- **Modalidad**: la mayoría vende **paquetes de sesiones** (ej.: 4 Vela + 2 MIO + 1 Crio; "8 sesiones"; "175 mil 4").
- **Precios**: cambian seguido (inflación); hay precios "actualizados" sobre paquetes ya vendidos.
- **Pagos**: efectivo, transferencia o "no abona"; señas o entregas parciales; pago completo al final.
- **Recursos**: 3 consultorios. Atención de martes a viernes de 7 a 22 (❓ ¿también lunes y sábado? aparecen "Lunes adri" y "sábado 17 octubre").
- **Personas**: la dueña y profesionales externas (nutricionista, peluquería) que usan el espacio. ❓ En las jornadas de depilación podría haber una operadora a la que se le paga aparte, pero la única pista es una etiqueta vacía de 2022 (ver pregunta 8).
- **Equipos alquilados** ❓: la misma plantilla de 2022 tiene una fila "ALQUILER MAQUINA", lo que sugiere que la máquina de depilación se alquila por jornada. No se sabe si sigue siendo así ni si pasa lo mismo con el HIFU.

---

## 2. Objetivos del sistema
1. Una **agenda única** por consultorio y profesional, sin copiar hojas cada semana.
2. **Ficha de cliente** con datos de contacto e historial de sesiones.
3. Control de **paquetes**: cuántas sesiones se vendieron, cuántas se hicieron y cuántas quedan.
4. Control de **pagos y deudas** por cliente.
5. **Cierre de caja** automático: cuánto se cobró, por qué medio y, si corresponde, costos y ganancia de cada jornada.
6. Bajar las **ausencias** con confirmación y recordatorios.

---

## 3. Actores
| Actor | Qué hace |
|---|---|
| **Dueña / Admin** | Todo: agenda, clientes, precios, caja y reportes. |
| **Operadora / Profesional** ❓ | *Solo si existe y va a usar el sistema (pregunta 8).* Ve su agenda del día y marca la asistencia y la sesión realizada. No ve la caja. |
| **Nutricionista** | Hoy anota sus propios pacientes. Se asume que maneja sus propios turnos: necesita cargarlos y ver solo los suyos ❓ (falta confirmarlo con la dueña). |
| **Cliente** (fase 2) | Recibe recordatorios; más adelante podría reservar online. |

---

## 4. Requerimientos funcionales

### 4.1 Clientes
- **RF-01** Alta, baja y modificación de clientes: nombre, apellido, DNI (opcional), teléfono / WhatsApp, fecha de nacimiento y observaciones.
- **RF-02** Ficha médica o estética ❓: contraindicaciones, fototipo (para depilación), medicación y consentimiento firmado.
- **RF-03** Buscador rápido por nombre o teléfono.
- **RF-04** Historial del cliente: turnos, sesiones realizadas, paquetes, pagos y deuda.
- **RF-05** Relación entre clientes (opcional): "hijo de Lore", "esposo de…", "mamá de Nacho".
- **RF-06** Importar los clientes que hoy están en las planillas.

### 4.2 Servicios y precios
- **RF-07** Catálogo de servicios: nombre, categoría (depilación, corporal, facial, HIFU…), duración por defecto y precio vigente.
- **RF-08** Zonas de depilación y **promos** (promo 1 a 6 = combinaciones de zonas con precio).
- **RF-09** Historial de precios: al cambiar un precio, se guarda la fecha. Los paquetes ya vendidos conservan su precio salvo que se actualice a mano (caso "12.600 ACTUALIZADO").

### 4.3 Paquetes / tratamientos
- **RF-10** Vender un paquete a un cliente: los servicios con su cantidad de sesiones (ej.: 4 Vela + 2 MIO + 1 Crio) y el precio total.
- **RF-11** Paquetes "plantilla" reutilizables, con opción de armar uno a medida.
- **RF-12** Cada turno realizado descuenta una sesión del paquete. La ficha muestra **realizadas / restantes** con sus fechas.
- **RF-13** Estado del paquete: activo, finalizado o vencido ❓. Fecha estimada de fin ("9/9 termina tratamiento").

### 4.4 Agenda / turnos
- **RF-14** Vista **semanal y diaria** por consultorio (3 columnas), de martes a viernes (días configurables), de 7:00 a 22:00.
- **RF-15** Crear un turno: cliente, servicio(s), consultorio, profesional, inicio y duración (la duración del servicio sugiere el fin). Se permiten horarios no redondos (16:39, 18:40).
- **RF-16** Validar que no se superpongan turnos en el mismo consultorio ni con la misma profesional.
- **RF-17** Estados del turno: *reservado → confirmado → asistió / no vino / cancelado*, con motivo de cancelación.
- **RF-18** Asociar el turno a una sesión de un paquete, o venderlo suelto.
- **RF-19** **Jornadas especiales** (depilación definitiva, HIFU): un día con turnos cada 20 o 30 min y vista tipo lista (como la planilla de 2022). ❓ Si se confirma, la jornada registra también el equipo alquilado y la operadora.
- **RF-20** Bloquear horarios (feriados, trámites, "peluquería 11:30", uso personal).
- **RF-21** Turnos de profesionales externas en la misma agenda, con su color.
- **RF-22** Reprogramar un turno arrastrándolo o editándolo.
- **RF-23** Lista de espera ❓.

### 4.5 Pagos y caja
- **RF-24** Registrar pagos: cliente, monto, fecha, medio (efectivo o transferencia) y a qué corresponde (paquete, turno suelto o seña).
- **RF-25** Pagos parciales y señas. Saldo pendiente por paquete y por cliente.
- **RF-26** Listado de **clientes con deuda**.
- **RF-27** **Cierre de jornada**: total cobrado por medio de pago. ❓ Si se confirman los costos por jornada: − alquiler de la máquina − pago a la operadora = ganancia.
- **RF-28** Gastos generales (alquiler, insumos) ❓.
- **RF-29** Liquidación a profesionales externas (alquiler de consultorio o porcentaje) ❓.

### 4.6 Comunicación
- **RF-30** Confirmar el turno por WhatsApp con un solo clic (link `wa.me` con mensaje prearmado). *MVP*.
- **RF-31** Recordatorio automático 24 h antes (API de WhatsApp o SMS). *Fase 2*.
- **RF-32** Saludo de cumpleaños (en la agenda aparece "13 cumple Cinti 😊") ❓.

### 4.7 Reportes
- **RF-33** Ingresos por día, semana y mes, desglosados por medio de pago y por servicio.
- **RF-34** Tasa de asistencia y de cancelaciones.
- **RF-35** Ocupación por consultorio.
- **RF-36** Paquetes activos con sesiones pendientes (para reactivar clientes).

---

## 5. Requerimientos no funcionales
- **RNF-01** Uso desde el **celular** (lo principal) y desde la PC. Web responsive o PWA.
- **RNF-02** Simple: tiene que ser más rápido que escribir en el Excel.
- **RNF-03** Acceso con usuario y contraseña, y roles (admin y profesional).
- **RNF-04** Datos en la nube con **backup** automático y exportación a Excel.
- **RNF-05** Datos de salud: privacidad conforme a la Ley 25.326 (Argentina).
- **RNF-06** Costo de hosting bajo o nulo (es un solo local).
- **RNF-07** Moneda ARS y formato de fecha dd/mm.

---

## 6. Modelo de datos (borrador)

```
Cliente(id, nombre, apellido, dni, telefono, nacimiento, notas, ficha_medica)
Profesional(id, nombre, tipo[duena|externa|operadora?], color)
Consultorio(id, nombre)
Servicio(id, nombre, categoria, duracion_min, precio_actual)
PrecioHistorial(servicio_id, precio, desde)
Promo(id, nombre, precio)  ── PromoZona(promo_id, servicio_id)
Paquete(id, cliente_id, fecha_venta, precio_total, estado, notas)
  └─ PaqueteItem(paquete_id, servicio_id, sesiones_total)
Turno(id, cliente_id, profesional_id, consultorio_id, inicio, fin,
      estado, motivo_cancelacion, paquete_item_id?, jornada_id?, precio?)
Jornada(id, fecha, tipo[depilacion|hifu], costo_equipo?, pago_operadora?)   -- campos ? pendientes de confirmar
Pago(id, cliente_id, fecha, monto, medio, paquete_id?, turno_id?, nota)
Bloqueo(id, consultorio_id?, inicio, fin, motivo)
```

---

## 7. Alcance propuesto

**MVP (versión 1)**
Clientes · Servicios y precios · Agenda semanal por consultorio · Paquetes con sesiones restantes · Pagos y deudas · Confirmación por WhatsApp (link) · Cierre de jornada · Importación de las planillas.

**Fase 2**
Recordatorios automáticos · Reportes · Ficha médica y consentimiento · Usuarios para profesionales · Liquidación a externas.

**Fase 3**
Reserva online para clientes · Lista de espera · Campañas (cumpleaños, reactivación).

---

## 8. Preguntas para la dueña ❓
1. ¿La nutricionista va a cargar sus turnos en el sistema, o se los cargás vos? ¿Alguien más lo va a usar?
2. ¿Qué días y horarios atiende el local? ¿La depilación definitiva se hace en fechas sueltas (por ejemplo, algún sábado)?
3. ¿Los 3 consultorios se usan a la vez? ¿Algún servicio necesita un consultorio o equipo en particular?
4. ¿Cuánto dura cada servicio (Vela, MIO, Crio, depilación por zona, HIFU, facial)?
5. ¿Qué incluye cada promo (1 a 6) y cuánto cuesta hoy?
6. ¿Cómo se arma y se cobra un paquete? ¿Por adelantado, en cuotas o por sesión? ¿Los paquetes vencen?
7. Cuando sube un precio, ¿los paquetes ya vendidos se actualizan?
8. En una planilla de depilación de 2022 aparecen las filas "ALQUILER MAQUINA" y "PAGO OPERADORA" (vacías). ¿Quién hace hoy la depilación definitiva?
   - a) Una técnica que viene con la máquina alquilada.
   - b) Una persona que contratás vos para esas jornadas.
   - c) Vos misma.
   - d) Ya no se hace así.

   Según la respuesta: ¿cómo se le paga (monto fijo, por cliente o porcentaje)? ¿La máquina se sigue alquilando por jornada, y a cuánto? ¿Con el HIFU pasa lo mismo?
9. ¿La nutricionista y la peluquería pagan alquiler del consultorio? ¿Querés llevar esa cuenta?
10. ¿Qué datos de salud pedís hoy (fototipo, contraindicaciones)? ¿Usás consentimiento firmado?
11. ¿Cómo confirmás los turnos hoy? ¿Por WhatsApp a mano?
12. ¿Qué problema te molesta más hoy? (para priorizar)
13. ¿Lo vas a usar sobre todo desde el celular o desde la compu?
14. ¿Querés que los clientes puedan sacar turno solos más adelante?
