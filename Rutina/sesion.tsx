import { Button, HStack, Image, RoundedRectangle, Spacer, Text, TextField, TimerIntervalLabel, useEffect, useState, VStack } from "scripting"
import { App, lugar } from "./app"
import { avisarDescanso, cancelarDescanso, quitarCuenta } from "./avisos"
import { clave, datos, leerNumero, marcas, num, seriesHechas, textoSerie, ultimasSeries, valorSerie, volumen } from "./datos"
import { ejercicio } from "./ejercicios"
import { HojaEjercicio } from "./hoja_ejercicio"
import { textoPlan, UNIDAD } from "./motor"
import type { Descanso, Dia, Prescripcion, Serie, Sesion } from "./tipos"
import { Avance, Boton, C, Encabezado, Etiqueta, Hoja, Nota, Pagina, Tarjeta } from "./ui"

export function nuevaSesion(app: App, dia: Dia): Sesion {
  return {
    id: String(Date.now()), fecha: clave(new Date()), diaId: dia.id, nombre: dia.nombre,
    inicio: Date.now(), fin: null,
    ejercicios: dia.ejercicios.map((plan) => {
      const s = app.sugerencia(plan)
      return { plan, series: Array.from({ length: plan.series }, () => ({ kg: s.kg, reps: s.reps, hecha: false })) }
    }),
  }
}

function Campo({ valor, unidad, cambiar, decimal }:
  { valor: number; unidad: string; cambiar: (v: number) => void; decimal?: boolean }) {
  const [texto, escribir] = useState(num(valor))
  // Si el valor cambia desde fuera (al copiar la serie anterior), se actualiza el texto
  useEffect(() => {
    if (leerNumero(texto) !== valor) escribir(num(valor))
  }, [valor])
  return <HStack spacing={4} padding={{ horizontal: 10 }} frame={{ maxWidth: "infinity", minHeight: 40 }}
    background={<RoundedRectangle cornerRadius={14} fill={C.riel} />}>
    <TextField title={unidad} labelsHidden value={texto} textFieldStyle="plain" multilineTextAlignment="center"
      font={16} fontWeight="medium" foregroundStyle={C.tinta} keyboardType={decimal ? "decimalPad" : "numberPad"}
      onChanged={(t) => {
        escribir(t)
        const v = leerNumero(t)
        if (v != null) cambiar(decimal ? v : Math.round(v))
      }}
      onBlur={() => { if (leerNumero(texto) == null) escribir(num(valor)) }} />
    <Text font={12} foregroundStyle={C.gris}>{unidad}</Text>
  </HStack>
}

// Lo que toca después del descanso: "Press de banca con barra", "Serie 2 de 3 · 20 kg"
function siguiente(s: Sesion, ie: number) {
  const orden = [s.ejercicios[ie], ...s.ejercicios.slice(ie + 1), ...s.ejercicios.slice(0, ie)]
  const e = orden.find((q) => q.series.some((x) => !x.hecha))
  if (!e) return { nombre: "Ya puedes terminar", detalle: "" }
  const x = ejercicio(e.plan.ejercicioId)
  const is = e.series.findIndex((q) => !q.hecha)
  return {
    nombre: x.nombre,
    detalle: `Serie ${is + 1} de ${e.series.length}${x.modo === "peso" ? ` · ${num(e.series[is].kg)} kg` : ""}`,
  }
}

let avisoFallo = false // para explicarlo una sola vez

export function PantallaSesion({ app, volver }: { app: App; volver: () => void }) {
  const s = app.actual!
  // Se guarda para seguir contando si sales del entrenamiento o se cierra la app
  const [descanso, setDescanso] = useState<Descanso | null>(() => {
    const d = datos.descanso()
    return d && d.hasta > Date.now() ? d : null
  })
  const ponerDescanso = (d: Descanso | null) => {
    datos.guardarDescanso(d)
    setDescanso(d)
  }
  const cortarDescanso = () => {
    ponerDescanso(null)
    cancelarDescanso()
  }
  const [abierto, abrir] = useState<Prescripcion | null>(null)
  const total = s.ejercicios.reduce((t, e) => t + e.series.length, 0)
  const hechas = seriesHechas(s)

  useEffect(() => {
    // Al volver con el descanso ya vencido, quita su cuenta regresiva
    if (!descanso) quitarCuenta()
  }, [])

  useEffect(() => {
    if (!descanso) return
    const id = setTimeout(() => {
      HapticFeedback.heavyImpact()
      ponerDescanso(null)
      quitarCuenta()
    }, Math.max(0, descanso.hasta - Date.now()))
    return () => clearTimeout(id)
  }, [descanso])

  const editar = (ie: number, cambio: (series: Serie[]) => Serie[]) =>
    app.guardarActual({ ...s, ejercicios: s.ejercicios.map((e, i) => (i === ie ? { ...e, series: cambio(e.series) } : e)) })

  const ajustar = (ie: number, is: number, campo: "kg" | "reps", v: number) =>
    editar(ie, (series) => series.map((q, i) => {
      if (i === is) return { ...q, [campo]: v }
      // El nuevo peso se copia a las series que faltan
      return campo === "kg" && i > is && !q.hecha ? { ...q, kg: v } : q
    }))

  const marcar = (ie: number, is: number) => {
    const { plan, series } = s.ejercicios[ie]
    const lista = !series[is].hecha
    const nueva: Sesion = {
      ...s, ejercicios: s.ejercicios.map((e, i) => i !== ie ? e
        : { ...e, series: e.series.map((x, j) => (j === is ? { ...x, hecha: lista } : x)) }),
    }
    app.guardarActual(nueva)
    HapticFeedback.mediumImpact()
    if (!lista || plan.descanso === 0 || hechas + 1 >= total) return cortarDescanso()
    const desde = Date.now(), hasta = desde + plan.descanso * 1000
    ponerDescanso({ desde, hasta })
    avisarDescanso({ desde, hasta, ...siguiente(nueva, ie) }).then((ok) => {
      if (ok || avisoFallo) return
      avisoFallo = true
      Dialog.alert({
        title: "Sin aviso de descanso",
        message: "No pude programarlo. En Ajustes de iOS, entra a Scripting y activa las notificaciones con sonido. El contador sigue funcionando en la app.",
      })
    })
  }

  const terminar = async () => {
    if (hechas === 0) {
      if (await Dialog.confirm({ title: "¿Descartar entrenamiento?", message: "No marcaste ninguna serie.", confirmLabel: "Descartar", cancelLabel: "Seguir" })) {
        cortarDescanso()
        app.guardarActual(null)
        volver()
      }
      return
    }
    if (hechas < total && !(await Dialog.confirm({
      title: "¿Terminar ahora?", message: `Completaste ${hechas} de ${total} series.`, confirmLabel: "Terminar", cancelLabel: "Seguir",
    }))) return
    const records = s.ejercicios.filter((e) => {
      const antes = marcas(e.plan.ejercicioId, app.sesiones)
      const mejor = Math.max(0, ...e.series.filter((q) => q.hecha).map((q) => valorSerie(e.plan.ejercicioId, q)))
      return antes.length > 0 && antes.every((m) => m.valor < mejor)
    })
    const min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000))
    const kilos = volumen(s)
    cortarDescanso()
    app.terminar({ ...s, fin: Date.now() })
    volver()
    await Dialog.alert({
      title: "Entrenamiento guardado",
      message: [
        `${hechas} series en ${min} min`,
        kilos > 0 ? `${num(kilos, 0)} kg movidos` : "",
        records.length > 0 ? `Récord en: ${records.map((r) => ejercicio(r.plan.ejercicioId).nombre).join(", ")}` : "",
      ].filter(Boolean).join("\n"),
    })
  }

  const pie = <HStack spacing={12} padding={{ horizontal: 20, vertical: 12 }} background={C.fondo}>
    {descanso ? <HStack spacing={8} frame={{ maxWidth: "infinity", minHeight: 48 }}
      background={<RoundedRectangle cornerRadius={24} fill={C.activo} />}>
      <Image systemName="timer" font={15} foregroundStyle={C.oro} />
      <TimerIntervalLabel from={descanso.desde} to={descanso.hasta} font={17} fontWeight="semibold" monospacedDigit
        foregroundStyle={C.tinta} fixedSize />
      <Button buttonStyle="plain" action={cortarDescanso}>
        <Text font={13} foregroundStyle={C.oro} padding={8}>Saltar</Text>
      </Button>
    </HStack> : null}
    <Boton principal={hechas === total} texto="Terminar" icono="checkmark" accion={terminar} />
  </HStack>

  return <Pagina pie={pie}>
    <Encabezado etiqueta={`${hechas} de ${total} series`} titulo={s.nombre}
      texto="Calienta 5 minutos antes de la primera carga." icono="chevron.down" accion={volver} />
    <Avance valor={total ? hechas / total : 0} />

    {s.ejercicios.map((e, ie) => {
      const x = ejercicio(e.plan.ejercicioId)
      const previa = ultimasSeries(x.id, app.sesiones)?.filter((q) => q.hecha)
      const mejor = previa?.reduce((a, b) => (valorSerie(x.id, b) > valorSerie(x.id, a) ? b : a))
      return <Tarjeta key={x.id}>
        <HStack alignment="top">
          <VStack alignment="leading" spacing={4}>
            <Text font={17} fontWeight="semibold" foregroundStyle={C.tinta} multilineTextAlignment="leading">{x.nombre}</Text>
            <Text font={13} foregroundStyle={C.gris}>{[textoPlan(e.plan), lugar(x.id, app.perfil)].filter(Boolean).join(" · ")}</Text>
          </VStack>
          <Spacer />
          <Button buttonStyle="plain" action={() => abrir(e.plan)}>
            <Image systemName="info.circle" font={20} foregroundStyle={C.oro} frame={{ width: 36, height: 36 }} contentShape="rect" />
          </Button>
        </HStack>
        <Nota tam={13}>{mejor ? `Última vez: ${textoSerie(x.id, mejor)}. ${app.sugerencia(e.plan).motivo}.` : `${app.sugerencia(e.plan).motivo}.`}</Nota>
        {e.series.map((q, is) => <HStack key={`${x.id}-${is}`} spacing={10}>
          <Text font={13} fontDesign="monospaced" foregroundStyle={C.gris} frame={{ width: 18 }}>{String(is + 1)}</Text>
          {x.modo === "peso" ? <Campo decimal valor={q.kg} unidad="kg" cambiar={(v) => ajustar(ie, is, "kg", v)} /> : null}
          <Campo valor={q.reps} unidad={UNIDAD[x.modo]} cambiar={(v) => ajustar(ie, is, "reps", v)} />
          <Button buttonStyle="plain" action={() => marcar(ie, is)}>
            <Image systemName={q.hecha ? "checkmark.circle.fill" : "circle"} font={28}
              foregroundStyle={q.hecha ? C.verde : C.barra} frame={{ width: 44, height: 44 }} contentShape="rect" />
          </Button>
        </HStack>)}
        {x.modo !== "minutos" ? <HStack>
          <Button buttonStyle="plain" action={() => editar(ie, (v) => [...v, { ...v[v.length - 1], hecha: false }])}>
            <Text font={14} foregroundStyle={C.oro} padding={{ vertical: 6 }} contentShape="rect">+ Serie</Text>
          </Button>
          <Spacer />
          {e.series.length > 1 && !e.series[e.series.length - 1].hecha
            ? <Button buttonStyle="plain" action={() => editar(ie, (v) => v.slice(0, -1))}>
              <Text font={14} foregroundStyle={C.gris} padding={{ vertical: 6 }} contentShape="rect">Quitar</Text>
            </Button> : null}
        </HStack> : null}
      </Tarjeta>
    })}
    <Etiqueta tam={10}>Se guarda solo mientras entrenas</Etiqueta>
    <VStack frame={{ height: 0 }} sheet={{
      isPresented: abierto != null, onChanged: (v) => { if (!v) abrir(null) },
      content: <Hoja>{abierto ? <HojaEjercicio cerrar={() => abrir(null)} app={app} plan={abierto} programa={app.rutina!.programa} /> : null}</Hoja>,
    }} />
  </Pagina>
}
