export type Objetivo = "tonificar" | "musculo" | "peso" | "salto" | "fuerza" | "resistencia"

export type Equipo =
  | "multifuncional" | "mancuernas" | "dominadas" | "bicicleta" | "trotadora"
  | "barra" | "banca" | "bandas" | "kettlebell" | "cuerda" | "cajon"

// Estaciones que puede tener una máquina multifuncional
export type Estacion =
  | "polea_alta" | "polea_baja" | "press_pecho" | "mariposa" | "press_hombro"
  | "extension_pierna" | "curl_pierna" | "prensa" | "remo_sentado"
  | "predicador" | "fondos" | "elevacion_piernas" | "banca_barra"

export type Nivel = 1 | 2 | 3

export type Patron =
  | "empuje_h" | "empuje_v" | "tiron_v" | "tiron_h"
  | "rodilla" | "una_pierna" | "cadera" | "cuadriceps" | "femoral" | "pantorrilla"
  | "hombro_lateral" | "biceps" | "triceps" | "core"
  | "salto" | "salto_reactivo" | "cardio"

// peso: kilos + repeticiones · reps: solo repeticiones
// segundos: aguantar la posición · minutos: cardio
export type Modo = "peso" | "reps" | "segundos" | "minutos"

export type Ejercicio = {
  id: string
  nombre: string
  patron: Patron
  modo: Modo
  nivel: Nivel
  equipo: Equipo[]        // hace falta TODO lo de la lista ([] = sin equipo)
  estacion?: Estacion     // solo para multifuncional
  impacto?: boolean       // saltos y carrera: se evita con IMC alto
  factor?: number         // carga orientativa / peso corporal (nivel intermedio)
  porMano?: boolean       // el peso se anota por mancuerna
  salto?: number          // de a cuántos kilos sube la carga
  porLado?: boolean       // las repeticiones son por pierna o brazo
  segundaOpcion?: boolean // solo si no hay algo mejor para ese patrón
  como: string
}

export type Prescripcion = {
  ejercicioId: string
  series: number
  min: number
  max: number
  descanso: number        // segundos
}

export type Dia = { id: string; nombre: string; ejercicios: Prescripcion[] }

export type Rutina = {
  programa: string        // id del programa elegido
  nombre: string
  objetivo: Objetivo
  dias: Dia[]
}

export type Maquina = {
  modelo: string
  estaciones: Estacion[]
  pesoMax: number | null  // kilos de la torre de placas o de todos los discos, si se conoce
  fuentes: { titulo: string; url: string }[]
}

export type Perfil = {
  estatura: number        // cm
  objetivo: Objetivo
  nivel: Nivel
  dias: number[]          // días de entrenamiento: 0 = domingo ... 6 = sábado
  duracion: 30 | 45 | 60  // minutos
  equipo: Equipo[]
  maquina: Maquina | null
}

export type Serie = { kg: number; reps: number; hecha: boolean }

export type Recordatorio = { hora: number; minuto: number }

export type Descanso = { desde: number; hasta: number }

export type Sesion = {
  id: string
  fecha: string           // AAAA-MM-DD
  diaId: string
  nombre: string
  ultimo?: number         // posición del último ejercicio marcado
  inicio: number
  fin: number | null
  ejercicios: { plan: Prescripcion; series: Serie[] }[]
}

export type RegistroPeso = { fecha: string; kg: number }
