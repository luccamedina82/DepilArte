import { X } from 'lucide-react'
import { getDB, replaceDB, seed, setDB, useDB } from '../store'
import { confirmar, informar, notificar } from '../components/Dialogos'
import { enPrueba, vacia } from '../prueba'
import { enNube, salir } from '../sync'
import type { Config, DB } from '../types'
import { DIAS, hoy } from '../utils'

export default function Ajustes() {
  const db = useDB()
  const c = db.config
  const set = (patch: Partial<Config>) => setDB((d) => ({ ...d, config: { ...d.config, ...patch } }))

  const quitarConsultorio = async () => {
    const n = c.consultorios.length
    const turnos = db.turnos.filter((t) => t.consultorio === n && t.fecha >= hoy() && t.estado !== 'cancelado').length
    const ok = await confirmar(`¿Quitar ${c.consultorios[n - 1]}?`, {
      texto: turnos ? `Tiene ${turnos} ${turnos === 1 ? 'turno dado' : 'turnos dados'} que ${turnos === 1 ? 'deja' : 'dejan'} de verse en la grilla. En la lista se siguen viendo.` : 'No tiene turnos dados.',
      si: 'Quitar', peligro: turnos > 0,
    })
    if (ok) set({ consultorios: c.consultorios.slice(0, -1) })
  }

  const exportar = () => {
    const blob = new Blob([JSON.stringify(getDB(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `depilarte-backup-${hoy()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importar = async (file?: File) => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text()) as DB
      if (!data.config || !Array.isArray(data.clientes)) throw new Error('formato')
      if (await confirmar('¿Reemplazar todos los datos?', { texto: `Se cambian por los del archivo: ${data.clientes.length} clientes y ${data.turnos.length} turnos.`, si: 'Reemplazar', peligro: true })) {
        replaceDB(data)
        notificar('Backup restaurado')
      }
    } catch {
      informar('No se pudo abrir el archivo', 'No es un backup de DepilArte.')
    }
  }

  const reiniciar = async () => {
    if (await confirmar('¿Borrar todos los datos?', {
      texto: `Se borran los clientes, turnos, paquetes y pagos ${enNube ? 'en todos los dispositivos' : 'de este dispositivo'}. No se puede deshacer.`,
      si: 'Borrar todo', peligro: true, escribir: 'BORRAR',
    })) {
      replaceDB(enPrueba ? vacia() : seed())
    }
  }

  return (
    <section>
      <h1>Ajustes</h1>

      <div className="cols">
        <div className="card">
          <h3>Local</h3>
          <label className="field"><span>Nombre del negocio</span><input value={c.negocio} onChange={(e) => set({ negocio: e.target.value })} /></label>
          <div className="field">
            <span>Días de atención</span>
            <div className="seg wrap">
              {DIAS.map((d, i) => (
                <button key={d} className={c.dias.includes(i) ? 'on' : ''} aria-pressed={c.dias.includes(i)}
                  onClick={() => set({ dias: c.dias.includes(i) ? c.dias.filter((x) => x !== i) : [...c.dias, i].sort() })}>
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
          <div className="row">
            <label className="field"><span>Abre (hora)</span><input type="number" min={0} max={23} value={c.horaInicio} onChange={(e) => set({ horaInicio: Number(e.target.value) })} /></label>
            <label className="field"><span>Cierra (hora)</span><input type="number" min={1} max={24} value={c.horaFin} onChange={(e) => set({ horaFin: Number(e.target.value) })} /></label>
            <label className="field">
              <span>Intervalo agenda</span>
              <select value={c.intervalo} onChange={(e) => set({ intervalo: Number(e.target.value) })}>
                {[10, 15, 20, 30, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </label>
          </div>
          <div className="field">
            <span>Consultorios</span>
            {c.consultorios.map((nombre, i) => (
              <div className="row tight" key={i}>
                <input aria-label={`Nombre del consultorio ${i + 1}`} value={nombre} onChange={(e) => set({ consultorios: c.consultorios.map((x, j) => (j === i ? e.target.value : x)) })} />
                {c.consultorios.length > 1 && i === c.consultorios.length - 1 && (
                  <button className="icon" aria-label={`Quitar ${nombre}`} onClick={quitarConsultorio}><X size={18} aria-hidden /></button>
                )}
              </div>
            ))}
            <button className="link" onClick={() => set({ consultorios: [...c.consultorios, `Consultorio ${c.consultorios.length + 1}`] })}>+ agregar consultorio</button>
          </div>
        </div>

        <div className="card">
          <h3>Copia de seguridad</h3>
          {enNube
            ? <p className="muted">Los datos se guardan en la nube y se ven en todos tus dispositivos. Igual conviene descargar una copia cada semana.</p>
            : <p className="muted">Los datos se guardan <strong>solo en este dispositivo</strong> (en el navegador). Descargá una copia seguido.</p>}
          <div className="actions">
            <button className="btn" onClick={exportar}>Descargar backup</button>
            <label className="btn ghost">
              Restaurar backup
              <input type="file" accept="application/json" hidden onChange={(e) => importar(e.target.files?.[0])} />
            </label>
          </div>
          <hr />
          <button className="link danger" onClick={reiniciar}>Borrar todos los datos</button>
        </div>

        {enNube && (
          <div className="card">
            <h3>Sesión</h3>
            <button className="btn ghost" onClick={salir}>Cerrar sesión</button>
          </div>
        )}
      </div>
    </section>
  )
}
