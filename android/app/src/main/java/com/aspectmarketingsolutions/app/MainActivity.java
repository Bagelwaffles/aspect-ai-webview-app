package com.aspectmarketingsolutions.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String HEALTH_URL = "https://www.aspectmarketingsolutions.app/api/health";
    private static final String AUTH_STATUS_URL = "https://www.aspectmarketingsolutions.app/api/android/auth-status";
    private static final String LOGIN_URL = "https://www.aspectmarketingsolutions.app/login?next=/dashboard";
    private static final String PRIVACY_URL = "https://www.aspectmarketingsolutions.app/privacy";
    private static final String SUPPORT_EMAIL = "kimberleyaversbiz@gmail.com";

    private static final int COLOR_BACKGROUND = Color.rgb(8, 9, 13);
    private static final int COLOR_PANEL = Color.rgb(17, 19, 26);
    private static final int COLOR_PRIMARY = Color.rgb(139, 92, 246);
    private static final int COLOR_TEXT = Color.rgb(245, 247, 251);
    private static final int COLOR_MUTED = Color.rgb(151, 158, 173);
    private static final int COLOR_GOOD = Color.rgb(67, 209, 125);
    private static final int COLOR_WARN = Color.rgb(245, 185, 66);

    private TextView platformStatus;
    private TextView authStatus;
    private Button refreshButton;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setTitle(getString(R.string.app_name));
        setContentView(buildContent());
        refreshPlatformStatus();
        refreshAuthStatus();
    }

    private View buildContent() {
        ScrollView scrollView = new ScrollView(this);
        scrollView.setFillViewport(true);
        scrollView.setBackgroundColor(COLOR_BACKGROUND);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(24), dp(20), dp(40));
        root.setBackgroundColor(COLOR_BACKGROUND);
        scrollView.addView(root, new ScrollView.LayoutParams(
                ScrollView.LayoutParams.MATCH_PARENT,
                ScrollView.LayoutParams.WRAP_CONTENT
        ));

        TextView eyebrow = text("ASPECT MARKETING SOLUTIONS", 12, COLOR_PRIMARY, true);
        eyebrow.setLetterSpacing(0.12f);
        root.addView(eyebrow);

        TextView title = text("AMS Mobile", 32, COLOR_TEXT, true);
        title.setPadding(0, dp(8), 0, 0);
        root.addView(title);

        TextView subtitle = text(
                "A secure, consumption-only Android companion for live platform health and verified AMS Agent Network release status.",
                16,
                COLOR_MUTED,
                false
        );
        subtitle.setPadding(0, dp(8), 0, dp(20));
        root.addView(subtitle);

        LinearLayout statusCard = panel();
        TextView statusLabel = text("LIVE PLATFORM STATUS", 11, COLOR_PRIMARY, true);
        statusLabel.setLetterSpacing(0.10f);
        statusCard.addView(statusLabel);

        platformStatus = text("Checking production…", 18, COLOR_TEXT, true);
        platformStatus.setPadding(0, dp(10), 0, dp(12));
        statusCard.addView(platformStatus);

        refreshButton = button("Refresh status");
        refreshButton.setOnClickListener(v -> refreshPlatformStatus());
        statusCard.addView(refreshButton);
        root.addView(statusCard, sectionParams());

        LinearLayout authCard = panel();
        TextView authLabel = text("OWNER AND CUSTOMER SIGN-IN", 11, COLOR_PRIMARY, true);
        authLabel.setLetterSpacing(0.10f);
        authCard.addView(authLabel);

        authStatus = text("Checking sign-in…", 16, COLOR_TEXT, true);
        authStatus.setPadding(0, dp(10), 0, dp(12));
        authCard.addView(authStatus);

        TextView authHelp = text(
                "Google blocks account sign-in inside an embedded Android browser. AMS opens Chrome so you can sign in safely. Purchases stay unavailable in this app.",
                14,
                COLOR_MUTED,
                false
        );
        authHelp.setPadding(0, 0, 0, dp(12));
        authCard.addView(authHelp);

        Button signInButton = button("Sign in with Google");
        signInButton.setOnClickListener(v -> openSignInInBrowser());
        authCard.addView(signInButton);
        root.addView(authCard, sectionParams());

        TextView agentHeading = text("Agent Network", 24, COLOR_TEXT, true);
        agentHeading.setPadding(0, dp(28), 0, dp(4));
        root.addView(agentHeading);

        TextView agentIntro = text(
                "This app version records the verified launch status of selected customer-facing AMS agents. Platform health above is refreshed live; agent lifecycle changes are reflected in later app releases.",
                14,
                COLOR_MUTED,
                false
        );
        agentIntro.setPadding(0, 0, 0, dp(12));
        root.addView(agentIntro);

        addAgent(root, "Content Agent", "LIVE", "Protected marketing and business content generation with authenticated production execution.", COLOR_GOOD);
        addAgent(root, "Lead Magnet Agent", "LIVE", "Creates customer-defined lead magnets and conversion assets through the verified AMS content runtime.", COLOR_GOOD);
        addAgent(root, "Email Campaign Agent", "LIVE", "Builds human-reviewed 3, 5, or 7-email campaign drafts without sending or enrolling contacts.", COLOR_GOOD);
        addAgent(root, "Nurture Agent", "LIVE", "Builds consent-aware nurture sequences for human review without sending, scheduling, or enrollment.", COLOR_GOOD);
        addAgent(root, "Outreach Agent", "LIVE", "Creates one human-reviewed prospect message at a time without scraping, enrichment, or automatic contact.", COLOR_GOOD);
        addAgent(root, "SEO Agent", "LIVE", "Builds on-page SEO briefs without fabricating rankings, traffic, search volume, or live-search findings.", COLOR_GOOD);
        addAgent(root, "Product Creator Agent", "LIVE", "Turns concepts into structured product-offer drafts without publishing, fulfillment, or sales actions.", COLOR_GOOD);
        addAgent(root, "Marketing Audit Agent", "BETA", "The $49 public audit path is deployed; the agent remains Beta until a fresh real paid native fulfillment is verified.", COLOR_PRIMARY);

        LinearLayout purchaseNotice = panel();
        TextView purchaseTitle = text("Android purchase policy", 17, COLOR_TEXT, true);
        purchaseNotice.addView(purchaseTitle);
        TextView purchaseBody = text(
                "This Play build is consumption-only. Purchases, subscriptions, Stripe checkout, and external payment links are intentionally unavailable inside the Android app.",
                14,
                COLOR_MUTED,
                false
        );
        purchaseBody.setPadding(0, dp(8), 0, 0);
        purchaseNotice.addView(purchaseBody);
        root.addView(purchaseNotice, sectionParams());

        TextView legalHeading = text("Privacy & support", 22, COLOR_TEXT, true);
        legalHeading.setPadding(0, dp(28), 0, dp(12));
        root.addView(legalHeading);

        Button privacyButton = button("Privacy Policy");
        privacyButton.setOnClickListener(v -> openExternalUrl(PRIVACY_URL));
        root.addView(privacyButton, buttonParams());

        Button supportButton = button("Email AMS Support");
        supportButton.setOnClickListener(v -> {
            Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + SUPPORT_EMAIL));
            intent.putExtra(Intent.EXTRA_SUBJECT, "AMS Android Support");
            startActivity(intent);
        });
        root.addView(supportButton, buttonParams());

        TextView footer = text(
                "Version " + getString(R.string.app_version_label) + " · Package com.aspectmarketingsolutions.app",
                12,
                COLOR_MUTED,
                false
        );
        footer.setGravity(Gravity.CENTER_HORIZONTAL);
        footer.setPadding(0, dp(28), 0, 0);
        root.addView(footer);

        return scrollView;
    }

    private void addAgent(LinearLayout root, String name, String status, String description, int statusColor) {
        LinearLayout card = panel();
        TextView statusView = text(status, 11, statusColor, true);
        statusView.setLetterSpacing(0.08f);
        card.addView(statusView);

        TextView nameView = text(name, 18, COLOR_TEXT, true);
        nameView.setPadding(0, dp(7), 0, 0);
        card.addView(nameView);

        TextView descriptionView = text(description, 14, COLOR_MUTED, false);
        descriptionView.setPadding(0, dp(6), 0, 0);
        card.addView(descriptionView);
        root.addView(card, cardParams());
    }

    private void refreshPlatformStatus() {
        refreshButton.setEnabled(false);
        platformStatus.setTextColor(COLOR_TEXT);
        platformStatus.setText("Checking production…");

        Thread thread = new Thread(() -> {
            String message;
            int messageColor;
            HttpURLConnection connection = null;
            try {
                URL url = new URL(HEALTH_URL);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(7000);
                connection.setReadTimeout(7000);
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("User-Agent", "AMS-Android/2.0");

                int responseCode = connection.getResponseCode();
                if (responseCode != 200) {
                    throw new IllegalStateException("HTTP " + responseCode);
                }

                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                        connection.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        body.append(line);
                    }
                }

                JSONObject root = new JSONObject(body.toString());
                boolean ok = root.optBoolean("ok", false);
                String status = root.optString("status", "unknown");
                JSONObject persistence = root.optJSONObject("persistence");
                JSONObject redis = persistence == null ? null : persistence.optJSONObject("redis");
                String redisStatus = redis == null ? "unknown" : redis.optString("status", "unknown");
                String environment = root.optString("environment", "unknown");

                if (ok && "ready".equalsIgnoreCase(status) && "ready".equalsIgnoreCase(redisStatus)) {
                    message = String.format(Locale.US, "ONLINE · %s · persistence ready", environment.toUpperCase(Locale.US));
                    messageColor = COLOR_GOOD;
                } else {
                    message = String.format(Locale.US, "DEGRADED · status %s · persistence %s", status, redisStatus);
                    messageColor = COLOR_WARN;
                }
            } catch (Exception error) {
                message = "UNREACHABLE · check your connection and try again";
                messageColor = COLOR_WARN;
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }

            final String finalMessage = message;
            final int finalColor = messageColor;
            runOnUiThread(() -> {
                platformStatus.setText(finalMessage);
                platformStatus.setTextColor(finalColor);
                refreshButton.setEnabled(true);
            });
        }, "ams-health-check");
        thread.start();
    }

    private void openExternalUrl(String url) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        startActivity(intent);
    }

    private void openSignInInBrowser() {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(LOGIN_URL));
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        startActivity(intent);
    }

    private void refreshAuthStatus() {
        authStatus.setText("Checking sign-in…");
        Thread thread = new Thread(() -> {
            String message;
            int messageColor;
            HttpURLConnection connection = null;
            try {
                URL url = new URL(AUTH_STATUS_URL);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(7000);
                connection.setReadTimeout(7000);
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("User-Agent", "AMS-Android/2.0");

                int responseCode = connection.getResponseCode();
                if (responseCode != 200) {
                    throw new IllegalStateException("HTTP " + responseCode);
                }

                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                        connection.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        body.append(line);
                    }
                }

                JSONObject root = new JSONObject(body.toString());
                String customerAuth = root.optString("customerAuth", "unknown");
                if ("configured".equalsIgnoreCase(customerAuth)) {
                    message = "Sign-in is available in Chrome";
                    messageColor = COLOR_GOOD;
                } else {
                    message = "Sign-in is not connected on the server yet";
                    messageColor = COLOR_WARN;
                }
            } catch (Exception error) {
                try {
                    if (connection != null) {
                        connection.disconnect();
                        connection = null;
                    }
                    URL healthUrl = new URL(HEALTH_URL);
                    connection = (HttpURLConnection) healthUrl.openConnection();
                    connection.setRequestMethod("GET");
                    connection.setConnectTimeout(7000);
                    connection.setReadTimeout(7000);
                    connection.setRequestProperty("Accept", "application/json");
                    connection.setRequestProperty("User-Agent", "AMS-Android/2.0");
                    StringBuilder healthBody = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                            connection.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            healthBody.append(line);
                        }
                    }
                    JSONObject health = new JSONObject(healthBody.toString());
                    JSONObject dependencies = health.optJSONObject("dependencies");
                    String customerAuth = dependencies == null
                            ? "unknown"
                            : dependencies.optString("customerAuth", "unknown");
                    if ("configured".equalsIgnoreCase(customerAuth)) {
                        message = "Sign-in is available in Chrome";
                        messageColor = COLOR_GOOD;
                    } else {
                        message = "Sign-in is not connected on the server yet";
                        messageColor = COLOR_WARN;
                    }
                } catch (Exception fallbackError) {
                    message = "Could not check sign-in. Open Chrome and try again.";
                    messageColor = COLOR_WARN;
                }
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }

            final String finalMessage = message;
            final int finalColor = messageColor;
            runOnUiThread(() -> {
                authStatus.setText(finalMessage);
                authStatus.setTextColor(finalColor);
            });
        }, "ams-auth-status");
        thread.start();
    }

    private LinearLayout panel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(16), dp(16), dp(16), dp(16));
        GradientDrawable background = new GradientDrawable();
        background.setColor(COLOR_PANEL);
        background.setCornerRadius(dp(12));
        background.setStroke(dp(1), Color.rgb(42, 46, 57));
        panel.setBackground(background);
        return panel;
    }

    private TextView text(String value, int sizeSp, int color, boolean bold) {
        TextView textView = new TextView(this);
        textView.setText(value);
        textView.setTextSize(sizeSp);
        textView.setTextColor(color);
        textView.setLineSpacing(0, 1.15f);
        if (bold) {
            textView.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        }
        return textView;
    }

    private Button button(String value) {
        Button button = new Button(this);
        button.setText(value);
        button.setTextColor(Color.WHITE);
        button.setAllCaps(false);
        button.setTextSize(14);
        GradientDrawable background = new GradientDrawable();
        background.setColor(COLOR_PRIMARY);
        background.setCornerRadius(dp(10));
        button.setBackground(background);
        button.setPadding(dp(16), dp(10), dp(16), dp(10));
        return button;
    }

    private LinearLayout.LayoutParams sectionParams() {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        params.topMargin = dp(12);
        return params;
    }

    private LinearLayout.LayoutParams cardParams() {
        LinearLayout.LayoutParams params = sectionParams();
        params.topMargin = dp(10);
        return params;
    }

    private LinearLayout.LayoutParams buttonParams() {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(52)
        );
        params.topMargin = dp(10);
        return params;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
