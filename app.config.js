const widgetConfig = {
  widgets: [
    {
      name: 'Test',
      label: 'Test Widget',
      minWidth: '320dp',
      minHeight: '120dp',
      targetCellWidth: 5,
      targetCellHeight: 2,
      description: 'This is my first widget',
      updatePeriodMillis: 1800000,
    },
  ],
};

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
    [
      "expo-notifications",
      {
        "sounds": ["./assets/sounds/siren.wav"]
      }
    ],
    "expo-font",
    "expo-router",
    "expo-secure-store",
    "expo-asset",
    "expo-web-browser",
    "expo-build-properties",
    ["./plugins/add-maven-proxy.js"],
    ["./plugins/add-syntax-desugar.js"],
    ["./plugins/force-okhttp4.js"],
    ["./plugins/ios-app-delegate-fixes.js"],
    [
      "react-native-ble-plx",
      {
        isBackgroundEnabled: true,
        modes: ["central", "peripheral"],
        bluetoothAlwaysUsagePermission: "Nexguard usa Bluetooth para manter a comunicacao de emergencia via rede mesh.",
        bluetoothPeripheralUsageDescription: "Nexguard usa Bluetooth para enviar e receber alertas de emergencia entre dispositivos proximos."
      }
    ],
    "@rnmapbox/maps",
    [
      "expo-audio",
      {
        microphonePermission: "Nexguard usa o microfone para gravar 10 segundos de audio em alertas SOS.",
        enableBackgroundPlayback: true,
        enableBackgroundRecording: true
      }
    ],
    [
      "expo-location",
      {
        locationAlwaysAndWhenInUsePermission: "Nexguard precisa da sua localizacao em segundo plano para monitoramento continuo de seguranca.",
        locationWhenInUsePermission: "Nexguard precisa da sua localizacao precisa para alertas georreferenciados e monitoramento dos guardioes.",
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true
      }
    ],
    [
        "expo-widgets",
        {
          bundleIdentifier: "com.gabriel.butkus.nexguard-ios",
          groupIdentifier: "com.gabriel.butkus.nexguard-ios",
          enablePushNotifications: true,
          widgets: [
            {
              name: "StatusWidget",
              displayName: "Status",
              description: "Shows your current status at a glance",
              contentMarginsDisabled: true,
              supportedFamilies: ["systemSmall", "systemMedium"]
            },
            {
              name: "DetailWidget",
              displayName: "Details",
              description: "Shows detailed information",
              supportedFamilies: ["systemMedium", "systemLarge"]
            },
            {
              name: "LockScreenWidget",
              displayName: "Quick View",
              description: "View info on your Lock Screen",
              supportedFamilies: ["accessoryCircular", "accessoryRectangular", "accessoryInline"]
            }
          ]
        }
      ],
      ["react-native-android-widget", widgetConfig],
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
      NSLocationWhenInUseUsageDescription: "Nexguard precisa da sua localizacao precisa para monitoramento e criacao de alertas georreferenciados.",
      NSLocationAlwaysAndWhenInUseUsageDescription: "Nexguard usa localizacao em segundo plano para manter o monitoramento ativo mesmo com o app fechado.",
      NSBluetoothAlwaysUsageDescription: "Nexguard usa Bluetooth para manter a comunicacao de emergencia em rede mesh.",
      NSBluetoothPeripheralUsageDescription: "Nexguard usa Bluetooth para enviar e receber alertas de emergencia entre dispositivos proximos.",
      NSMicrophoneUsageDescription: "Nexguard usa o microfone para gravar audio curto em alertas SOS.",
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
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.BLUETOOTH_SCAN",
      "android.permission.BLUETOOTH_CONNECT",
      "android.permission.BLUETOOTH_ADVERTISE",
      "android.permission.RECORD_AUDIO",
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.ACCESS_WIFI_STATE",
      "android.permission.CHANGE_WIFI_STATE",
      "android.permission.NEARBY_WIFI_DEVICES",
    ],
    adaptiveIcon: {
      foregroundImage: "./assets/images/logo_no_background.png",
      backgroundColor: "#1A2332"
    },
    googleServicesFile: "./google-services.json"
  }
});
