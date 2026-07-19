const ConfigPlugins = require("@expo/config-plugins");
const path = require("path");

const { withXcodeProject } = ConfigPlugins;

const TARGET_NAME = "ExpoWidgetsTarget";

/**
 * O plugin do expo-widgets registra os arquivos do target do widget
 * (index.swift, SosWidget.swift, Info.plist, .entitlements) usando o caminho
 * ABSOLUTO da maquina que rodou o `expo prebuild`. Como `ios/` e versionado,
 * o build no EAS quebra com:
 *   "Build input files cannot be found: '/Users/<voce>/.../ExpoWidgetsTarget/index.swift'"
 *
 * Este plugin reescreve essas referencias para caminhos relativos ao grupo.
 *
 * IMPORTANTE: mods do Expo rodam na ORDEM INVERSA de registro, entao este
 * plugin precisa vir ANTES de "expo-widgets" na lista de plugins do
 * app.config.js para ser executado DEPOIS dele.
 */
module.exports = function withWidgetTargetRelativePaths(config) {
  return withXcodeProject(config, (config) => {
    const targetDir = path.join(config.modRequest.platformProjectRoot, TARGET_NAME) + path.sep;
    const fileRefs = config.modResults.hash.project.objects.PBXFileReference || {};

    for (const key of Object.keys(fileRefs)) {
      const ref = fileRefs[key];
      if (!ref || typeof ref !== "object" || typeof ref.path !== "string") continue;

      const currentPath = ref.path.replace(/^"(.*)"$/, "$1");
      if (!currentPath.startsWith(targetDir)) continue;

      const relativePath = currentPath.slice(targetDir.length);
      ref.path = /[^A-Za-z0-9_.\-/]/.test(relativePath) ? `"${relativePath}"` : relativePath;
    }

    return config;
  });
};
