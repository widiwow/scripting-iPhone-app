import type { Ejercicio, Equipo, Estacion, Modo, Nivel, Objetivo, Patron } from "./tipos"

export const OBJETIVOS: Record<Objetivo, { nombre: string; frase: string; icono: string }> = {
  tonificar: { nombre: "Tonificar", frase: "Definir y firmar sin buscar volumen", icono: "figure.mixed.cardio" },
  musculo: { nombre: "Ganar músculo", frase: "Hipertrofia con carga progresiva", icono: "figure.strengthtraining.traditional" },
  peso: { nombre: "Perder peso", frase: "Fuerza en circuito más cardio", icono: "flame" },
  salto: { nombre: "Salto vertical", frase: "Pliometría y potencia de piernas", icono: "figure.jumprope" },
  fuerza: { nombre: "Ganar fuerza", frase: "Pocas repeticiones, más carga", icono: "dumbbell" },
  resistencia: { nombre: "Resistencia y salud", frase: "Aguante, corazón y movilidad", icono: "heart" },
}

export const EQUIPOS: Record<Equipo, { nombre: string; icono: string }> = {
  multifuncional: { nombre: "Multifuncional o banca combo", icono: "square.grid.3x3.square" },
  mancuernas: { nombre: "Mancuernas", icono: "dumbbell" },
  dominadas: { nombre: "Barra de dominadas", icono: "figure.climbing" },
  bicicleta: { nombre: "Bicicleta", icono: "figure.indoor.cycle" },
  trotadora: { nombre: "Trotadora", icono: "figure.run" },
  barra: { nombre: "Barra y discos", icono: "figure.strengthtraining.traditional" },
  banca: { nombre: "Banca", icono: "bed.double" },
  bandas: { nombre: "Bandas elásticas", icono: "figure.flexibility" },
  kettlebell: { nombre: "Pesa rusa", icono: "scalemass" },
  cuerda: { nombre: "Cuerda para saltar", icono: "figure.jumprope" },
  cajon: { nombre: "Cajón de saltos", icono: "shippingbox" },
}

// Palabras que delatan cada estación en fichas de producto (español e inglés)
export const ESTACIONES: Record<Estacion, { nombre: string; claves: string[] }> = {
  banca_barra: { nombre: "Banca con barra y discos", claves: ["set completo de discos", "discos de", "discos en", "barra recta", "barra metalica", "barra de 1", "combo banca", "banca combo", "banca de musculacion", "banco de musculacion", "weight bench", "olympic bench"] },
  polea_alta: { nombre: "Polea alta", claves: ["polea alta", "polea superior", "jalon", "lat pull", "lat bar", "high pulley", "dorsales", "barra dorsal"] },
  polea_baja: { nombre: "Polea baja", claves: ["polea baja", "polea inferior", "low pulley", "low row", "lower pulley"] },
  press_pecho: { nombre: "Press de pecho", claves: ["press de pecho", "press pecho", "press de banca", "chest press", "bench press", "prensa de pecho"] },
  mariposa: { nombre: "Mariposa / pec deck", claves: ["mariposa", "pec deck", "pec fly", "butterfly", "pec dec", "contractora", "chest fly", "aperturas"] },
  press_hombro: { nombre: "Press de hombros", claves: ["press de hombro", "press hombro", "press militar", "shoulder press", "overhead press"] },
  extension_pierna: { nombre: "Extensión de piernas", claves: ["extension de pierna", "extensiones de pierna", "leg extension", "leg developer", "extension de cuadriceps", "desarrollador de pierna", "desarrollador con rodillo", "estacion de pierna", "estaciones para pierna", "extensiones y curl"] },
  curl_pierna: { nombre: "Curl femoral", claves: ["curl femoral", "curl de pierna", "leg curl", "leg developer", "flexion de pierna", "desarrollador de pierna", "desarrollador con rodillo", "curls de pierna", "estacion de pierna", "estaciones para pierna"] },
  prensa: { nombre: "Prensa de piernas", claves: ["leg press", "prensa de pierna", "press de pierna", "prensa pierna"] },
  remo_sentado: { nombre: "Remo sentado", claves: ["remo sentado", "remo bajo", "seated row", "mid row", "remo horizontal"] },
  predicador: { nombre: "Banco predicador", claves: ["predicador", "preacher", "larry scott", "banco scott", "scott", "arm curl"] },
  fondos: { nombre: "Fondos", claves: ["fondos", "paralelas", "dip station", "dips", "vkr", "power tower"] },
  elevacion_piernas: { nombre: "Elevación de piernas", claves: ["elevacion de pierna", "elevacion de rodilla", "vertical knee", "knee raise", "leg raise", "vkr"] },
}

// Lo que trae casi cualquier multifuncional doméstica
export const ESTACIONES_BASICAS: Estacion[] =
  ["polea_alta", "polea_baja", "press_pecho", "mariposa", "extension_pierna"]

// Banca combo: se carga con discos y no tiene poleas
export const ESTACIONES_BANCA: Estacion[] = ["banca_barra", "extension_pierna", "curl_pierna"]

type Extra = Partial<Pick<Ejercicio, "estacion" | "impacto" | "factor" | "porMano" | "porLado" | "segundaOpcion" | "salto">>
const e = (
  id: string, nombre: string, patron: Patron, modo: Modo, nivel: Nivel,
  equipo: Equipo[], como: string, extra: Extra = {},
): Ejercicio => ({ id, nombre, patron, modo, nivel, equipo, como, ...extra })

const M: Equipo[] = ["multifuncional"]
// Banca combo: se anotan solo los discos, que se ponen de a pares (2,5 + 2,5)
const B = (factor: number, extra: Extra = {}): Extra => ({ estacion: "banca_barra", factor, salto: 5, ...extra })

export const EJERCICIOS: Ejercicio[] = [
  // ── Banca combo con barra y discos ────────────────
  e("combo_press", "Press de banca con barra", "empuje_h", "peso", 1, M, "Escápulas juntas y pies firmes. Baja la barra al pecho medio y empuja. Pon los seguros y no llegues al fallo si entrenas a solas.", B(0.45)),
  e("combo_inclinado", "Press inclinado con barra", "empuje_h", "peso", 1, M, "Respaldo a unos 30°. Baja la barra a la parte alta del pecho y empuja.", B(0.38)),
  e("combo_militar", "Press de hombros con barra", "empuje_v", "peso", 1, M, "De pie, abdomen y glúteos firmes. Empuja la barra desde los hombros hasta arriba.", B(0.25)),
  e("combo_pullover", "Pullover con barra en banca", "tiron_v", "peso", 1, M, "Acostado, codos algo flexionados. Lleva la barra atrás de la cabeza y vuelve usando la espalda.", B(0.18)),
  e("combo_remo", "Remo inclinado con barra", "tiron_h", "peso", 1, M, "Torso inclinado y espalda recta. Lleva la barra al ombligo juntando las escápulas.", B(0.4)),
  e("combo_sentadilla", "Sentadilla con barra ligera", "rodilla", "peso", 1, M, "Lleva la barra a la parte delantera de los hombros. Baja con el pecho alto y sube empujando el suelo.", B(0.4)),
  e("combo_bulgara", "Sentadilla búlgara con barra ligera", "una_pierna", "peso", 2, M, "Pie trasero sobre la banca y barra en los hombros. Baja recto y empuja con el talón.", B(0.2, { porLado: true })),
  e("combo_zancada", "Zancadas con barra ligera", "una_pierna", "peso", 1, M, "Barra en los hombros. Paso largo atrás, rodilla cerca del suelo.", B(0.2, { porLado: true })),
  e("combo_rumano", "Peso muerto rumano con barra", "cadera", "peso", 1, M, "Cadera atrás, rodillas apenas flexionadas y barra pegada a las piernas. Baja hasta media pierna.", B(0.5)),
  e("combo_cadera", "Empuje de cadera en la banca", "cadera", "peso", 1, M, "Espalda alta en el borde de la banca y barra sobre la cadera, con una toalla. Sube apretando glúteos. Asegura que la banca no se mueva.", B(0.5)),
  e("combo_talones", "Elevación de talones con barra", "pantorrilla", "peso", 1, M, "Barra en los hombros. Sube en punta de pies, pausa 1 segundo y baja completo.", B(0.4)),
  e("combo_curl", "Curl de bíceps con barra", "biceps", "peso", 1, M, "Codos fijos. Sube sin balancear la espalda.", B(0.2)),
  e("combo_frances", "Press francés con barra", "triceps", "peso", 1, M, "Acostado, baja la barra hacia la frente doblando solo los codos y extiende. Empieza muy liviano.", B(0.15)),
  e("combo_crunch", "Crunch con disco", "core", "peso", 1, M, "Acostado, disco sobre el pecho. Sube los hombros sin tirar del cuello.", { estacion: "banca_barra", factor: 0.06 }),

  // ── Empuje horizontal ─────────────────────────────
  e("press_banca", "Press de banca con barra", "empuje_h", "peso", 2, ["barra", "banca"], "Escápulas juntas, baja la barra al pecho medio y empuja sin despegar los glúteos. Entrena acompañado o con topes.", { factor: 0.6 }),
  e("press_maquina", "Press de pecho en máquina", "empuje_h", "peso", 1, M, "Agarres a la altura del pecho. Empuja sin bloquear los codos y vuelve lento.", { estacion: "press_pecho", factor: 0.5 }),
  e("press_mancuernas", "Press con mancuernas en banca", "empuje_h", "peso", 1, ["mancuernas", "banca"], "Baja las mancuernas a los lados del pecho con los codos a 45° y empuja hacia arriba.", { factor: 0.22, porMano: true }),
  e("press_suelo", "Press de suelo con mancuernas", "empuje_h", "peso", 1, ["mancuernas"], "Acostado en el piso, baja hasta que los codos toquen el suelo y empuja.", { factor: 0.2, porMano: true }),
  e("mariposa", "Aperturas en mariposa", "empuje_h", "peso", 1, M, "Codos algo flexionados. Junta los brazos apretando el pecho y abre controlado.", { estacion: "mariposa", factor: 0.35 }),
  e("press_banda", "Press de pecho con banda", "empuje_h", "reps", 1, ["bandas"], "Banda por detrás de la espalda. Empuja al frente y vuelve lento."),
  e("flexiones", "Flexiones de brazos", "empuje_h", "reps", 2, [], "Cuerpo recto de cabeza a talones. Baja el pecho cerca del suelo y empuja."),
  e("flexiones_rodillas", "Flexiones con apoyo de rodillas", "empuje_h", "reps", 1, [], "Igual que una flexión, con las rodillas en el suelo y la cadera extendida."),
  e("flexiones_declinadas", "Flexiones con pies elevados", "empuje_h", "reps", 3, [], "Pies sobre una silla firme. Mantén el abdomen apretado."),

  // ── Empuje vertical ───────────────────────────────
  e("press_militar", "Press militar con barra", "empuje_v", "peso", 2, ["barra"], "De pie, abdomen y glúteos firmes. Empuja la barra desde los hombros hasta arriba.", { factor: 0.38 }),
  e("press_hombro_maquina", "Press de hombros en máquina", "empuje_v", "peso", 1, M, "Espalda apoyada. Empuja arriba sin encoger los hombros.", { estacion: "press_hombro", factor: 0.35 }),
  e("press_hombro_mancuernas", "Press de hombros con mancuernas", "empuje_v", "peso", 1, ["mancuernas"], "Desde la altura de las orejas empuja arriba sin arquear la espalda.", { factor: 0.14, porMano: true }),
  e("push_press_kb", "Push press con pesa rusa", "empuje_v", "peso", 2, ["kettlebell"], "Flexiona un poco las rodillas y usa las piernas para impulsar la pesa.", { factor: 0.16, porLado: true }),
  e("press_hombro_banda", "Press de hombros con banda", "empuje_v", "reps", 1, ["bandas"], "Pisa la banda y empuja las manos arriba con el abdomen firme."),
  e("pica", "Flexiones en pica", "empuje_v", "reps", 2, [], "Cadera alta en forma de V invertida. Baja la cabeza hacia el suelo y empuja."),
  e("pica_pared", "Empuje inclinado en pared", "empuje_v", "reps", 1, [], "Manos en la pared por encima de los hombros. Acerca la frente y empuja."),

  // ── Tirón vertical ────────────────────────────────
  e("jalon", "Jalón al pecho en polea alta", "tiron_v", "peso", 1, M, "Lleva la barra a la parte alta del pecho sacando pecho. Sube controlado.", { estacion: "polea_alta", factor: 0.5 }),
  e("dominadas", "Dominadas", "tiron_v", "reps", 3, ["dominadas"], "Palmas al frente. Sube hasta pasar la barbilla y baja completo."),
  e("dominadas_supinas", "Dominadas con palmas hacia ti", "tiron_v", "reps", 2, ["dominadas"], "Agarre al ancho de hombros, palmas hacia ti. Sube el pecho a la barra."),
  e("dominadas_negativas", "Dominadas negativas", "tiron_v", "reps", 1, ["dominadas"], "Sube con ayuda de una silla y baja en 4 o 5 segundos."),
  e("jalon_banda", "Jalón con banda", "tiron_v", "reps", 1, ["bandas"], "Ancla la banda arriba y lleva las manos hacia el pecho."),
  e("pullover", "Pullover con mancuerna", "tiron_v", "peso", 1, ["mancuernas"], "Acostado, lleva una mancuerna atrás de la cabeza y vuelve usando la espalda.", { factor: 0.18, segundaOpcion: true }),
  e("angeles", "Ángeles boca abajo", "tiron_v", "reps", 1, [], "Boca abajo, brazos sin tocar el suelo. Llévalos de la cabeza a la cadera."),

  // ── Tirón horizontal ──────────────────────────────
  e("remo_barra", "Remo con barra", "tiron_h", "peso", 2, ["barra"], "Torso inclinado y espalda recta. Lleva la barra al ombligo.", { factor: 0.5 }),
  e("remo_maquina", "Remo sentado en máquina", "tiron_h", "peso", 1, M, "Pecho apoyado o erguido. Tira hacia el abdomen juntando las escápulas.", { estacion: "remo_sentado", factor: 0.5 }),
  e("remo_polea", "Remo en polea baja", "tiron_h", "peso", 1, M, "Sentado, espalda recta. Lleva el agarre al abdomen sin balancearte.", { estacion: "polea_baja", factor: 0.45 }),
  e("remo_mancuerna", "Remo a una mano", "tiron_h", "peso", 1, ["mancuernas"], "Apoya una mano en la banca o rodilla. Lleva el codo hacia la cadera.", { factor: 0.24, porMano: true, porLado: true }),
  e("remo_kb", "Remo con pesa rusa", "tiron_h", "peso", 1, ["kettlebell"], "Torso inclinado, espalda recta. Lleva el codo hacia la cadera.", { factor: 0.22, porLado: true }),
  e("remo_banda", "Remo con banda", "tiron_h", "reps", 1, ["bandas"], "Sentado, banda en los pies. Tira hacia el abdomen y junta las escápulas."),
  e("remo_toalla", "Remo isométrico con toalla", "tiron_h", "segundos", 1, [], "Sentado, toalla en la planta de los pies. Tira fuerte con la espalda recta y sostén."),
  e("superman", "Superman", "tiron_h", "reps", 1, [], "Boca abajo, eleva pecho, brazos y piernas. Sostén 2 segundos arriba."),

  // ── Rodilla ───────────────────────────────────────
  e("sentadilla_barra", "Sentadilla con barra", "rodilla", "peso", 2, ["barra"], "Barra sobre los trapecios. Baja con el pecho alto y las rodillas siguiendo los pies. Usa soportes.", { factor: 0.8 }),
  e("prensa", "Prensa de piernas", "rodilla", "peso", 1, M, "Baja hasta 90° sin despegar la cadera. No bloquees las rodillas.", { estacion: "prensa", factor: 1.1 }),
  e("sentadilla_goblet", "Sentadilla copa con mancuerna", "rodilla", "peso", 1, ["mancuernas"], "Mancuerna pegada al pecho. Baja entre las piernas con la espalda recta.", { factor: 0.25 }),
  e("sentadilla_kb", "Sentadilla copa con pesa rusa", "rodilla", "peso", 1, ["kettlebell"], "Pesa pegada al pecho. Baja entre las piernas con la espalda recta.", { factor: 0.25 }),
  e("sentadilla_banda", "Sentadilla con banda", "rodilla", "reps", 1, ["bandas"], "Pisa la banda y sostenla en los hombros. Baja y sube con fuerza."),
  e("sentadilla", "Sentadilla libre", "rodilla", "reps", 1, [], "Pies al ancho de hombros. Baja como si te sentaras y sube empujando el suelo."),
  e("sentadilla_tempo", "Sentadilla lenta con pausa", "rodilla", "reps", 2, [], "Baja en 3 segundos, pausa 2 abajo y sube rápido."),

  // ── Una pierna ────────────────────────────────────
  e("bulgara_mancuernas", "Sentadilla búlgara con mancuernas", "una_pierna", "peso", 2, ["mancuernas"], "Pie trasero sobre una silla o banca. Baja recto y empuja con el talón.", { factor: 0.13, porMano: true, porLado: true }),
  e("zancada_mancuernas", "Zancadas con mancuernas", "una_pierna", "peso", 1, ["mancuernas"], "Paso largo atrás, rodilla cerca del suelo, torso erguido.", { factor: 0.12, porMano: true, porLado: true }),
  e("zancada_barra", "Zancadas con barra", "una_pierna", "peso", 3, ["barra"], "Barra sobre los trapecios. Paso atrás controlado.", { factor: 0.4, porLado: true }),
  e("subida_cajon", "Subidas al cajón", "una_pierna", "reps", 1, ["cajon"], "Sube empujando con el talón de arriba, sin impulso de la otra pierna.", { porLado: true }),
  e("bulgara", "Sentadilla búlgara", "una_pierna", "reps", 2, [], "Pie trasero sobre una silla firme. Baja recto y sube.", { porLado: true }),
  e("zancada", "Zancadas hacia atrás", "una_pierna", "reps", 1, [], "Paso largo atrás, rodilla cerca del suelo, torso erguido.", { porLado: true }),

  // ── Cadera ────────────────────────────────────────
  e("peso_muerto", "Peso muerto con barra", "cadera", "peso", 3, ["barra"], "Barra pegada a las piernas y espalda neutra. Empuja el suelo y extiende la cadera.", { factor: 0.95 }),
  e("rumano_barra", "Peso muerto rumano con barra", "cadera", "peso", 2, ["barra"], "Cadera atrás, rodillas apenas flexionadas. Baja hasta media pierna.", { factor: 0.65 }),
  e("rumano_mancuernas", "Peso muerto rumano con mancuernas", "cadera", "peso", 1, ["mancuernas"], "Cadera atrás y espalda recta. Siente el estiramiento atrás del muslo.", { factor: 0.2, porMano: true }),
  e("swing", "Swing con pesa rusa", "cadera", "peso", 2, ["kettlebell"], "Impulso de cadera, no de brazos. La pesa llega a la altura del pecho.", { factor: 0.22 }),
  e("pull_through", "Extensión de cadera en polea", "cadera", "peso", 1, M, "De espaldas a la polea baja, cable entre las piernas. Cadera atrás y luego extiéndela.", { estacion: "polea_baja", factor: 0.35 }),
  e("rumano_banda", "Peso muerto con banda", "cadera", "reps", 1, ["bandas"], "Pisa la banda, cadera atrás y sube apretando glúteos."),
  e("puente_una", "Puente de glúteo a una pierna", "cadera", "reps", 2, [], "Un pie apoyado. Eleva la cadera hasta alinear hombro, cadera y rodilla.", { porLado: true }),
  e("puente", "Puente de glúteo", "cadera", "reps", 1, [], "Talones cerca de la cadera. Sube apretando glúteos y sostén 1 segundo."),

  // ── Aislamiento de piernas ────────────────────────
  e("extension_pierna", "Extensión de piernas", "cuadriceps", "peso", 1, M, "Extiende sin golpear arriba y baja en 2 o 3 segundos.", { estacion: "extension_pierna", factor: 0.35 }),
  e("sentadilla_pared", "Sentadilla en pared", "cuadriceps", "segundos", 1, [], "Espalda en la pared y muslos paralelos al suelo. Sostén."),
  e("curl_femoral", "Curl femoral en máquina", "femoral", "peso", 1, M, "Flexiona llevando los talones a los glúteos y vuelve lento.", { estacion: "curl_pierna", factor: 0.25 }),
  e("curl_toalla", "Curl femoral deslizante", "femoral", "reps", 2, [], "Boca arriba, talones sobre una toalla. Cadera arriba, desliza y recoge."),
  e("puente_talones", "Puente con talones lejos", "femoral", "reps", 1, [], "Puente de glúteo con los pies más lejos para cargar atrás del muslo."),
  e("pantorrilla_mancuernas", "Elevación de talones con mancuernas", "pantorrilla", "peso", 1, ["mancuernas"], "Sube en punta de pies, pausa 1 segundo y baja completo.", { factor: 0.2, porMano: true }),
  e("pantorrilla", "Elevación de talones", "pantorrilla", "reps", 1, [], "Sube en punta de pies, pausa 1 segundo y baja completo. Mejor en un escalón."),

  // ── Hombro y brazos ───────────────────────────────
  e("lateral_mancuernas", "Elevaciones laterales", "hombro_lateral", "peso", 1, ["mancuernas"], "Sube los brazos hasta la altura del hombro sin balancearte.", { factor: 0.07, porMano: true }),
  e("lateral_polea", "Elevación lateral en polea", "hombro_lateral", "peso", 1, M, "Cable por delante del cuerpo. Sube hasta el hombro.", { estacion: "polea_baja", factor: 0.06, porLado: true }),
  e("face_pull", "Tirón a la cara en polea alta", "hombro_lateral", "peso", 1, M, "Tira hacia la cara abriendo los codos.", { estacion: "polea_alta", factor: 0.2 }),
  e("lateral_banda", "Elevaciones laterales con banda", "hombro_lateral", "reps", 1, ["bandas"], "Pisa la banda y sube los brazos hasta el hombro."),
  e("toques_hombro", "Plancha con toques de hombro", "hombro_lateral", "reps", 1, [], "En plancha alta, toca el hombro contrario sin girar la cadera."),
  e("curl_mancuernas", "Curl de bíceps con mancuernas", "biceps", "peso", 1, ["mancuernas"], "Codos pegados al cuerpo. Sube girando la palma hacia ti.", { factor: 0.11, porMano: true }),
  e("curl_barra", "Curl de bíceps con barra", "biceps", "peso", 1, ["barra"], "Codos fijos. Sube sin balancear la espalda.", { factor: 0.28 }),
  e("curl_predicador", "Curl en banco predicador", "biceps", "peso", 1, M, "Brazos apoyados en el cojín. Baja casi hasta extender.", { estacion: "predicador", factor: 0.2 }),
  e("curl_polea", "Curl de bíceps en polea baja", "biceps", "peso", 1, M, "Codos pegados al cuerpo. Sube y baja controlado.", { estacion: "polea_baja", factor: 0.25 }),
  e("curl_banda", "Curl de bíceps con banda", "biceps", "reps", 1, ["bandas"], "Pisa la banda, codos fijos y sube."),
  e("triceps_polea", "Extensión de tríceps en polea alta", "triceps", "peso", 1, M, "Codos pegados al cuerpo. Extiende abajo y sube hasta 90°.", { estacion: "polea_alta", factor: 0.25 }),
  e("fondos", "Fondos en paralelas", "triceps", "reps", 3, M, "Baja hasta 90° de codo y empuja sin encoger los hombros.", { estacion: "fondos" }),
  e("triceps_mancuerna", "Extensión de tríceps sobre la cabeza", "triceps", "peso", 1, ["mancuernas"], "Una mancuerna a dos manos por detrás de la cabeza. Extiende los codos.", { factor: 0.14 }),
  e("triceps_banda", "Extensión de tríceps con banda", "triceps", "reps", 1, ["bandas"], "Ancla la banda arriba y extiende los codos."),
  e("fondos_silla", "Fondos en silla", "triceps", "reps", 1, [], "Manos en una silla firme. Baja hasta 90° de codo y empuja."),
  e("flexiones_cerradas", "Flexiones cerradas", "triceps", "reps", 2, [], "Manos bajo el pecho y codos pegados al cuerpo."),

  // ── Core ──────────────────────────────────────────
  e("crunch_polea", "Crunch en polea alta", "core", "peso", 1, M, "De rodillas, lleva las costillas a la cadera redondeando la espalda.", { estacion: "polea_alta", factor: 0.3 }),
  e("elevacion_colgado", "Elevación de rodillas colgado", "core", "reps", 2, ["dominadas"], "Colgado de la barra, lleva las rodillas al pecho sin balanceo."),
  e("elevacion_maquina", "Elevación de rodillas en paralelas", "core", "reps", 1, M, "Espalda apoyada, lleva las rodillas al pecho.", { estacion: "elevacion_piernas" }),
  e("plancha", "Plancha", "core", "segundos", 1, [], "Antebrazos en el suelo, cuerpo recto, abdomen y glúteos apretados."),
  e("plancha_lateral", "Plancha lateral", "core", "segundos", 1, [], "Codo bajo el hombro y cadera arriba.", { porLado: true }),
  e("bicho", "Bicho muerto", "core", "reps", 1, [], "Boca arriba, baja brazo y pierna contrarios sin despegar la zona lumbar.", { porLado: true }),
  e("elevacion_suelo", "Elevación de piernas", "core", "reps", 2, [], "Boca arriba, baja las piernas lento sin arquear la espalda."),

  // ── Saltos ────────────────────────────────────────
  e("salto_cajon", "Salto al cajón", "salto", "reps", 2, ["cajon"], "Salta y cae suave con las rodillas flexionadas. Baja caminando.", { impacto: true }),
  e("salto_mancuernas", "Sentadilla con salto y mancuernas", "salto", "peso", 3, ["mancuernas"], "Carga ligera. Baja a media sentadilla y salta explosivo.", { factor: 0.06, porMano: true, impacto: true }),
  e("salto_contra", "Salto vertical máximo", "salto", "reps", 1, [], "Contramovimiento rápido, usa los brazos y salta lo más alto posible. Cae suave.", { impacto: true }),
  e("salto_largo", "Salto largo sin carrera", "salto", "reps", 2, [], "Impulso con brazos y cae estable. Reinicia en cada repetición.", { impacto: true }),
  e("salto_tijera", "Zancada con salto", "salto", "reps", 3, [], "Desde zancada, salta y cambia de pierna en el aire.", { impacto: true, porLado: true }),
  e("subida_rapida", "Sentadilla explosiva sin salto", "salto", "reps", 1, [], "Baja lento y sube lo más rápido que puedas hasta la punta de los pies."),
  e("salto_profundidad", "Salto en profundidad", "salto_reactivo", "reps", 3, ["cajon"], "Déjate caer de un cajón bajo y salta al instante de tocar el suelo.", { impacto: true }),
  e("cuerda_doble", "Saltos de cuerda", "salto_reactivo", "segundos", 1, ["cuerda"], "Rebotes cortos sobre la punta de los pies, tobillos firmes.", { impacto: true }),
  e("pogo", "Saltos de tobillo", "salto_reactivo", "reps", 1, [], "Rodillas casi rectas, rebota rápido usando los tobillos.", { impacto: true }),
  e("talones_rapidos", "Elevación de talones rápida", "salto_reactivo", "reps", 1, [], "Sube explosivo en punta de pies y baja controlado."),

  // ── Cardio ────────────────────────────────────────
  e("trotadora_intervalos", "Intervalos en trotadora", "cardio", "minutos", 2, ["trotadora"], "1 minuto rápido y 1 minuto suave, alternando.", { impacto: true }),
  e("trotadora_caminata", "Caminata inclinada en trotadora", "cardio", "minutos", 1, ["trotadora"], "Inclinación de 5 a 10 % a un ritmo en que puedas hablar."),
  e("bici_intervalos", "Intervalos en bicicleta", "cardio", "minutos", 2, ["bicicleta"], "30 segundos fuerte y 60 suave, alternando."),
  e("bici_suave", "Bicicleta a ritmo constante", "cardio", "minutos", 1, ["bicicleta"], "Ritmo en que puedas hablar. Sillín a la altura de la cadera."),
  e("cuerda_cardio", "Cuerda por intervalos", "cardio", "minutos", 2, ["cuerda"], "40 segundos saltando y 20 de pausa.", { impacto: true }),
  e("circuito", "Circuito: jumping jacks y escaladores", "cardio", "minutos", 2, [], "30 segundos de cada uno con 15 de pausa.", { impacto: true }),
  e("marcha", "Marcha con rodillas altas", "cardio", "minutos", 1, [], "En el lugar, a ritmo constante y moviendo los brazos. También sirve caminar afuera."),
]

const INDICE = new Map(EJERCICIOS.map((x) => [x.id, x]))
export const ejercicio = (id: string) => INDICE.get(id) ?? EJERCICIOS[0]
