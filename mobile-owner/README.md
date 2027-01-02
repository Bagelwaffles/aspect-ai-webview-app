# AMS Commander for the owner

Private Android 14+ application. Build separately with JDK 17, Android SDK 35 and Gradle 8.11.1 using `gradle :app:assembleRelease` from this directory. Use an owner-controlled signing key for a durable distribution. Release HOLD applies. Do not package until all eight connections are verified. The existing Play workflow builds a different application. Never upload this build to Play.

The native app uses the Android credential picker and Google ID library. The phone stores a P-256 key in Android Keystore. After unlocking, **Pair this phone** displays only the public key. Pairing requires administrator configuration and never happens automatically. Verify the public key directly with the owner. A reinstall, clearing app data or changing the signing identity may require pairing again.

## Activation is off by default

1. Get approval before registration or environment changes. Register the Android package com.aspectmarketingsolutions.commander and signing certificate SHA-1 in the existing Google project for GOOGLE_CLIENT_ID. Confirm the Google ID token presenter matches the Android OAuth client ID. Do not loosen the presenter check to troubleshoot sign-in.
2. Use an isolated preview with test data and a dedicated session store. Set AMS_MOBILE_ANDROID_CLIENT_ID, AMS_MOBILE_DEVICE_PUBLIC_KEY (base64 DER SPKI), AMS_MOBILE_OWNER_SUBJECT (the existing stable customer:google: subject from the verified AMS account), AMS_OWNER_EMAIL and GOOGLE_CLIENT_ID. Use the server environment for AMS_MOBILE_REDIS_REST_URL and AMS_MOBILE_REDIS_REST_TOKEN. Never put secrets in the APK, logs or chat. Set AMS_MOBILE_ENABLED=true only after configuration. Keep production off.
3. This private client targets the #340 preview alias only. Verify the alias still points to the reviewed branch. A native challenge must return AMS JSON without a Vercel sign-in redirect, protected deployment response, browser cookies or embedded bypass credentials. The challenge supplies a nonce-bound SHA-256 fingerprint of the enrolled public key. A mismatch stops before Google credential selection. Keep the existing signed proof and Google checks mandatory.
4. Check disabled login, wrong device, canceled login, correct owner, lock on background, expiry, logout, catalog and history. Verify consent denial and idempotency with a stub provider and isolated credits before any real run. An owner must confirm each run. No purchases, email or publishing actions are included.
5. To revoke access, disable mobile sign-in and invalidate sessions in the dedicated store before re-enabling. The login proof binds the nonce and Google token. The resulting bearer session lasts 15 minutes in memory. No background refresh. Locking the app discards unsaved forms. An already submitted run can still finish.

The seven AMS workflows use the existing Content Agent draft service and its plan, credit and rate limits. Other catalog entries are informational. ChatGPT Dots and third-party services have no control adapter here.

Run backend tests with `node --import tsx --test tests/mobile-owner.test.ts`. The tests use synthetic identities and a memory store.

## Specialist activity (disabled until configured)

This separate owner view reads GET /api/mobile/activity while visible. It does not infer specialist tasks from the seven customer workflows. A missing report means unknown. The client polls 15 seconds after each response, backs off to 30 and 60 seconds on failure, and ignores late replies after leaving. Active and legacy reports expire after 90 seconds. Scheduled reports use the specialist cadence plus its grace period. The latest task summary expires from Redis after 24 hours.

No ChatGPT Dot events are available directly in this repo. Only enable AMS_ACTIVITY_ENABLED=true in an approved isolated environment after configuring mobile access and a trusted reporting integration. For each source, configure a different AMS_REPORT_<ID>_SHA256 on the server with the lowercase hex SHA-256 of its random 32-byte base64url bearer token (hash the encoded string). Uppercase IDs are ENGINEERING, COMPLIANCE, REVENUE, GROWTH, SUPPORT, FINANCE, CREATOR, MERCH. Keep every raw token solely in its corresponding reporting service, never in prompts or Android. Separate environments must have distinct keys.

From the trusted runner, PUT /api/mobile/activity with Authorization Bearer, application/json, Content-Length up to 2048 bytes and exactly these four fields:

    { "agent": "creator", "state": "working", "task": "Reviewing draft captions", "at": 1798761600000 }

Use the actual event time in Unix milliseconds. Send an update on state change and a fresh report every 30 seconds only while directly observing that state. States are working, blocked, approval, idle, completed and failed. Use non-sensitive task labels up to 140 characters. Never include credentials, customer data, prompt text or output. Reports older than 60 seconds or ahead by more than 5 seconds are rejected. Duplicate and older writes return 409. No event source or key is provisioned by this change.

Test with node --import tsx --test tests/mobile-report.test.ts tests/mobile-activity.test.ts. Before release check empty, active, stale, offline, locked and expired sessions on the paired preview device. Verify mismatched reporters cannot write other IDs and old events cannot overwrite newer ones. Confirm a matching task in each actual specialist before treating the display as operational.

## #341 preview integration

Use AMS_MOBILE_ACTIVITY_SOURCE=commander-preview only on Vercel Preview. AMS_COMMANDER_PREVIEW_READ_URL and AMS_COMMANDER_PREVIEW_READ_TOKEN must point to the same isolated preview Redis store as the reviewed workers, with a read-only credential. The route uses one MGET for the eight reports and locks after mobile owner verification. It never calls a refresh or a provider. No writes or extra reporter keys are needed for this path. Absent credentials fail closed. With the source unset, legacy reports are still supported.

The cache has no current checkout observation. Display UNKNOWN until a verified payment snapshot is available. When both services share a branch, mobileActivity(await getCommanderActivitySnapshot()) consumes the full v1 contract including checkout observations. Do not copy internal API credentials to Android.

Host checks use Android SDK 35 javac without packaging. checks/ActivityContract.java reads a synthetic JSON response produced by the mobile adapter. Use a host org.json implementation with eight ordered IDs, first working, second awaiting approval, all reporting, first four externally verified, task labels 'Fixture <id>' and payments UNKNOWN. This is a compatibility test only. Device acceptance requires a signed-in owner, fresh reports for all eight IDs matching the source, correct handling of absent integrations, lock, expiry and sign-out.
