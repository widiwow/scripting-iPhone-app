// Estado compartido por todas las pantallas
import { useState, Widget } from "scripting"
import { actualizarRecordatorios } from "./avisos"
import { datos } from "./datos"
import { EJERCICIOS, ejercicio } from "./ejercicios"
import { traerAvance } from "./entreno"
import { generarRutina, prescribir, programaRecomendado, sugerirSegun } from "./motor"
import { juntar } from "./respaldo"
import type { Copia } from "./respaldo"
import type { Dia, Perfil, Recordatorio, Sesion } from "./tipos"

export function useApp() {
  const [perfil, setPerfil] = useState(() => datos.perfil())
  const [rutina, setRutina] = useState(() => datos.rutina())
  const [pesos, setPesos] = useState(() => datos.pesos())
  const [sesiones, setSesiones] = useState(() => datos.sesiones())
  const [actual, setActual] = useState(() => datos.actual())
  const [recordatorio, setRecordatorio] = useState(() => datos.recordatorio())
  const kg = pesos[pesos.length - 1]?.kg ?? 70

  const guardarRutina = (r: NonNullable<typeof rutina>) => {
    datos.guardarRutina(r)
    setRutina(r)
    Widget.reloadAll()
    if (recordatorio) actualizarRecordatorios() // cambian los días o los nombres
  }

  return {
    perfil, rutina, pesos, sesiones, actual, kg, recordatorio,

    async guardarRecordatorio(v: Recordatorio | null) {
      datos.guardarRecordatorio(v)
      setRecordatorio(v)
      const ok = await actualizarRecordatorios()
      if (ok || !v) return
      datos.guardarRecordatorio(null)
      setRecordatorio(null)
      await Dialog.alert({
        title: "No pude activar el recordatorio",
        message: "En Ajustes de iOS, entra a Scripting y activa las notificaciones. Después inténtalo otra vez.",
      })
    },

    // Recupera una copia sin borrar el historial que ya hay en el teléfono
    restaurar(c: Copia) {
      const j = juntar(c, pesos, sesiones)
      datos.guardarPesos(j.pesos)
      datos.guardarSesiones(j.sesiones)
      datos.guardarRutina(c.rutina)
      datos.guardarRecordatorio(c.recordatorio)
      datos.guardarPerfil(c.perfil)
      setPesos(j.pesos)
      setSesiones(j.sesiones)
      setRutina(c.rutina)
      setRecordatorio(c.recordatorio)
      setPerfil(c.perfil)
      Widget.reloadAll()
      actualizarRecordatorios()
      return { perfil: c.perfil, kg: j.pesos[j.pesos.length - 1]?.kg ?? 70 }
    },

    // Al cambiar el perfil se recalcula la rutina. Si cambió el objetivo
    // o el programa ya no existe, se vuelve a la recomendada.
    guardarPerfil(p: Perfil, pesoNuevo?: number) {
      const peso = pesoNuevo ?? kg
      if (pesoNuevo != null) {
        datos.guardarPeso(pesoNuevo)
        setPesos(datos.pesos())
      }
      datos.guardarPerfil(p)
      setPerfil(p)
      const conserva = rutina && perfil?.objetivo === p.objetivo
        && !(rutina.programa.endsWith(":mio") && p.equipo.length === 0)
        && !(rutina.programa.endsWith(":maquina") && !p.equipo.includes("multifuncional"))
        // Quien agrega equipo por primera vez pasa a la rutina que lo usa
        && !(perfil.equipo.length === 0 && p.equipo.length > 0)
      guardarRutina(generarRutina(conserva ? rutina.programa : programaRecomendado(p).id, p, peso))
    },

    usarPrograma(id: string) {
      if (perfil) guardarRutina(generarRutina(id, perfil, kg))
    },

    cambiarEjercicio(dia: string, viejo: string, nuevo: string) {
      if (!rutina || !perfil) return
      const plan = prescribir(ejercicio(nuevo), rutina.objetivo, perfil)
      guardarRutina({
        ...rutina,
        dias: rutina.dias.map((d) => d.id !== dia ? d
          : { ...d, ejercicios: d.ejercicios.map((e) => (e.ejercicioId === viejo ? plan : e)) }),
      })
    },

    guardarPeso(valor: number) {
      datos.guardarPeso(valor)
      setPesos(datos.pesos())
      Widget.reloadAll()
    },
    borrarPeso(fecha: string) {
      datos.borrarPeso(fecha)
      setPesos(datos.pesos())
      Widget.reloadAll()
    },

    // Lo que conviene hacer hoy en un ejercicio, según la última vez
    sugerencia(plan: Dia["ejercicios"][number]) {
      return sugerirSegun(sesiones, plan, { ...perfil!, objetivo: rutina?.objetivo ?? perfil!.objetivo }, kg)
    },

    // El botón de la pantalla bloqueada puede haber avanzado el entrenamiento
    recargar() {
      traerAvance()
      const s = datos.actual()
      if (JSON.stringify(s) !== JSON.stringify(actual)) setActual(s)
    },
    guardarActual(s: Sesion | null) {
      datos.guardarActual(s)
      setActual(s)
    },
    terminar(s: Sesion) {
      const lista = [...sesiones, s].sort((a, b) => a.inicio - b.inicio)
      datos.guardarSesiones(lista)
      datos.guardarActual(null)
      setSesiones(lista)
      setActual(null)
      Widget.reloadAll()
      if (recordatorio) actualizarRecordatorios() // cambian los pesos sugeridos
    },
    borrarSesion(id: string) {
      const lista = sesiones.filter((s) => s.id !== id)
      datos.guardarSesiones(lista)
      setSesiones(lista)
      Widget.reloadAll()
    },
  }
}

export type App = ReturnType<typeof useApp>

// "Polea alta · Marcy MWM-990": dónde se hace el ejercicio
export function lugar(id: string, perfil: Perfil | null) {
  const x = EJERCICIOS.find((q) => q.id === id)
  return x?.equipo.includes("multifuncional") ? perfil?.maquina?.modelo || "Multifuncional" : null
}
