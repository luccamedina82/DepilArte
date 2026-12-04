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

- Todas las personas con acceso ven todo (clientes, notas y caja). No hay roles.
- Si dos personas editan lo mismo a la vez, queda el último cambio.
- El plan gratuito de Supabase no hace copias de seguridad: hay que descargar el backup desde Ajustes.
- No hay recordatorios automáticos; el botón de WhatsApp abre el chat con el mensaje armado.
- No se importan las planillas viejas (hay que cargar los clientes a mano o al dar turnos).

## Ponerlo en internet

Datos y usuarios en **Supabase**, la página en **Cloudflare Pages**.

1. **Supabase**: crear un proyecto.
   - En Authentication, desactivar el registro de usuarios nuevos ("Allow new users to sign up").
   - En SQL Editor, pegar y ejecutar [supabase/esquema.sql](supabase/esquema.sql).
   - En Authentication → Users, crear el usuario (email y contraseña). Después darle permiso con la última línea de ese archivo.
   - Copiar la URL del proyecto y la clave *publishable* (nunca la *secret*).
2. **Cloudflare Pages**: conectar este repositorio. Comando `npm run build`, carpeta `dist`, y las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
3. **GitHub** → Settings → Secrets and variables → Actions → **Variables**: crear `SUPABASE_URL` y `SUPABASE_KEY` con los mismos valores. Con eso, una tarea diaria consulta la base para que Supabase no la pause.

Para usar la nube también en tu compu, copiar `.env.example` como `.env.local` y completarlo. Sin ese archivo, `npm run dev` guarda los datos solo en el navegador.

## Estructura

```
src/
  types.ts        modelo de datos
  store.ts        estado + reglas (saldos, sesiones, superposiciones)
  sync.ts         guardado en la nube (Supabase)
  utils.ts        fechas, moneda, link de WhatsApp
  pages/          Agenda, Jornadas (depilación y nutricionista), Clientes, Caja, Servicios, Ajustes
  components/     Acceso (login), Modal, ClientePicker, TurnoForm, PaqueteForm, PagoForm
```
