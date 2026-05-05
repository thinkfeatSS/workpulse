/**
 * react-native.config.js
 *
 * react-native-nitro-modules has an empty `android` field in its package.json,
 * so the RN autolinking system skips it. We declare it manually here so that:
 *   1. The CodeGen spec (NitroModulesSpec) is generated correctly
 *   2. The Gradle dependency is recognised by the CLI tooling
 *
 * The actual Gradle project inclusion is handled in android/settings.gradle.
 */
module.exports = {
  dependencies: {
    'react-native-nitro-modules': {
      platforms: {
        android: {
          sourceDir: './node_modules/react-native-nitro-modules/android',
          packageImportPath: 'import com.margelo.nitro.NitroModulesPackage;',
          packageInstance: 'new NitroModulesPackage()',
        },
      },
    },
  },
};
