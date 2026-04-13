import WidgetKit
import SwiftUI
internal import ExpoWidgets

struct SosWidget: Widget {
  let name: String = "SosWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: name, provider: WidgetsTimelineProvider(name: name)) { entry in
      WidgetsEntryView(entry: entry)
    }
    .configurationDisplayName("SOS")
    .description("Permite enviar um alerta de emergência rapidamente, mesmo com o telefone bloqueado.")
    .supportedFamilies([.systemSmall])
    .contentMarginsDisabled()
  }
}