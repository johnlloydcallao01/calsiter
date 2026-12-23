# Calsiter Android release setup

Before creating a production release, provision Calsiter's own Play Console app
and confirm its application ID and next version code there. Do not reuse another
product's application ID, release history, signing key, or certificate.

Generate a new upload key specifically for Calsiter with
`scripts\setup-android-signing.bat`. Store the keystore and its passwords in
approved private storage or deployment secrets; never commit them or copy keys
from another project. Confirm the upload certificate fingerprint in Calsiter's
Play Console before the first upload.
