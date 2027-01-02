# Android sign-in: what was broken and what you need to do

## What was broken

The current AMS Android app is a native companion. It can check platform health, but it had no sign-in button.

Google also blocks Google account sign-in inside an embedded Android WebView. If a phone opens AMS inside that kind of in-app browser, **Continue with Google** fails. The old WebView app had that problem. The current Play app avoided it by removing sign-in entirely.

## What this change does

1. The Android app now has **Sign in with Google**. It opens Chrome or the phone browser at the AMS login page. It does not use a WebView.
2. The website login page detects an Android WebView and tells the person to open Chrome.
3. Purchases stay unavailable in the Android app.

## Steps you must do yourself

These steps are in Google Cloud and on the live website. This pull request does not change production settings.

### 1. Confirm the Google OAuth web client

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Select the project that owns the AMS Google sign-in client.
3. Go to **APIs & Services → Credentials**.
4. Open the **Web client** used by `GOOGLE_CLIENT_ID`.
5. Confirm **Authorized JavaScript origins** include:

```
https://www.aspectmarketingsolutions.app
https://aspectmarketingsolutions.app
```

6. Confirm **Authorized redirect URIs** include:

```
https://www.aspectmarketingsolutions.app/api/auth/callback/google
https://aspectmarketingsolutions.app/api/auth/callback/google
```

7. Click **Save**.

### 2. Confirm Vercel production auth settings

In the AMS Vercel project, confirm these names exist. Do not paste the secret values into chat or GitHub.

```
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
NEXTAUTH_SECRET
NEXTAUTH_URL=https://www.aspectmarketingsolutions.app
AMS_OWNER_EMAIL
```

`NEXTAUTH_URL` must be exactly:

```
https://www.aspectmarketingsolutions.app
```

### 3. Test sign-in on the phone

1. Install the debug APK from this pull request. Do not upload it to Play.
2. Open **Aspect Marketing Solutions**.
3. Tap **Sign in with Google**.
4. Chrome should open `https://www.aspectmarketingsolutions.app/login?next=/dashboard`.
5. Sign in with the owner Google account.
6. After Google returns, the owner dashboard should open.

If Google shows `disallowed_useragent`, the page is still inside a WebView. Use Chrome, not an in-app browser.

### 4. Leave payments paused

Do not turn on checkout flags. Do not switch Stripe to live mode. The business license is not in place yet.

## Debug APK only

The debug APK is for phone testing. It is not a Play upload. Do not create a new paid keystore for this test.
