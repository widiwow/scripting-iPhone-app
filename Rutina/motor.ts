// Genera rutinas según objetivo, equipo, nivel, tiempo, peso y estatura.
import { EJERCICIOS, ESTACIONES_BASICAS, OBJETIVOS, ejercicio } from "./ejercicios"
import type { Dia, Ejercicio, Equipo, Modo, Objetivo, Patron, Perfil, Prescripcion, Rutina, Serie, Sesion } from "./tipos"

export const imc = (kg: number, cm: number) => kg / (cm / 100) ** 2

export function categoriaImc(v: number) {
  if (v < 18.5) return "Bajo peso"
  if (v < 25) return "Peso saludable"
  if (v < 30) return "Sobrepeso"
  return "Obesidad"
}

// ── Programas guardados ───────────────────────────────
export type Programa = {
  id: string
  objetivo: Objetivo
  equipo: "mio" | "maquina" | "ninguno"
  nombre: string
}

export function programas(p: Perfil): Programa[] {
  const objetivos = Object.keys(OBJETIVOS) as Objetivo[]
  // El objetivo del usuario va primero
  objetivos.sort((a, b) => Number(b === p.objetivo) - Number(a === p.objetivo))
  const lista: Programa[] = []
  if (p.equipo.length > 0) {
    lista.push(...objetivos.map((o) => ({ id: `${o}:mio`, objetivo: o, equipo: "mio" as const, nombre: OBJETIVOS[o].nombre })))
  }
  if (p.equipo.includes("multifuncional") && p.equipo.length > 1) {
    lista.push(...objetivos.map((o) => ({ id: `${o}:maquina`, objetivo: o, equipo: "maquina" as const, nombre: OBJETIVOS[o].nombre })))
  }
  lista.push(...objetivos.map((o) => ({ id: `${o}:ninguno`, objetivo: o, equipo: "ninguno" as const, nombre: OBJETIVOS[o].nombre })))
  return lista
}

export const programaRecomendado = (p: Perfil) => programas(p)[0]

export function equipoDe(programa: string, p: Perfil): Equipo[] {
  if (programa.endsWith(":ninguno")) return []
  if (programa.endsWith(":maquina")) return ["multifuncional"]
  return p.equipo
}

// ── Plantillas: qué patrones entrena cada día, en orden de prioridad ──
type Plantilla = { nombre: string; patrones: Patron[] }

const CUERPO_A: Plantilla = { nombre: "Cuerpo completo A", patrones: ["rodilla", "empuje_h", "tiron_h", "cadera", "core", "hombro_lateral", "biceps", "pantorrilla"] }
const CUERPO_B: Plantilla = { nombre: "Cuerpo completo B", patrones: ["cadera", "tiron_v", "empuje_v", "una_pierna", "core", "triceps", "femoral", "pantorrilla"] }
const CUERPO_C: Plantilla = { nombre: "Cuerpo completo C", patrones: ["una_pierna", "empuje_h", "tiron_v", "cuadriceps", "core", "biceps", "triceps", "hombro_lateral"] }
const TORSO_A: Plantilla = { nombre: "Torso A", patrones: ["empuje_h", "tiron_h", "empuje_v", "tiron_v", "biceps", "triceps", "hombro_lateral", "core"] }
const TORSO_B: Plantilla = { nombre: "Torso B", patrones: ["tiron_v", "empuje_v", "tiron_h", "empuje_h", "hombro_lateral", "triceps", "biceps", "core"] }
const PIERNA_A: Plantilla = { nombre: "Piernas A", patrones: ["rodilla", "cadera", "una_pierna", "cuadriceps", "pantorrilla", "core", "femoral"] }
const PIERNA_B: Plantilla = { nombre: "Piernas B", patrones: ["cadera", "una_pierna", "rodilla", "femoral", "pantorrilla", "core", "cuadriceps"] }
const EMPUJE: Plantilla = { nombre: "Empuje", patrones: ["empuje_h", "empuje_v", "empuje_h", "hombro_lateral", "triceps", "core", "triceps"] }
const TIRON: Plantilla = { nombre: "Tirón", patrones: ["tiron_v", "tiron_h", "tiron_v", "biceps", "tiron_h", "core", "biceps"] }
const POTENCIA_A: Plantilla = { nombre: "Potencia A", patrones: ["salto", "salto_reactivo", "rodilla", "cadera", "pantorrilla", "core", "una_pierna"] }
const POTENCIA_B: Plantilla = { nombre: "Potencia B", patrones: ["salto", "salto", "una_pierna", "cadera", "pantorrilla", "core", "femoral"] }
const CARDIO: Plantilla = { nombre: "Cardio y core", patrones: ["cardio", "core", "core", "cadera"] }
const conCardio = (t: Plantilla): Plantilla =>
  ({ ...t, patrones: [...t.patrones.slice(0, 3), "cardio", ...t.patrones.slice(3)] })

function plantillas(objetivo: Objetivo, n: number): Plantilla[] {
  const cuerpo = [CUERPO_A, CUERPO_B, CUERPO_C]
  let lista: Plantilla[]
  if (objetivo === "salto") {
    // Los saltos necesitan 48 h de recuperación: se intercalan con torso
    lista = n <= 2 ? [POTENCIA_A, POTENCIA_B]
      : n === 3 ? [POTENCIA_A, TORSO_A, POTENCIA_B]
      : [POTENCIA_A, TORSO_A, POTENCIA_B, TORSO_B, PIERNA_A, CARDIO]
  } else if (objetivo === "peso" || objetivo === "resistencia") {
    const c = cuerpo.map(conCardio)
    lista = n <= 3 ? c : [c[0], CARDIO, c[1], CARDIO, c[2], CARDIO]
  } else if (n <= 3) {
    lista = cuerpo
  } else if (n === 4) {
    lista = [TORSO_A, PIERNA_A, TORSO_B, PIERNA_B]
  } else {
    lista = [EMPUJE, TIRON, PIERNA_A, TORSO_B, PIERNA_B, CARDIO]
    if (n === 6 && objetivo !== "tonificar") lista = [EMPUJE, TIRON, PIERNA_A, EMPUJE, TIRON, PIERNA_B]
  }
  return lista.slice(0, n)
}

// ── Elección de ejercicios ────────────────────────────
function disponible(x: Ejercicio, equipo: Equipo[], p: Perfil) {
  if (!x.equipo.every((q) => equipo.includes(q))) return false
  if (!x.estacion) return true
  return (p.maquina?.estaciones ?? ESTACIONES_BASICAS).includes(x.estacion)
}

function puntaje(x: Ejercicio, objetivo: Objetivo, p: Perfil, imcActual: number, usados: Map<string, number>) {
  let s = x.nivel > p.nivel ? -30 * (x.nivel - p.nivel) : x.nivel * 2 // de los que puede hacer, el más exigente
  if (x.segundaOpcion) s -= 10
  if (x.modo === "peso") s += objetivo === "musculo" || objetivo === "fuerza" ? 12 : 8
  else if (x.equipo.length > 0) s += 5
  if (objetivo === "fuerza" && x.equipo.includes("barra")) s += 6
  if (x.impacto && imcActual >= 30) s -= 100
  // Variedad dentro de la semana; en cardio pesa menos que usar la máquina que tienes
  s -= (usados.get(x.id) ?? 0) * (x.patron === "cardio" ? 2 : 9)
  return s
}

// Con IMC de 30 o más se evitan saltos y carrera para cuidar rodillas y tobillos
const apto = (x: Ejercicio, p: Perfil, v: number) => x.nivel <= p.nivel && !(x.impacto && v >= 30)

export function alternativas(id: string, programa: string, p: Perfil, kg: number) {
  const base = ejercicio(id)
  const objetivo = programa.split(":")[0] as Objetivo
  const v = imc(kg, p.estatura)
  return EJERCICIOS
    .filter((x) => x.patron === base.patron && x.id !== id && disponible(x, equipoDe(programa, p), p))
    .sort((a, b) => puntaje(b, objetivo, p, v, new Map()) - puntaje(a, objetivo, p, v, new Map()))
}

// ── Series, repeticiones y descanso ───────────────────
const PRINCIPALES: Patron[] = ["empuje_h", "empuje_v", "tiron_v", "tiron_h", "rodilla", "una_pierna", "cadera"]

export function prescribir(x: Ejercicio, objetivo: Objetivo, p: Perfil): Prescripcion {
  const r = (series: number, min: number, max: number, descanso: number): Prescripcion =>
    ({ ejercicioId: x.id, series, min, max, descanso })
  const principiante = p.nivel === 1

  if (x.modo === "minutos") {
    const base = objetivo === "peso" || objetivo === "resistencia"
      ? { 30: 10, 45: 15, 60: 20 }[p.duracion] : 10
    return r(1, base, base + 5, 0)
  }
  if (x.modo === "segundos") return r(principiante ? 2 : 3, 20, principiante ? 40 : 60, 45)
  // Saltos: pocas repeticiones, descansos largos, siempre frescos
  if (x.patron === "salto") return r(principiante ? 3 : 4, 3, 5, 120)
  if (x.patron === "salto_reactivo") return r(3, 8, 12, 90)

  const principal = PRINCIPALES.includes(x.patron)
  const menos = principiante ? 1 : 0
  // Sin carga externa el rango sube: el esfuerzo se logra con más repeticiones
  const libre = x.modo === "reps"
  switch (objetivo) {
    case "fuerza":
      if (libre) return r(4 - menos, 5, 12, 120)
      return principal ? r(5 - menos, principiante ? 5 : 3, 6, 150) : r(3, 8, 10, 90)
    case "salto":
      if (libre) return r(3, 8, 15, 90)
      return principal ? r(4 - menos, 4, 6, 120) : r(3, 8, 12, 75)
    case "musculo":
      if (libre) return r(4 - menos, 8, 20, 75)
      return principal ? r(4 - menos, 8, 12, 90) : r(3, 10, 15, 60)
    case "resistencia":
      return r(3 - menos, 15, 20, 40)
    case "peso":
      return r(3, 12, 15, 45)
    default:
      return r(3, 12, 15, 60)
  }
}

export function generarRutina(programa: string, p: Perfil, kg: number): Rutina {
  const objetivo = programa.split(":")[0] as Objetivo
  const equipo = equipoDe(programa, p)
  const cantidad = { 30: 4, 45: 6, 60: 7 }[p.duracion]
  const v = imc(kg, p.estatura)
  const usados = new Map<string, number>()

  const dias: Dia[] = plantillas(objetivo, p.dias.length).map((t, i) => {
    const hoy = new Set<string>()
    const lista: Prescripcion[] = []
    for (const patron of t.patrones) {
      if (lista.length >= cantidad) break
      const mejor = EJERCICIOS
        .filter((x) => x.patron === patron && !hoy.has(x.id) && apto(x, p, v) && disponible(x, equipo, p))
        .map((x) => ({ x, s: puntaje(x, objetivo, p, v, usados) }))
        .sort((a, b) => b.s - a.s)[0]
      if (!mejor) continue
      hoy.add(mejor.x.id)
      usados.set(mejor.x.id, (usados.get(mejor.x.id) ?? 0) + 1)
      lista.push(prescribir(mejor.x, objetivo, p))
    }
    // El cardio va al final para llegar con fuerza a las cargas
    if (t !== CARDIO) lista.sort((a, b) => Number(ejercicio(a.ejercicioId).modo === "minutos") - Number(ejercicio(b.ejercicioId).modo === "minutos"))
    // Si con los descansos se pasa del tiempo elegido, se quitan los menos importantes
    const dia = { id: `d${i}`, nombre: t.nombre, ejercicios: lista }
    while (lista.length > 3 && duracionDia(dia) > p.duracion + 5) {
      const conCardio = ejercicio(lista[lista.length - 1].ejercicioId).modo === "minutos"
      lista.splice(lista.length - (conCardio ? 2 : 1), 1)
    }
    return dia
  })
  return { programa, nombre: OBJETIVOS[objetivo].nombre, objetivo, dias }
}

// ── Cargas ────────────────────────────────────────────
const paso = (x: Ejercicio) => x.salto ?? (x.porMano ? 1 : x.equipo.includes("kettlebell") ? 2 : 2.5)
const redondear = (kg: number, x: Ejercicio) => Math.max(paso(x), Math.round(kg / paso(x)) * paso(x))

// Lo máximo que se puede poner en la máquina, en saltos que existan
function topeDe(x: Ejercicio, p: Perfil) {
  const max = x.equipo.includes("multifuncional") ? p.maquina?.pesoMax : null
  return max ? Math.max(paso(x), Math.floor(max / paso(x)) * paso(x)) : null
}

// Primera vez: estimación prudente según peso y estatura.
// Con sobrepeso se usa el peso equivalente a un IMC de 25.
export function cargaInicial(x: Ejercicio, p: Perfil, kg: number) {
  if (x.modo !== "peso" || !x.factor) return 0
  const referencia = Math.min(kg, 25 * (p.estatura / 100) ** 2)
  const nivel = { 1: 0.6, 2: 1, 3: 1.25 }[p.nivel]
  const meta = { fuerza: 1.1, salto: 1, musculo: 0.9, tonificar: 0.75, peso: 0.75, resistencia: 0.6 }[p.objetivo]
  const carga = redondear(referencia * x.factor * nivel * meta, x)
  const tope = topeDe(x, p)
  return tope ? Math.min(carga, tope) : carga
}

export type Sugerencia = { kg: number; reps: number; motivo: string }

// Progresión doble: primero suben las repeticiones y después el peso.
export function sugerir(plan: Prescripcion, anterior: Serie[] | null, p: Perfil, kg: number): Sugerencia {
  const x = ejercicio(plan.ejercicioId)
  const hechas = (anterior ?? []).filter((s) => s.hecha)
  if (hechas.length === 0) {
    return { kg: cargaInicial(x, p, kg), reps: plan.min, motivo: x.modo === "peso" ? "Carga orientativa: ajústala" : "Primera vez" }
  }
  const carga = Math.max(...hechas.map((s) => s.kg))
  const peor = Math.min(...hechas.map((s) => s.reps))
  const completas = hechas.length >= plan.series
  if (x.modo !== "peso") {
    const saltos = x.patron === "salto" || x.patron === "salto_reactivo"
    if (completas && peor >= plan.max && x.modo === "reps") {
      return saltos
        ? { kg: 0, reps: plan.max, motivo: "Busca saltar más alto, no más veces" }
        : { kg: 0, reps: peor + 1, motivo: "Ya lo dominas: prueba una variante más difícil" }
    }
    const sube = x.modo === "segundos" ? 5 : 1
    return completas && peor >= plan.min
      ? { kg: 0, reps: peor + sube, motivo: `Sube a ${peor + sube}` }
      : { kg: 0, reps: Math.max(peor, 1), motivo: "Repite y completa las series" }
  }
  if (completas && peor >= plan.max) {
    const tope = topeDe(x, p)
    const nueva = carga + paso(x)
    if (tope && nueva > tope) return { kg: tope, reps: peor + 1, motivo: "Ya usas todo el peso: suma repeticiones y baja más lento" }
    return { kg: nueva, reps: plan.min, motivo: `Sube ${String(paso(x)).replace(".", ",")} kg` }
  }
  if (peor < plan.min) return { kg: carga, reps: plan.min, motivo: "Mantén el peso hasta completar" }
  return { kg: carga, reps: Math.min(peor + 1, plan.max), motivo: "Mismo peso, una repetición más" }
}

// Lo que conviene hacer en un ejercicio, según la última vez que lo hiciste
export function sugerirSegun(sesiones: Sesion[], plan: Prescripcion, p: Perfil, kg: number) {
  const previa = [...sesiones].reverse()
    .flatMap((s) => s.ejercicios)
    .find((e) => e.plan.ejercicioId === plan.ejercicioId && e.series.some((x) => x.hecha))
  return sugerir(plan, previa?.series ?? null, p, kg)
}

export const UNIDAD: Record<Modo, string> = { peso: "reps", reps: "reps", segundos: "s", minutos: "min" }

export function textoPlan(plan: Prescripcion) {
  const x = ejercicio(plan.ejercicioId)
  if (x.modo === "minutos") return `${plan.min}–${plan.max} min`
  const lado = x.porLado ? " por lado" : ""
  return `${plan.series} × ${plan.min}–${plan.max}${x.modo === "segundos" ? " s" : ""}${lado}`
}

// Minutos aproximados: trabajo + descanso + cambio de ejercicio
export function duracionDia(d: Dia) {
  const seg = d.ejercicios.reduce((t, q) => {
    const x = ejercicio(q.ejercicioId)
    if (x.modo === "minutos") return t + q.min * 60
    const trabajo = (x.modo === "segundos" ? q.max : q.max * 3) * (x.porLado ? 2 : 1)
    return t + q.series * (trabajo + q.descanso) + 45
  }, 300)
  return Math.round(seg / 300) * 5
}
