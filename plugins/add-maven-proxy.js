const ConfigPlugins = require("@expo/config-plugins");

const { withProjectBuildGradle } = ConfigPlugins;

/**
 * Adds a local maven proxy after the jitpack repository in project build.gradle.
 */
module.exports = function withCustomAppBuildGradle(config) {
  return withProjectBuildGradle(config, async (config) => {
    const jitpackPattern =
      /maven\s*\{\s*url\s*['"]https:\/\/www\.jitpack\.io['"]\s*\}/;
    const bridgefyUrl = "https://maven.bridgefy.me/";
    const hasBridgefyRepo = config.modResults.contents.includes(bridgefyUrl);

    const mavenProxyBlock = `
    maven {
      url '${bridgefyUrl}'
    }`;

    if (config.modResults.contents.match(jitpackPattern) && !hasBridgefyRepo) {
      config.modResults.contents = config.modResults.contents.replace(
        jitpackPattern,
        (match) => `${match}${mavenProxyBlock}`,
      );
    }

    return config;
  });
};
