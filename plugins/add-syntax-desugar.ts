import type { ExpoConfig } from "expo/config";
import ConfigPlugins from "@expo/config-plugins";

const { withAppBuildGradle } = ConfigPlugins;

export default function withCustomAppBuildGradle(config: ExpoConfig) {
  return withAppBuildGradle(config, async (config) => {
    const desugarDependency =
      'coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")';

    if (!config.modResults.contents.includes("coreLibraryDesugaringEnabled true")) {
      config.modResults.contents = config.modResults.contents.replace(
        /android\s*\{\n/,
        (match) =>
          `${match}    compileOptions {\n        coreLibraryDesugaringEnabled true\n    }\n\n`,
      );
    }

    if (!config.modResults.contents.includes(desugarDependency)) {
      config.modResults.contents = config.modResults.contents.replace(
        /dependencies\s*\{\n/,
        (match) => `${match}    ${desugarDependency}\n\n`,
      );
    }

    return config;
  });
}