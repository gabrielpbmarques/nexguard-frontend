import type { ExpoConfig } from "expo/config";
import ConfigPlugins from "@expo/config-plugins";

const { withProjectBuildGradle } = ConfigPlugins;

/**
 * Adds a local maven proxy after the jitpack repository in project build.gradle.
 */
export default function withCustomAppBuildGradle(config: ExpoConfig) {
  return withProjectBuildGradle(config, async (config) => {
    const jitpackPattern =
      /maven\s*\{\s*url\s*['"]https:\/\/www\.jitpack\.io['"]\s*\}/;
    const bridgefyUrl = "https://34.82.5.94:8081/artifactory/libs-release-local";
    const hasBridgefyRepo = config.modResults.contents.includes(bridgefyUrl);

    const mavenProxyBlock = `
    maven {
      url "${bridgefyUrl}"
      content {
        includeGroup "me.bridgefy"
      }
    }
      `;

    if (config.modResults.contents.match(jitpackPattern) && !hasBridgefyRepo) {
      config.modResults.contents = config.modResults.contents.replace(
        jitpackPattern,
        (match) => `${match}${mavenProxyBlock}`,
      );
    }

    return config;
  });
}