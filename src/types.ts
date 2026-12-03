export type ID = string

export interface Cliente {
  id: ID
  nombre: string
  telefono: string
  dni?: string
  nacimiento?: string // YYYY-MM-DD
  notas?: string
  creado: string
}

export interface Servicio {
  id: ID
  nombre: string
  categoria: string
  duracion: number // minutos
  precio: number
  activo: boolean
}

export interface PaqueteItem {
  servicioId: ID
  sesiones: number
}

export interface Paquete {
  id: ID
  clienteId: ID
  fecha: string // YYYY-MM-DD
  items: PaqueteItem[]
  precio: number
  notas?: string
  cerrado?: boolean
}

export type EstadoTurno = 'reservado' | 'confirmado' | 'asistio' | 'ausente' | 'cancelado'

export interface Turno {
  id: ID
  clienteId: ID
  servicioId: ID
  consultorio: number // 1..N
  fecha: string // YYYY-MM-DD
  hora: string // HH:MM
  duracion: number
  estado: EstadoTurno
  motivo?: string
  paqueteId?: ID
  precio?: number // solo si es suelto (sin paquete)
  profesional?: string
  notas?: string
}

export type MedioPago = 'efectivo' | 'transferencia'

export interface Pago {
  id: ID
  clienteId: ID
  fecha: string
  monto: number
  medio: MedioPago
  paqueteId?: ID
  turnoId?: ID
  nota?: string
}

export interface Gasto {
  id: ID
  fecha: string
  concepto: string
  monto: number
}

export interface Config {
  negocio: string
  consultorios: string[]
  dias: number[] // 0=domingo … 6=sábado
  horaInicio: number
  horaFin: number
  intervalo: number // minutos por fila de la agenda
}

export interface DB {
  version: 1 | 2
  config: Config
  clientes: Cliente[]
  servicios: Servicio[]
  paquetes: Paquete[]
  turnos: Turno[]
  pagos: Pago[]
  gastos: Gasto[]
}
