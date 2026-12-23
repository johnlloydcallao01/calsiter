# Calsiter mobile release

This app is an independent Calsiter listing. Create and configure its own
Google Play entry before production releases; use the application ID from
`app.json` and confirm version codes in Calsiter's Play Console.

Generate a new Calsiter upload key with `scripts\setup-android-signing.bat`.
Keep the keystore and passwords in private storage or deployment secrets, never
in Git. Configure Android App Links only after the Calsiter signing certificate
and production domain are provisioned.
