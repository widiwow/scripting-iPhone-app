import { Button, HStack, Image, Spacer, Text, useState, VStack } from "scripting"
import { App, lugar } from "./app"
import { avances, clave, corta, DIAS, diaDe, diaSemana, MESES, num, proximo, racha, semanas, textoSerie } from "./datos"
import { OBJETIVOS, ejercicio } from "./ejercicios"
import { HojaEjercicio } from "./hoja_ejercicio"
import { duracionDia, textoPlan } from "./motor"
import type { Dia, Prescripcion } from "./tipos"
import { Avance, Boton, C, Dato, Encabezado, Etiqueta, Hoja, Linea, Nota, Pagina, Pildora, serif, Tarjeta } from "./ui"

export function Hoy({ app, entrenar, salir }: { app: App; entrenar: (d: Dia) => void; salir: () => void }) {
  const rutina = app.rutina!, perfil = app.perfil!
  const ahora = new Date()
  const deHoy = diaDe(ahora, rutina, perfil)
  const sigue = proximo(ahora, rutina, perfil)
  const [elegido, elegir] = useState<string | null>(null)
  const [abierto, abrir] = useState<Prescripcion | null>(null)
  const dia = rutina.dias.find((d) => d.id === elegido) ?? deHoy ?? sigue!.dia
  const descanso = !deHoy && !elegido
  const listo = app.sesiones.some((s) => s.fecha === clave(ahora))
  const semana = semanas(app.sesiones, 1)[0]
  const ultimo = avances(app.sesiones)[0]

  return <Pagina>
    <Encabezado etiqueta={`${DIAS[ahora.getDay()]} ${ahora.getDate()} ${MESES[ahora.getMonth()]}`}
      titulo={listo ? "Entrenamiento hecho" : descanso ? "Hoy descansas" : "Tu rutina de hoy"}
      texto={listo ? "Buen trabajo. Ahora toca recuperar."
        : descanso ? `Vuelves ${sigue!.cuando} con ${dia.nombre[0].toLowerCase() + dia.nombre.slice(1)}.` : `${rutina.nombre} · ${OBJETIVOS[rutina.objetivo].frase}`}
      icono="xmark" accion={salir} />

    {app.actual ? <Tarjeta>
      <Etiqueta>Entrenamiento en curso</Etiqueta>
      <Text font={serif(20)} foregroundStyle={C.tinta}>{app.actual.nombre}</Text>
      <Boton principal texto="Continuar" icono="play.fill" accion={() => entrenar(dia)} />
    </Tarjeta> : null}

    <HStack spacing={8}>
      {rutina.dias.map((d, i) => <Pildora key={d.id} texto={diaSemana(i, perfil).slice(0, 3)}
        activa={d.id === dia.id} accion={() => elegir(d.id)} />)}
    </HStack>

    <Tarjeta espacio={14}>
      <Etiqueta>{descanso ? "Próxima sesión" : diaSemana(rutina.dias.indexOf(dia), perfil)}</Etiqueta>
      <Text font={serif(26)} foregroundStyle={C.tinta}>{dia.nombre}</Text>
      <Nota>{`${dia.ejercicios.length} ejercicios · unos ${duracionDia(dia)} min`}</Nota>
      {dia.ejercicios.map((p) => {
        const x = ejercicio(p.ejercicioId)
        const s = app.sugerencia(p)
        return <VStack key={x.id} spacing={14}>
          <Linea />
          <Button buttonStyle="plain" action={() => abrir(p)}>
            <HStack spacing={10} contentShape="rect">
              <VStack alignment="leading" spacing={3}>
                <Text font={15} fontWeight="medium" foregroundStyle={C.tinta} multilineTextAlignment="leading">{x.nombre}</Text>
                <Text font={13} foregroundStyle={C.gris} lineLimit={1}>
                  {[textoPlan(p), lugar(x.id, perfil)].filter(Boolean).join(" · ")}
                </Text>
              </VStack>
              <Spacer />
              {x.modo === "peso" ? <Text font={serif(17)} foregroundStyle={C.oro} lineLimit={1} fixedSize>{`${num(s.kg)} kg`}</Text> : null}
              <Image systemName="chevron.right" font={12} foregroundStyle={C.gris} />
            </HStack>
          </Button>
        </VStack>
      })}
    </Tarjeta>
    {app.actual ? null : <Boton principal texto={listo ? "Entrenar otra vez" : "Empezar entrenamiento"} icono="play.fill" accion={() => entrenar(dia)} />}

    <Tarjeta>
      <Etiqueta>Esta semana</Etiqueta>
      <Text font={serif(26)} foregroundStyle={C.tinta}>{`${semana.sesiones} de ${perfil.dias.length}`}</Text>
      <Avance valor={semana.sesiones / perfil.dias.length} />
      <Nota>{`${semana.series} series completadas`}</Nota>
    </Tarjeta>
    <HStack spacing={12}>
      <Dato etiqueta="Racha" valor={String(racha(app.sesiones))} detalle="semanas seguidas" />
      <Dato etiqueta="Peso" valor={`${num(app.kg)} kg`} detalle={`el ${corta(app.pesos[app.pesos.length - 1]?.fecha ?? clave(ahora))}`} color={C.oro} />
    </HStack>
    {ultimo ? <Tarjeta>
      <Etiqueta>{ultimo.record ? "Nuevo récord" : "Última marca"}</Etiqueta>
      <Text font={serif(20)} foregroundStyle={C.verde}>{textoSerie(ultimo.id, ultimo.actual.serie)}</Text>
      <Nota>{ejercicio(ultimo.id).nombre}</Nota>
    </Tarjeta> : null}
    <VStack frame={{ height: 0 }} sheet={{
      isPresented: abierto != null, onChanged: (v) => { if (!v) abrir(null) },
      content: <Hoja>{abierto ? <HojaEjercicio cerrar={() => abrir(null)} app={app} plan={abierto} diaId={dia.id} programa={rutina.programa} /> : null}</Hoja>,
    }} />
  </Pagina>
}
