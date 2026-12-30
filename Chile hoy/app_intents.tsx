import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

// Al recargar, widget.tsx se ejecuta de nuevo y vuelve a consultar las APIs
export const ActualizarIntent = AppIntentManager.register({
  name: "ActualizarIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async () => {
    Widget.reloadAll()
  }
})
