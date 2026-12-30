// Copia de seguridad: un archivo .json que se guarda donde elijas en Archivos
import { clave, datos } from "./datos"
import { EJERCICIOS, OBJETIVOS } from "./ejercicios"
import type { Perfil, Recordatorio, RegistroPeso, Rutina, Sesion } from "./tipos"

export type Copia = {
  app: "rutina"; version: 1; fecha: string
  perfil: Perfil; rutina: Rutina; pesos: RegistroPeso[]; sesiones: Sesion[]; recordatorio: Recordatorio | null
}

const esFecha = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)
const esNumero = (v: unknown) => typeof v === "number" && Number.isFinite(v)

// Revisa todo antes de tocar tus datos: un archivo dañado no debe entrar a medias
export function leerCopia(texto: string): Copia {
  let c: any
  try {
    c = JSON.parse(texto)
  } catch {
    throw new Error("El archivo no es una copia de Rutina.")
  }
  if (c?.app !== "rutina") throw new Error("El archivo no es una copia de Rutina.")
  if (c.version !== 1) throw new Error("La copia es de una versión más nueva. Actualiza Rutina primero.")
  const ids = new Set(EJERCICIOS.map((x) => x.id))
  const plan = (p: any) => ids.has(p?.ejercicioId) && [p.series, p.min, p.max, p.descanso].every(esNumero)
  const p = c.perfil
  const bien = p && p.objetivo in OBJETIVOS && esNumero(p.estatura) && [1, 2, 3].includes(p.nivel) && [30, 45, 60].includes(p.duracion)
    && Array.isArray(p.dias) && p.dias.length > 0 && Array.isArray(p.equipo)
    && c.rutina?.objetivo in OBJETIVOS && typeof c.rutina.programa === "string" && Array.isArray(c.rutina.dias) && c.rutina.dias.length > 0
    && c.rutina.dias.every((d: any) => typeof d.id === "string" && typeof d.nombre === "string" && Array.isArray(d.ejercicios) && d.ejercicios.every(plan))
    && Array.isArray(c.pesos) && c.pesos.every((x: any) => esFecha(x?.fecha) && esNumero(x.kg))
    && Array.isArray(c.sesiones) && c.sesiones.every((s: any) => typeof s?.id === "string" && esFecha(s.fecha) && esNumero(s.inicio)
      && Array.isArray(s.ejercicios) && s.ejercicios.every((e: any) => plan(e?.plan)
        && Array.isArray(e.series) && e.series.every((q: any) => esNumero(q?.kg) && esNumero(q.reps))))
    && (c.recordatorio == null || (esNumero(c.recordatorio.hora) && esNumero(c.recordatorio.minuto)))
  if (!bien) throw new Error("La copia está incompleta o dañada. No cambié nada.")
  return c
}

// Junta sin borrar: si algo está en los dos lados, queda lo del teléfono
export function juntar(copia: Copia, pesos: RegistroPeso[], sesiones: Sesion[]) {
  const fechas = new Set(pesos.map((x) => x.fecha)), ids = new Set(sesiones.map((x) => x.id))
  return {
    pesos: [...pesos, ...copia.pesos.filter((x) => !fechas.has(x.fecha))].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    sesiones: [...sesiones, ...copia.sesiones.filter((x) => !ids.has(x.id))].sort((a, b) => a.inicio - b.inicio),
  }
}

const cancelado = (e: unknown) => /cancel/i.test(String(e))

// true si quedó guardada, false si se canceló
export async function guardarCopia() {
  const perfil = datos.perfil(), rutina = datos.rutina()
  if (!perfil || !rutina) return false
  const fecha = clave(new Date())
  const copia: Copia = {
    app: "rutina", version: 1, fecha, perfil, rutina,
    pesos: datos.pesos(), sesiones: datos.sesiones(), recordatorio: datos.recordatorio(),
  }
  try {
    const rutas = await DocumentPicker.exportFiles({
      files: [{ data: Data.fromRawString(JSON.stringify(copia, null, 1))!, name: `rutina-${fecha}.json` }],
    })
    if (!rutas?.length) return false
    datos.guardarFechaCopia(fecha)
    return true
  } catch (e) {
    if (cancelado(e)) return false
    throw e
  }
}

// null si se canceló
export async function elegirCopia() {
  try {
    const ruta = (await DocumentPicker.pickFiles({ types: ["public.json"] }))?.[0]
    return ruta ? leerCopia(await FileManager.readAsString(ruta)) : null
  } catch (e) {
    if (cancelado(e)) return null
    throw e
  } finally {
    DocumentPicker.stopAcessingSecurityScopedResources()
  }
}
