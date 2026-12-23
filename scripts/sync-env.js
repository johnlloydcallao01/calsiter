#!/usr/bin/env node

/**
 * Environment Variable Synchronization Script for Calsiter Monorepo
 * 
 * This script copies only Calsiter public Expo variables from the root
 * .env.local into the mobile app; server credentials are never copied.
 * 
 * Usage:
 *   node scripts/sync-env.js
 *   npm run sync-env
 */

const fs = require('fs');
const path = require('path');

class EnvSynchronizer {
  constructor() {
    this.rootDir = path.resolve(__dirname, '..');
    this.rootEnvFile = path.join(this.rootDir, '.env.local');
    this.apps = [
      {
        name: 'web',
        path: path.join(this.rootDir, 'apps/web'),
        needsSync: false, // Next.js automatically loads from root
      },
      {
        name: 'mobile-customer',
        path: path.join(this.rootDir, 'apps/mobile-customer'),
        needsSync: true, // React Native needs explicit sync
      }
    ];
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',    // Cyan
      success: '\x1b[32m', // Green
      warning: '\x1b[33m', // Yellow
      error: '\x1b[31m',   // Red
      reset: '\x1b[0m'     // Reset
    };
    
    const prefix = {
      info: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      error: '❌'
    };

    console.log(`${colors[type]}${prefix[type]} ${message}${colors.reset}`);
  }

  checkRootEnvFile() {
    // Check if we're in EAS Build environment
    if (process.env.EAS_BUILD || process.env.CI) {
      this.log('Running in EAS Build/CI environment - skipping .env.local check', 'info');
      return 'eas-build';
    }

    if (!fs.existsSync(this.rootEnvFile)) {
      this.log('Root .env.local file not found - skipping sync for monorepo setup', 'warning');
      this.log('Each app should manage its own environment variables', 'info');
      return false;
    }
    return true;
  }

  readRootEnvFile() {
    try {
      const content = fs.readFileSync(this.rootEnvFile, 'utf8');
      this.log(`Read ${content.split('\n').length} lines from root .env.local`, 'success');
      return content;
    } catch (error) {
      this.log(`Failed to read root .env.local: ${error.message}`, 'error');
      return null;
    }
  }

  syncAppEnvironment(app, envContent) {
    if (!app.needsSync) {
      this.log(`${app.name}: Uses root .env.local automatically`, 'info');
      return true;
    }

    const appEnvFile = path.join(app.path, '.env.local');
    
    try {
      // Create app directory if it doesn't exist
      if (!fs.existsSync(app.path)) {
        this.log(`Creating directory: ${app.path}`, 'warning');
        fs.mkdirSync(app.path, { recursive: true });
      }

      const mobileEnvContent = envContent
        .split(/\r?\n/)
        .filter((line) => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) return false;
          const separator = trimmed.indexOf('=');
          return separator > 0 &&
            trimmed.slice(0, separator).trim().startsWith('EXPO_PUBLIC_CALSITER_');
        })
        .join('\n');

      // Only public mobile settings may be copied into the client app.
      fs.writeFileSync(appEnvFile, `${mobileEnvContent}\n`, 'utf8');
      this.log(`${app.name}: Environment variables synchronized`, 'success');
      return true;
    } catch (error) {
      this.log(`${app.name}: Failed to sync - ${error.message}`, 'error');
      return false;
    }
  }

  validateEnvironment() {
    this.log('Validating environment variables...', 'info');
    
    const envContent = this.readRootEnvFile();
    if (!envContent) return false;

    const keys = new Set();
    for (const rawLine of envContent.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const separator = line.indexOf('=');
      if (separator <= 0) continue;

      const key = line.slice(0, separator).trim();
      const isCalsiterKey =
        key === 'NODE_ENV' ||
        key.startsWith('CALSITER_') ||
        key.startsWith('NEXT_PUBLIC_CALSITER_') ||
        key.startsWith('EXPO_PUBLIC_CALSITER_');

      if (!isCalsiterKey) {
        this.log(`Refusing to sync non-Calsiter environment key: ${key}`, 'error');
        return false;
      }
      if (/^(NEXT_PUBLIC|EXPO_PUBLIC)_CALSITER_.*(SECRET|TOKEN|PASSWORD|SERVICE_ROLE)/.test(key)) {
        this.log(`Refusing to expose a server secret to a client: ${key}`, 'error');
        return false;
      }
      keys.add(key);
    }

    const requiredVars = [
      'EXPO_PUBLIC_CALSITER_API_URL',
      'EXPO_PUBLIC_CALSITER_PAYLOAD_API_KEY',
    ];
    const missing = requiredVars.filter((varName) => !keys.has(varName));

    if (missing.length > 0) {
      this.log('Missing required environment variables:', 'error');
      missing.forEach(varName => this.log(`  - ${varName}`, 'error'));
      return false;
    }

    this.log('All required environment variables present', 'success');
    return true;
  }

  run() {
    this.log('🔄 Starting environment synchronization...', 'info');

    // Check if root .env.local exists or if we're in EAS Build
    const envCheck = this.checkRootEnvFile();
    if (envCheck === false) {
      this.log('✅ Monorepo setup - each app manages its own environment', 'success');
      return;
    }

    // If we're in EAS Build, skip the sync process
    if (envCheck === 'eas-build') {
      this.log('🚀 EAS Build detected - environment variables provided by EAS Dashboard', 'success');
      this.log('✅ Skipping local environment synchronization', 'info');
      this.log('🎉 Environment setup complete for EAS Build!', 'success');
      return;
    }

    // Validate environment variables (local development only)
    if (!this.validateEnvironment()) {
      this.log('Environment validation failed', 'error');
      process.exit(1);
    }

    // Read root environment file
    const envContent = this.readRootEnvFile();
    if (!envContent) {
      process.exit(1);
    }

    // Sync environment for each app
    let allSuccess = true;
    for (const app of this.apps) {
      const success = this.syncAppEnvironment(app, envContent);
      if (!success) allSuccess = false;
    }

    if (allSuccess) {
      this.log('🎉 Environment synchronization completed successfully!', 'success');
      this.log('All apps now have access to the same environment variables', 'info');
    } else {
      this.log('❌ Some apps failed to sync', 'error');
      process.exit(1);
    }
  }
}

// Run the synchronizer
if (require.main === module) {
  const synchronizer = new EnvSynchronizer();
  synchronizer.run();
}

module.exports = EnvSynchronizer;
