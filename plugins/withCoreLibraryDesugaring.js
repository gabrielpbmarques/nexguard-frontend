const { withAppBuildGradle } = require("@expo/config-plugins");

/**
 * Expo config plugin that enables core library desugaring for Android.
 * Required by dependencies like bridgefy-react-native and libsignal-android.
 */
function withCoreLibraryDesugaring(config) {
  return withAppBuildGradle(config, (config) => {
    let buildGradle = config.modResults.contents;

    // 1. Add coreLibraryDesugaringEnabled + Java 8 compileOptions
    if (!buildGradle.includes("coreLibraryDesugaringEnabled")) {
      // Insert compileOptions block before buildTypes
      buildGradle = buildGradle.replace(
        /(\s+buildTypes\s*\{)/,
        `\n    compileOptions {\n        coreLibraryDesugaringEnabled true\n        sourceCompatibility JavaVersion.VERSION_1_8\n        targetCompatibility JavaVersion.VERSION_1_8\n    }\n$1`
      );
    }

    // 2. Add multiDexEnabled true in defaultConfig
    if (!buildGradle.includes("multiDexEnabled")) {
      buildGradle = buildGradle.replace(
        /(defaultConfig\s*\{[^}]*)(versionName\s[^\n]+)/,
        `$1$2\n        multiDexEnabled true`
      );
    }

    // 3. Add desugar_jdk_libs dependency
    if (!buildGradle.includes("desugar_jdk_libs")) {
      buildGradle = buildGradle.replace(
        /(dependencies\s*\{)/,
        `$1\n    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs:2.1.5'`
      );
    }

    // 4. Exclude duplicate META-INF files that conflict between dependencies
    if (!buildGradle.includes("META-INF/versions/9/OSGI-INF/MANIFEST.MF")) {
      buildGradle = buildGradle.replace(
        /(packagingOptions\s*\{)/,
        `$1\n        resources {\n            excludes += ['META-INF/versions/9/OSGI-INF/MANIFEST.MF']\n        }`
      );
    }

    config.modResults.contents = buildGradle;
    return config;
  });
}

module.exports = withCoreLibraryDesugaring;
