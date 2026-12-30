// Botón de la tarjeta en la pantalla bloqueada: marca la serie sin abrir la app
import { AppIntentManager, AppIntentProtocol } from "scripting"
import { marcarDesdeTarjeta } from "./entreno"
import { conectarBoton } from "./live_activity"
import type { SerieId } from "./live_activity"

export const SerieListaIntent = AppIntentManager.register({
  name: "SerieListaIntent",
  protocol: AppIntentProtocol.LiveActivityIntent,
  perform: async (serie: SerieId) => {
    await marcarDesdeTarjeta(serie)
  },
})

conectarBoton(SerieListaIntent)
