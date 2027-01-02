# AMS Commander for the owner

Private Android 14+ application. Build separately with JDK 17, Android SDK 35 and Gradle 8.11.1 using `gradle :app:assembleRelease` from this directory. Use an owner-controlled signing key for a durable distribution. The existing Play workflow builds a different application. Never upload this build to Play.

The native app uses the Android credential picker and Google ID library. The phone stores a P-256 key in Android Keystore. After unlocking, **Pair this phone** displays only the public key. Pairing requires administrator configuration and never happens automatically. Verify the public key directly with the owner. A reinstall, clearing app data or changing the signing identity may require pairing again.

## Activation is off by default

1. Get approval before registration or environment changes. Register the Android package com.aspectmarketingsolutions.commander and signing certificate SHA-1 in the existing Google project for GOOGLE_CLIENT_ID. Confirm the Google ID token presenter matches the Android OAuth client ID. Do not loosen the presenter check to troubleshoot sign-in.
2. Use an isolated preview with test data and a dedicated session store. Set AMS_MOBILE_ANDROID_CLIENT_ID, AMS_MOBILE_DEVICE_PUBLIC_KEY (base64 DER SPKI), AMS_MOBILE_OWNER_SUBJECT (the existing stable customer:google: subject from the verified AMS account), AMS_OWNER_EMAIL and GOOGLE_CLIENT_ID. Use the server environment for AMS_MOBILE_REDIS_REST_URL and AMS_MOBILE_REDIS_REST_TOKEN. Never put secrets in the APK, logs or chat. Set AMS_MOBILE_ENABLED=true only after configuration. Keep production off.
3. For an approved staging test, build a separate test APK with BASE in MainActivity set to the exact HTTPS preview origin. Confirm access controls permit a direct native request without a browser challenge. Do not embed bypass credentials. The personal build targets https://www.aspectmarketingsolutions.app and cannot log in until the owner approves a production release and activation.
4. Check disabled login, wrong device, canceled login, correct owner, lock on background, expiry, logout, catalog and history. Verify consent denial and idempotency with a stub provider and isolated credits before any real run. An owner must confirm each run. No purchases, email or publishing actions are included.
5. To revoke access, disable mobile sign-in and invalidate sessions in the dedicated store before re-enabling. The login proof binds the nonce and Google token. The resulting bearer session lasts 15 minutes in memory. No background refresh. Locking the app discards unsaved forms. An already submitted run can still finish.

The seven AMS workflows use the existing Content Agent draft service and its plan, credit and rate limits. Other catalog entries are informational. ChatGPT Dots and third-party services have no control adapter here.

Run backend tests with `node --import tsx --test tests/mobile-owner.test.ts`. The tests use synthetic identities and a memory store.

## Specialist activity (disabled until configured)

This separate owner view reads GET /api/mobile/activity while visible. It does not infer specialist tasks from the seven customer workflows. A missing report means unknown. The client polls 15 seconds after each response, backs off to 30 and 60 seconds on failure, and ignores late replies after leaving. Reports become stale after 90 seconds. The latest task summary expires from Redis after 24 hours.

No ChatGPT Dot events are available directly in this repo. Only enable AMS_ACTIVITY_ENABLED=true in an approved isolated environment after configuring mobile access and a trusted reporting integration. For each source, configure a different AMS_REPORT_<ID>_SHA256 on the server with the lowercase hex SHA-256 of its random 32-byte base64url bearer token (hash the encoded string). Uppercase IDs are ENGINEERING, COMPLIANCE, REVENUE, GROWTH, SUPPORT, FINANCE, CREATOR, MERCH. Keep every raw token solely in its corresponding reporting service, never in prompts or Android. Separate environments must have distinct keys.

From the trusted runner, PUT /api/mobile/activity with Authorization Bearer, application/json, Content-Length up to 2048 bytes and exactly these four fields:

    { "agent": "creator", "state": "working", "task": "Reviewing draft captions", "at": 1798761600000 }

Use the actual event time in Unix milliseconds. Send an update on state change and a fresh report every 30 seconds only while directly observing that state. States are working, blocked, approval, idle, completed and failed. Use non-sensitive task labels up to 140 characters. Never include credentials, customer data, prompt text or output. Reports older than 60 seconds or ahead by more than 5 seconds are rejected. Duplicate and older writes return 409. No event source or key is provisioned by this change.

Test with node --import tsx --test tests/commander-activity.test.ts. Before release check empty, active, stale, offline, locked and expired sessions on the paired preview device. Verify mismatched reporters cannot write other IDs and old events cannot overwrite newer ones. Confirm a matching task in each actual specialist before treating the display as operational.
