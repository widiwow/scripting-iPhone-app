// Guardado y cálculos de progreso
import { ejercicio } from "./ejercicios"
import type { Descanso, Dia, Perfil, Recordatorio, RegistroPeso, Rutina, Serie, Sesion } from "./tipos"

// "function" y no flecha: Scripting compila los .ts como TSX y ahí "<T>(" se lee como etiqueta
function leer<T>(clave: string, defecto: T): T {
  return Storage.get<T>(clave) ?? defecto
}

export const datos = {
  perfil: () => leer<Perfil | null>("perfil", null),
  rutina: () => leer<Rutina | null>("rutina", null),
  pesos: () => leer<RegistroPeso[]>("pesos", []),
  sesiones: () => leer<Sesion[]>("sesiones", []),
  actual: () => leer<Sesion | null>("actual", null),
  descanso: () => leer<Descanso | null>("descanso", null),
  recordatorio: () => leer<Recordatorio | null>("recordatorio", null),
  guardarRecordatorio: (v: Recordatorio | null) => v ? Storage.set("recordatorio", v) : Storage.remove("recordatorio"),
  fechaCopia: () => leer<string | null>("fechaCopia", null),
  guardarFechaCopia: (v: string) => Storage.set("fechaCopia", v),
  guardarPesos: (v: RegistroPeso[]) => Storage.set("pesos", v),
  guardarPerfil: (v: Perfil) => Storage.set("perfil", v),
  guardarRutina: (v: Rutina) => Storage.set("rutina", v),
  guardarSesiones: (v: Sesion[]) => Storage.set("sesiones", v),
  guardarDescanso: (v: Descanso | null) => v ? Storage.set("descanso", v) : Storage.remove("descanso"),
  guardarActual: (v: Sesion | null) => v ? Storage.set("actual", v) : Storage.remove("actual"),
  // Un registro por día: el último reemplaza al anterior
  guardarPeso(kg: number, fecha = clave(new Date())) {
    const lista = datos.pesos().filter((r) => r.fecha !== fecha)
    lista.push({ fecha, kg })
    lista.sort((a, b) => a.fecha.localeCompare(b.fecha))
    Storage.set("pesos", lista)
  },
  borrarPeso(fecha: string) {
    Storage.set("pesos", datos.pesos().filter((r) => r.fecha !== fecha))
  },
}

// ── Fechas ────────────────────────────────────────────
export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
export const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

export const clave = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export function fechaDe(k: string) {
  const [a, m, d] = k.split("-").map(Number)
  return new Date(a, m - 1, d, 12)
}
export const corta = (k: string) => `${fechaDe(k).getDate()} ${MESES[fechaDe(k).getMonth()]}`
export const diasEntre = (a: string, b: string) => Math.round((fechaDe(b).getTime() - fechaDe(a).getTime()) / 864e5)

export function lunesDe(d: Date) {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7))
  return clave(l)
}

// ── Números ───────────────────────────────────────────
export const num = (v: number, dec = 1) => {
  const [e, d] = String(Number(v.toFixed(dec))).split(".")
  const miles = e.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return d ? `${miles},${d}` : miles
}
export const conSigno = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + num(Math.abs(v))
// Acepta "72,5" y "72.5"; devuelve null si no es un número positivo
export function leerNumero(t: string | null | undefined) {
  const v = Number((t ?? "").trim().replace(",", "."))
  return t?.trim() && Number.isFinite(v) && v >= 0 ? v : null
}

// ── Qué toca hoy ──────────────────────────────────────
export const desdeLunes = (dias: number[]) => [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))

export function diaDe(fecha: Date, rutina: Rutina, perfil: Perfil): Dia | null {
  const i = desdeLunes(perfil.dias).indexOf(fecha.getDay())
  return i < 0 ? null : rutina.dias[i] ?? null
}

export function proximo(desde: Date, rutina: Rutina, perfil: Perfil) {
  for (let i = 1; i <= 7; i++) {
    const f = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + i, 12)
    const dia = diaDe(f, rutina, perfil)
    if (dia) return { dia, cuando: i === 1 ? "mañana" : `el ${DIAS[f.getDay()]}` }
  }
  return null
}

export const diaSemana = (indice: number, perfil: Perfil) => DIAS[desdeLunes(perfil.dias)[indice]] ?? ""

// ── Progreso ──────────────────────────────────────────
export type Marca = { fecha: string; valor: number; serie: Serie }

// 1RM estimado (Epley) en ejercicios con peso; mejor serie en los demás
export const valorSerie = (id: string, s: Serie) =>
  ejercicio(id).modo === "peso" ? s.kg * (1 + s.reps / 30) : s.reps

export function marcas(id: string, sesiones: Sesion[]): Marca[] {
  const salida: Marca[] = []
  for (const s of sesiones) {
    const hechas = s.ejercicios.filter((e) => e.plan.ejercicioId === id).flatMap((e) => e.series).filter((x) => x.hecha)
    if (hechas.length === 0) continue
    const serie = hechas.reduce((a, b) => (valorSerie(id, b) > valorSerie(id, a) ? b : a))
    const marca = { fecha: s.fecha, valor: valorSerie(id, serie), serie }
    const ultima = salida[salida.length - 1]
    // Dos sesiones el mismo día cuentan como un solo punto
    if (ultima?.fecha === s.fecha) {
      if (marca.valor > ultima.valor) salida[salida.length - 1] = marca
    } else salida.push(marca)
  }
  return salida
}

export function ultimasSeries(id: string, sesiones: Sesion[]): Serie[] | null {
  for (let i = sesiones.length - 1; i >= 0; i--) {
    const e = sesiones[i].ejercicios.find((x) => x.plan.ejercicioId === id && x.series.some((s) => s.hecha))
    if (e) return e.series
  }
  return null
}

export function textoSerie(id: string, s: Serie) {
  const x = ejercicio(id)
  if (x.modo === "peso") return `${num(s.kg)} kg × ${s.reps}`
  return `${s.reps} ${x.modo === "segundos" ? "s" : x.modo === "minutos" ? "min" : "reps"}`
}

export const ejerciciosHechos = (sesiones: Sesion[]) => {
  const ids = new Set<string>()
  for (const s of [...sesiones].reverse())
    for (const e of s.ejercicios) if (e.series.some((x) => x.hecha)) ids.add(e.plan.ejercicioId)
  return [...ids]
}

// Mejora de cada ejercicio de la última sesión frente a la vez anterior
export type Avance = { id: string; actual: Marca; anterior: Marca | null; record: boolean }

export function avances(sesiones: Sesion[]): Avance[] {
  return ejerciciosHechos(sesiones)
    .map((id) => {
      const m = marcas(id, sesiones)
      const actual = m[m.length - 1]
      const previas = m.slice(0, -1)
      return {
        id, actual, anterior: previas[previas.length - 1] ?? null,
        record: previas.length > 0 && previas.every((x) => x.valor < actual.valor),
      }
    })
    .sort((a, b) => b.actual.fecha.localeCompare(a.actual.fecha) || Number(b.record) - Number(a.record))
}

export const seriesHechas = (s: Sesion) => s.ejercicios.flatMap((e) => e.series).filter((x) => x.hecha).length

// Kilos movidos. Con mancuernas en ambas manos cuentan las dos.
export const volumen = (s: Sesion) => s.ejercicios.reduce((t, e) => {
  const x = ejercicio(e.plan.ejercicioId)
  if (x.modo !== "peso") return t
  const veces = x.porMano || x.porLado ? 2 : 1
  return t + e.series.reduce((v, q) => v + (q.hecha ? q.kg * q.reps * veces : 0), 0)
}, 0)

export function semanas(sesiones: Sesion[], cantidad: number) {
  const base = fechaDe(lunesDe(new Date()))
  return Array.from({ length: cantidad }, (_, i) => {
    const l = new Date(base)
    l.setDate(l.getDate() - 7 * (cantidad - 1 - i))
    const k = clave(l)
    const suyas = sesiones.filter((s) => lunesDe(fechaDe(s.fecha)) === k)
    return { lunes: k, sesiones: suyas.length, series: suyas.reduce((t, s) => t + seriesHechas(s), 0) }
  })
}

// Semanas seguidas con al menos una sesión (la actual no corta la racha)
export function racha(sesiones: Sesion[]) {
  const s = semanas(sesiones, 53).reverse()
  let n = s[0].sesiones > 0 ? 1 : 0
  for (let i = 1; i < s.length && s[i].sesiones > 0; i++) n++
  return n
}

export function cambioPeso(pesos: RegistroPeso[]) {
  if (pesos.length < 2) return null
  return pesos[pesos.length - 1].kg - pesos[0].kg
}
