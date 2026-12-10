// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'videos/*'],
  },
  {
    // The rating core must stay pure TypeScript so it can be unit tested and reused (web, backend, mini-program).
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'src/core must not import React.' },
            { group: ['react-native', 'react-native/*'], message: 'src/core must not import React Native.' },
            { group: ['expo', 'expo-*', '@expo/*'], message: 'src/core must not import Expo.' },
            { group: ['@/*', '!@/core/*'], message: 'src/core may only import from src/core.' },
          ],
        },
      ],
    },
  },
]);
