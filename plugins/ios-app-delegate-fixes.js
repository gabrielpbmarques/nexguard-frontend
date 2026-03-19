const ConfigPlugins = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

const { withDangerousMod } = ConfigPlugins;

function applyAppDelegateFixes(source) {
  let output = source;

  output = output.replace(/^import Expo$/m, "internal import Expo");
  output = output.replace(/^import React$/m, "internal import React");
  output = output.replace(
    /^import ReactAppDependencyProvider$/m,
    "internal import ReactAppDependencyProvider",
  );

  output = output.replace(/public class AppDelegate/g, "class AppDelegate");
  output = output.replace(/public override func application\(/g, "override func application(");

  output = output.replace(/\n\s*bindReactNativeFactory\(factory\)\n/g, "\n");

  return output;
}

module.exports = function withIosAppDelegateFixes(config) {
  return withDangerousMod(config, [
    "ios",
    async (config) => {
      const appDelegatePath = path.join(
        config.modRequest.platformProjectRoot,
        config.modRequest.projectName,
        "AppDelegate.swift",
      );

      if (!fs.existsSync(appDelegatePath)) {
        return config;
      }

      const original = fs.readFileSync(appDelegatePath, "utf8");
      const updated = applyAppDelegateFixes(original);

      if (updated !== original) {
        fs.writeFileSync(appDelegatePath, updated, "utf8");
      }

      return config;
    },
  ]);
};
