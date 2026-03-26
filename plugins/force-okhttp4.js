const ConfigPlugins = require("@expo/config-plugins");

const { withAppBuildGradle } = ConfigPlugins;

/**
 * Forces all OkHttp dependencies to use 4.12.0, preventing the
 * NoClassDefFoundError caused by OkHttp 5.x removing okhttp3.internal.Util
 * which React Native still depends on.
 */
module.exports = function withForceOkHttp4(config) {
  return withAppBuildGradle(config, async (config) => {
    const forceBlock = `
    configurations.all {
        resolutionStrategy {
            force 'com.squareup.okhttp3:okhttp:4.12.0'
            force 'com.squareup.okhttp3:okhttp-urlconnection:4.12.0'
            force 'com.squareup.okhttp3:logging-interceptor:4.12.0'
        }
    }`;

    if (!config.modResults.contents.includes("force 'com.squareup.okhttp3:okhttp:4.12.0'")) {
      config.modResults.contents = config.modResults.contents.replace(
        /android\s*\{/,
        (match) => `${match}\n${forceBlock}\n`,
      );
    }

    return config;
  });
};
