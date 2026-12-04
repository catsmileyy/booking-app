const unitConfig = require('./jest.config.cjs');

module.exports = {
  ...unitConfig,
  testMatch: ['<rootDir>/test/**/*.e2e-spec.ts'],
  setupFiles: ['<rootDir>/test/e2e-setup.cjs'],
};
