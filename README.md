# DepilArte — MVP

Sistema de turnos, clientes, paquetes y caja para el centro de estética.
Los requerimientos están en [REQUERIMIENTOS.md](REQUERIMIENTOS.md).

## Correr

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/ (sitio estático)
```

## Qué incluye

| Sección | Qué hace |
|---|---|
| **Agenda** | Grilla diaria por consultorio (o lista), navegación por semana. Clic en un hueco crea un turno. Estados: reservado, confirmado, asistió, no vino o cancelado (con motivo). Avisa si se superpone con otro turno del mismo consultorio o de la misma profesional. Botón para confirmar por WhatsApp. |
| **Depilación** y **Nutricionista** | Solo los turnos de esa categoría, organizados por fecha (cualquier día, también sábados). Usan la categoría del servicio: tiene que empezar con "Depil" o "Nutri". |
| **Clientes** | Buscador y filtros (con deuda, con sesiones pendientes). Ficha con datos, notas, paquetes, historial de turnos y pagos. |
| **Paquetes** | Varios servicios con cantidad de sesiones cada uno (ej.: 4 Vela + 2 MIO + 1 Crio). Las sesiones se descuentan cuando el turno se marca "Asistió". Muestra hechas, reservadas y restantes, y lo pagado y lo que falta. |
| **Caja** | Día, semana o mes: efectivo, transferencia, gastos (alquiler de máquina, operadora, insumos…), neto y lista de clientes que deben. |
| **Servicios** | Catálogo editable con duración y precio. Los precios de las promos de depilación vienen de la planilla; el resto está en $0 para completar. |
| **Ajustes** | Días y horario de atención, consultorios, backup y restauración en JSON. |

## Limitaciones conocidas (a propósito, para el MVP)

- **Los datos se guardan en el navegador** (localStorage) del dispositivo donde se usa. Por ahora no se sincronizan entre el celular y la compu. Hay que descargar el backup seguido desde Ajustes.
- No hay usuarios ni contraseñas.
- No hay recordatorios automáticos; el botón de WhatsApp abre el chat con el mensaje armado.
- No se importan las planillas viejas (hay que cargar los clientes a mano o al dar turnos).

## Próximo paso sugerido

Pasar los datos a una base en la nube (por ejemplo Supabase o Neon) con login, para usarlo desde varios dispositivos. El modelo de datos de `src/types.ts` ya está pensado para eso.

## Estructura

```
src/
  types.ts        modelo de datos
  store.ts        estado + persistencia + reglas (saldos, sesiones, superposiciones)
  utils.ts        fechas, moneda, link de WhatsApp
  pages/          Agenda, Jornadas (depilación y nutricionista), Clientes, Caja, Servicios, Ajustes
  components/     Modal, ClientePicker, TurnoForm, PaqueteForm, PagoForm
```
