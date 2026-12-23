#!/bin/bash

# 🔑 Android Signing Setup Script
# This script helps you generate and configure Android signing keys

echo "🔑 Setting up Android signing for production builds..."

# Create android directory if it doesn't exist
mkdir -p apps/mobile-customer/android/app

# Generate keystore (you'll be prompted for passwords)
echo "📝 Generating Android keystore..."
echo "⚠️  Store the passwords securely; do not commit them to Git."

keytool -genkeypair -v -storetype PKCS12 \
  -keystore apps/mobile-customer/android/app/calsiter-upload-key.keystore \
  -alias calsiter-upload \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -dname "CN=Calsiter, O=Calsiter"

echo ""
echo "✅ Keystore generated successfully!"
echo ""
echo "🔐 Next steps:"
echo "1. Add these secrets to your deployment secret store:"
echo "   - CALSITER_ANDROID_STORE_PASSWORD"
echo "   - CALSITER_ANDROID_KEY_PASSWORD"
echo "   - CALSITER_ANDROID_KEYSTORE_BASE64"
echo ""
echo "2. Never save the keystore or passwords in source control."
echo ""
echo "🚀 Your Android signing is now ready for production builds!"
