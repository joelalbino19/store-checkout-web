export default {
  testEnvironment: 'jsdom',
  testTimeout: 30_000,
  testEnvironmentOptions: { customExportConditions: [''] },
  roots: ['<rootDir>/test'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    '^three$': '<rootDir>/node_modules/three/build/three.module.js',
    '^three/addons/(.*)$': '<rootDir>/node_modules/three/examples/jsm/$1',
  },
  transformIgnorePatterns: ['/node_modules/(?!three/)'],
  transform: {
    'node_modules.three.+\\.js$': [
      'ts-jest',
      {
        diagnostics: false,
        tsconfig: { module: 'commonjs', allowJs: true, isolatedModules: true },
      },
    ],
    '^.+\\.tsx?$': [
      'ts-jest',
      { tsconfig: { module: 'commonjs', moduleResolution: 'node10', jsx: 'react-jsx' } },
    ],
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/main.tsx'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { statements: 80, branches: 80, functions: 80, lines: 80 },
  },
};
