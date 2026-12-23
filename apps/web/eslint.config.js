const nextConfig = require("@calsiter/eslint-config/nextjs");

module.exports = [
  ...nextConfig,
  {
    ignores: [".next/**", "dist/**", "node_modules/**"]
  }
];
