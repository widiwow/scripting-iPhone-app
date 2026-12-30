import { Button, HStack, Image, Spacer, Text, useState, VStack } from "scripting"
import { App, lugar } from "./app"
import { diaSemana } from "./datos"
import { OBJETIVOS, ejercicio } from "./ejercicios"
import { HojaEjercicio } from "./hoja_ejercicio"
import { duracionDia, generarRutina, Programa, programas, textoPlan } from "./motor"
import type { Prescripcion } from "./tipos"
import { Boton, C, Encabezado, Etiqueta, Hoja, Linea, Nota, Pagina, Segmentos, serif, Tarjeta } from "./ui"

const TIPOS = { mio: "Mi equipo", maquina: "Multifuncional", ninguno: "Sin equipo" }

export function Rutinas({ app }: { app: App }) {
  const perfil = app.perfil!
  const lista = programas(perfil)
  const tipos = [...new Set(lista.map((p) => p.equipo))]
  const [tipo, elegir] = useState<Programa["equipo"]>((app.rutina!.programa.split(":")[1] as Programa["equipo"]))
  const visible = tipos.includes(tipo) ? tipo : tipos[0]
  const [abierto, abrir] = useState<Programa | null>(null)

  return <Pagina>
    <Encabezado etiqueta="Rutinas" titulo="Rutinas guardadas" texto="Una para cada objetivo, adaptada a ti." />
    {tipos.length > 1 ? <Segmentos valor={visible} cambiar={elegir} opciones={tipos.map((id) => ({ id, texto: TIPOS[id] }))} /> : null}
    {visible === "maquina" && perfil.maquina?.modelo ? <Nota>{`Solo con tu ${perfil.maquina.modelo}.`}</Nota> : null}
    {lista.filter((p) => p.equipo === visible).map((p) => {
      const activa = p.id === app.rutina!.programa
      return <Button key={p.id} buttonStyle="plain" action={() => abrir(p)}>
        <Tarjeta>
          <HStack alignment="top" spacing={14}>
            <Image systemName={OBJETIVOS[p.objetivo].icono} font={20} foregroundStyle={C.oro} frame={{ width: 30 }} />
            <VStack alignment="leading" spacing={6}>
              {activa || p.objetivo === perfil.objetivo ? <Etiqueta tam={10}>{activa ? "En uso" : "Para tu objetivo"}</Etiqueta> : null}
              <Text font={serif(20)} foregroundStyle={C.tinta}>{p.nombre}</Text>
              <Nota>{OBJETIVOS[p.objetivo].frase}</Nota>
            </VStack>
            <Spacer />
            <Image systemName={activa ? "checkmark.circle.fill" : "chevron.right"} font={activa ? 20 : 13} foregroundStyle={activa ? C.verde : C.gris} />
          </HStack>
        </Tarjeta>
      </Button>
    })}
    <VStack frame={{ height: 0 }} sheet={{
      isPresented: abierto != null, onChanged: (v) => { if (!v) abrir(null) },
      content: <Hoja>{abierto ? <Detalle app={app} programa={abierto} cerrar={() => abrir(null)} /> : null}</Hoja>,
    }} />
  </Pagina>
}

function Detalle({ app, programa, cerrar }: { app: App; programa: Programa; cerrar: () => void }) {
  const [abierto, abrir] = useState<{ plan: Prescripcion; dia: string } | null>(null)
  const activa = programa.id === app.rutina!.programa
  // La que está en uso conserva los ejercicios que hayas cambiado
  const r = activa ? app.rutina! : generarRutina(programa.id, app.perfil!, app.kg)

  if (abierto) return <HojaEjercicio cerrar={() => abrir(null)} app={app} plan={abierto.plan} programa={r.programa}
    diaId={activa ? abierto.dia : undefined} />

  return <Pagina>
    <Encabezado etiqueta={TIPOS[programa.equipo]} titulo={r.nombre} texto={OBJETIVOS[r.objetivo].frase} icono="xmark" accion={cerrar} />
    {r.dias.map((d, i) => <Tarjeta key={d.id}>
      <Etiqueta>{diaSemana(i, app.perfil!)}</Etiqueta>
      <Text font={serif(20)} foregroundStyle={C.tinta}>{d.nombre}</Text>
      <Nota tam={13}>{`Unos ${duracionDia(d)} min`}</Nota>
      {d.ejercicios.map((p) => <VStack key={p.ejercicioId} spacing={10}>
        <Linea />
        <Button buttonStyle="plain" action={() => abrir({ plan: p, dia: d.id })}>
          <HStack contentShape="rect">
            <VStack alignment="leading" spacing={2}>
              <Text font={15} foregroundStyle={C.tinta} multilineTextAlignment="leading">{ejercicio(p.ejercicioId).nombre}</Text>
              <Text font={13} foregroundStyle={C.gris}>{[textoPlan(p), lugar(p.ejercicioId, app.perfil)].filter(Boolean).join(" · ")}</Text>
            </VStack>
            <Spacer />
            <Image systemName="chevron.right" font={11} foregroundStyle={C.gris} />
          </HStack>
        </Button>
      </VStack>)}
    </Tarjeta>)}
    {activa
      ? <Boton texto="Volver a los ejercicios originales" icono="arrow.counterclockwise" accion={() => app.usarPrograma(programa.id)} />
      : <Boton principal texto="Usar esta rutina" icono="checkmark" accion={() => { app.usarPrograma(programa.id); cerrar() }} />}
  </Pagina>
}
