export default ({ config }) => ({
  ...config,
  name: "Nexguard",
  slug: "nexguard",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/main_icon.png",
  scheme: "nexguardfrontend",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  runtimeVersion: {
    policy: "appVersion"
  },
  updates: {
    url: "https://u.expo.dev/79bf0ff8-821f-49b6-be1b-e5507ff6537f",
    enabled: true,
    checkOnLaunch: "ALWAYS",
    fallbackToCacheTimeout: 0
  },
  plugins: [
    "expo-notifications",
    "expo-font",
    "expo-router",
    "expo-secure-store",
    "expo-asset",
    "expo-web-browser",
    ["./plugins/add-syntax-desugar.ts"],
    ["./plugins/add-maven-proxy.ts"],
    ["./plugins/add-bridgefy-api-key.ts"],
    ["./plugins/ios-app-delegate-fixes.ts"],
    [
      "react-native-ble-plx",
      {
        isBackgroundEnabled: true,
        modes: ["central", "peripheral"],
        bluetoothAlwaysUsagePermission: "We need Bluetooth access to connect to your devices.",
        bluetoothPeripheralUsageDescription: "We need Bluetooth access to connect to your devices."
      }
    ],
    "@rnmapbox/maps",
    [
      "expo-audio",
      {
        microphonePermission: "Allow $(PRODUCT_NAME) to access your microphone.",
        enableBackgroundPlayback: true,
        enableBackgroundRecording: false
      }
    ],
    [
      "expo-location",
      {
        locationAlwaysAndWhenInUsePermission: "Allow $(PRODUCT_NAME) to use your location.",
        locationWhenInUsePermission: "Allow $(PRODUCT_NAME) to access your location while using the app.",
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true
      }
    ]
  ],
  extra: {
    eas: {
      projectId: "79bf0ff8-821f-49b6-be1b-e5507ff6537f"
    }
  },
  ios: {
    ...config.ios,
    supportsTablet: false,
    bundleIdentifier: "com.gabriel.butkus.nexguard-ios",
    googleServicesFile: "./GoogleService-Info.plist",
    entitlements: {
      "aps-environment": "production"
    },
    infoPlist: {
      ...config.ios?.infoPlist,
      LSApplicationQueriesSchemes: Array.from(
        new Set([
          ...(config.ios?.infoPlist?.LSApplicationQueriesSchemes || []),
          "whatsapp"
        ])
      ),
      NSCameraUsageDescription: "Este app precisa acessar a câmera para utilizar a lanterna e o modo SOS.",
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoads: true,
        NSExceptionDomains: {
          localhost: {
            NSExceptionAllowsInsecureHTTPLoads: true
          }
        }
      },
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ["remote-notification", "bluetooth-central", "bluetooth-peripheral"]
    }
  },
  android: {
    ...config.android,
    package: "com.gabriel.butkus.nexguard",
    permissions: [
      "android.permission.CAMERA",
      "android.permission.WAKE_LOCK",
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.BLUETOOTH",
      "android.permission.BLUETOOTH_ADMIN",
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.BLUETOOTH_SCAN",
      "android.permission.BLUETOOTH_CONNECT",
      "android.permission.BLUETOOTH_ADVERTISE",
    ],
    adaptiveIcon: {
      foregroundImage: "./assets/images/logo_no_background.png",
      backgroundColor: "#1A2332"
    },
    googleServicesFile: "./google-services.json"
  }
});
