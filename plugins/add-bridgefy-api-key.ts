import ConfigPlugins from "@expo/config-plugins";
import type { ConfigPlugin } from "@expo/config-plugins";

const { AndroidConfig, withAndroidManifest } = ConfigPlugins;

const withAndroidPlugin: ConfigPlugin = (config) => {
  return withAndroidManifest(config, (config) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults,
    );

    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      mainApplication,
      "com.bridgefy.sdk.API_KEY",
      process.env.EXPO_PUBLIC_BRIDGEFY_API_KEY!,
    );

    return config;
  });
};

export default withAndroidPlugin;