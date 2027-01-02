package com.aspectmarketingsolutions.commander;
import android.app.Activity;
import android.app.KeyguardManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.biometrics.BiometricManager.Authenticators;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.content.res.ColorStateList;


import android.os.Bundle;
import android.os.CancellationSignal;
import android.view.*;
import android.widget.*;

import android.app.AlertDialog;
import android.credentials.*;
import android.os.OutcomeReceiver;
import com.google.android.libraries.identity.googleid.*;
import org.json.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;
import java.io.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;

public final class MainActivity extends Activity {
    static final String BASE="https://aspect-ai-overlord-git-96958e-kimberleyaversbiz-4131s-projects.vercel.app";
    static final int LIME=0xffc9ff3d, SKY=0xff80eeff, WHITE=0xfff6f8ff, MUTED=0xffb7c8de, INK=0xff081222;
    LinearLayout column;
    ScrollView scroll;
    boolean unlocked;
    CancellationSignal pending;
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        getWindow().setDecorFitsSystemWindows(false);
        scroll=new ScrollView(this);
        scroll.setBackgroundColor(INK);
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets bar=insets.getInsets(WindowInsets.Type.ime()|WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(bar.left,bar.top,bar.right,bar.bottom);
            return insets;
        });
        column=new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setPadding(dp(22),dp(26),dp(22),dp(32));
        scroll.addView(column);
        root=new FrameLayout(this);root.addView(scroll);setContentView(root);
        lockScreen();
    }
    TextView label(String s,int size,int color,boolean bold,int gap){
        TextView v=new TextView(this);
        v.setText(s);v.setTextSize(size);v.setTextColor(color);
        if(bold)v.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);
        params.topMargin=dp(gap);column.addView(v,params);return v;
    }
    void title(String s){
        stopActivityFeed();
        column.removeAllViews();
        label("AMS    /    COMMANDER",13,SKY,true,2).setLetterSpacing(.14f);
        label(s,32,WHITE,true,20).setAccessibilityHeading(true);
        scroll.scrollTo(0,0);
    }
    void action(String name,boolean primary,Runnable click){
        Button b=new Button(this);
        b.setText(name);b.setAllCaps(false);b.setTextSize(primary?19:16);
        b.setPadding(dp(18),dp(15),dp(18),dp(15));
        b.setMinHeight(dp(primary?68:56));b.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);
        b.setTextColor(primary?INK:WHITE);b.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable bg=new GradientDrawable(GradientDrawable.Orientation.TL_BR,
           primary?new int[]{LIME,0xff9df7dd}:new int[]{0xff192b41,0xff122036});
        bg.setCornerRadius(dp(17));
        if(!primary)bg.setStroke(dp(1),0xff2b425e);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x4483c8ff),bg,null));
        b.setOnClickListener(v->click.run());
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);
        lp.topMargin=dp(primary?22:10);column.addView(b,lp);
    }
    void lockScreen(){
        if(confirmation!=null){confirmation.dismiss();confirmation=null;}
        unlocked=false;
        title("Aspect Marketing\nSolutions");
        label("Use your screen lock or fingerprint to open your control panel.",17,MUTED,false,16);
        action("Unlock AMS",true,this::authenticate);
        label("Your phone lock protects this panel. AMS verifies your account separately.",14,MUTED,false,20);
    }
    void authenticate(){
        if(pending!=null)return;
        if(!getSystemService(KeyguardManager.class).isDeviceSecure()){
            Toast.makeText(this,"Set a secure screen lock in Android Settings first.",Toast.LENGTH_LONG).show();return;
        }
        CancellationSignal token=new CancellationSignal();pending=token;
        new BiometricPrompt.Builder(this).setTitle("Unlock AMS Owner")
            .setAllowedAuthenticators(Authenticators.BIOMETRIC_STRONG|Authenticators.DEVICE_CREDENTIAL)
            .build().authenticate(token,getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){
                    if(pending!=token || isFinishing() || isDestroyed())return;
                    pending=null;if(stopped)return;unlocked=true;if(!validSession()) login("");else activityFeed();
                }
                @Override public void onAuthenticationError(int err,CharSequence msg){
                    if(pending!=token)return;
                    pending=null;Toast.makeText(MainActivity.this,msg,Toast.LENGTH_SHORT).show();
                }
            });
    }
    FrameLayout root;
    java.security.KeyStore.PrivateKeyEntry phoneKey() throws Exception {
        String alias="ams-owner-v1";
        java.security.KeyStore store=java.security.KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if(!store.containsAlias(alias)){
            java.security.KeyPairGenerator gen=java.security.KeyPairGenerator.getInstance("EC","AndroidKeyStore");
            gen.initialize(new android.security.keystore.KeyGenParameterSpec.Builder(alias,
                android.security.keystore.KeyProperties.PURPOSE_SIGN)
                .setAlgorithmParameterSpec(new java.security.spec.ECGenParameterSpec("secp256r1"))
                .setDigests(android.security.keystore.KeyProperties.DIGEST_SHA256)
                .setUnlockedDeviceRequired(true).build());
            gen.generateKeyPair();
        }
        return (java.security.KeyStore.PrivateKeyEntry)store.getEntry(alias,null);
    }
    String proof(String nonce,String id) throws Exception {
        java.security.Signature s=java.security.Signature.getInstance("SHA256withECDSA");
        s.initSign(phoneKey().getPrivateKey());
        s.update(("ams-login-v1:"+nonce+":"+id).getBytes(StandardCharsets.UTF_8));
        return android.util.Base64.encodeToString(s.sign(),android.util.Base64.NO_WRAP);
    }
    void pairing(){
        title("Pair this phone");
        note("This public code identifies your installation. Share it only with the person configuring your private AMS backend. Never share a Google verification code or password.");
        try{
            byte[] key=phoneKey().getCertificate().getPublicKey().getEncoded();
            String code=android.util.Base64.encodeToString(key,android.util.Base64.NO_WRAP);
            label(code,15,SKY,true,22).setTextIsSelectable(true);
            action("Copy public pairing code",true,()->getSystemService(android.content.ClipboardManager.class)
                .setPrimaryClip(android.content.ClipData.newPlainText("AMS public key",code)));
        }catch(Exception e){note("Phone key unavailable. Check your Android screen lock.");}
        action("Back to sign-in",false,()->login(""));
    }
    static final String AUTH="/api/mobile/session", CATALOG="/api/mobile/agents", RUN="/api/content-agent/runs";
    String session="";
    long expiresAt;
    boolean validSession(){
        return !session.isEmpty() && android.os.SystemClock.elapsedRealtime() < expiresAt;
    }
    int generation;
    boolean picking, stopped;
    AlertDialog confirmation;
    CancellationSignal chooser;
    final HandlerTimer timer=new HandlerTimer();
    class HandlerTimer extends android.os.Handler {
        HandlerTimer(){super(android.os.Looper.getMainLooper());}
        void reset(int seconds){
            removeCallbacksAndMessages(null);
            postDelayed(()->{session="";generation++;lockScreen();}, seconds*1000L);
        }
    }
    @Override protected void onStart(){super.onStart();stopped=false;
        if(!session.isEmpty() && !validSession()){
            generation++;session="";lockScreen();
        }}
    @Override protected void onStop(){
        stopped=true;
        if(!picking && unlocked){generation++;lockScreen();}
        super.onStop();
    }
    @Override protected void onDestroy(){
        stopActivityFeed();
        generation++;timer.removeCallbacksAndMessages(null);
        if(chooser!=null)chooser.cancel();
        if(pending!=null)pending.cancel();
        super.onDestroy();
    }
    void note(String s){label(s,16,MUTED,false,14);}
    void login(String message){
        timer.removeCallbacksAndMessages(null);
        generation++;
        expiresAt=0;
        session="";
        title("Owner sign-in");
        note("Use your AMS Google account to see your agents, credits and recent drafts.");
        if(!message.isEmpty())label(message,16,SKY,true,20);
        action("Pair this phone",false,this::pairing);
        action("Sign in with Google",true,()->request(AUTH,"POST",json("action","challenge"),null,this::choose));
        action("Lock",false,this::lockScreen);
        note("Private preview  •  Sign-in requires a paired device and an enabled preview server.");
    }
    static JSONObject json(String... pairs){
        JSONObject data=new JSONObject();
        try{for(int i=0;i<pairs.length;i+=2)data.put(pairs[i],pairs[i+1]);}
        catch(JSONException e){throw new IllegalArgumentException();}
        return data;
    }
    void choose(JSONObject data){
        String nonce=data.optString("nonce");
        if(!nonce.matches("[A-Za-z0-9_-]{43}") || data.optString("clientId").isBlank()){
            login("Invalid sign-in challenge. Check the preview server.");return;
        }
        final int attempt=generation;
        try{
            byte[] spki=phoneKey().getCertificate().getPublicKey().getEncoded();
            java.security.MessageDigest pairing=java.security.MessageDigest.getInstance("SHA-256");
            pairing.update(nonce.getBytes(StandardCharsets.UTF_8));
            byte[] digest=pairing.digest(spki);
            String local=android.util.Base64.encodeToString(digest,android.util.Base64.URL_SAFE |
                android.util.Base64.NO_WRAP | android.util.Base64.NO_PADDING);
            if(!local.equals(data.optString("deviceFingerprint"))){
                login("This installation is not paired with the preview. Use Pair this phone to check enrollment.");
                return;
            }
            GetSignInWithGoogleOption google=new GetSignInWithGoogleOption.Builder(data.getString("clientId"))
                .setNonce(nonce).build();
            CredentialOption option=new CredentialOption.Builder(google.getType(),google.getRequestData(),
                google.getCandidateQueryData()).setIsSystemProviderRequired(google.isSystemProviderRequired()).build();
            GetCredentialRequest req=new GetCredentialRequest.Builder(new Bundle()).addCredentialOption(option).build();
            picking=true;chooser=new CancellationSignal();
            getSystemService(CredentialManager.class).getCredential(this,req,chooser,getMainExecutor(),
                new OutcomeReceiver<GetCredentialResponse,GetCredentialException>(){
                    public void onError(GetCredentialException e){
                        if(isDestroyed() || isFinishing() || attempt!=generation)return;
                        picking=false;chooser=null;
                        if(stopped)lockScreen();else login("Sign-in was canceled or unavailable. Check Google services on this phone.");
                    }
                    public void onResult(GetCredentialResponse response){
                        if(isDestroyed() || isFinishing() || attempt!=generation)return;
                        picking=false;chooser=null;
                        try{
                            Credential c=response.getCredential();
                            if(!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType()))throw new IllegalArgumentException();
                            String id=GoogleIdTokenCredential.createFrom(c.getData()).getIdToken();
                            request(AUTH,"POST",json("action","exchange","nonce",nonce,"idToken",id,"proof",proof(nonce,id)),null,r->{
                                String issued=r.optString("token");
                                int seconds=r.optInt("expiresIn",0);
                                if(!issued.matches("[A-Za-z0-9_-]{43}") || seconds<1 || seconds>900){
                                    login("Invalid owner session.");return;
                                }
                                session=issued;
                                expiresAt=android.os.SystemClock.elapsedRealtime()+seconds*1000L;
                                timer.reset(seconds);
                                if(stopped)lockScreen();else activityFeed();
                            });
                        }catch(Exception e){login("Unable to verify this Google account.");}
                    }
                });
        }catch(Exception e){picking=false;login("Google sign-in is unavailable on this phone.");}
    }
    void signOut(){
        timer.removeCallbacksAndMessages(null);
        request(AUTH,"DELETE",null,null,r->login("Signed out."));
        session="";
    }
    void request(String path,String method,JSONObject body,String key,Consumer<JSONObject> done){
        if(!unlocked||isDestroyed())return;
        if(!path.equals(AUTH) && !validSession()){login("Session expired. Please sign in again.");return;}
        int ticket=++generation;
        String token=session;
        title(key!=null?"Preparing draft…":path.equals(AUTH)?"Verifying access…":"Loading workspace…");
        if(key!=null)note("If interrupted, check Recent drafts before running again.");
        new Thread(()->{
            HttpsURLConnection conn=null;
            int status=0;
            JSONObject data=null;
            try{
                conn=(HttpsURLConnection)new URL(BASE+path).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod(method);conn.setUseCaches(false);
                conn.setConnectTimeout(12000);conn.setReadTimeout(path.equals(AUTH)?15000:95000);
                conn.setRequestProperty("Accept","application/json");
                if(!token.isEmpty())conn.setRequestProperty("X-AMS-Mobile-Session",token);
                if(key!=null){
                    conn.setRequestProperty("Idempotency-Key",key);
                    conn.setRequestProperty("X-AMS-External-Processing-Consent","granted");
                }
                if(body!=null){
                    byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);
                    conn.setDoOutput(true);conn.setFixedLengthStreamingMode(bytes.length);
                    conn.setRequestProperty("Content-Type","application/json");
                    try(OutputStream out=conn.getOutputStream()){out.write(bytes);}
                }
                status=conn.getResponseCode();
                if(isJson(conn))try(InputStream in=status>=400?conn.getErrorStream():conn.getInputStream()){
                    data=new JSONObject(new String(in.readNBytes(2000000),StandardCharsets.UTF_8));
                }
            }catch(Exception ignored){}finally{if(conn!=null)conn.disconnect();}
            final int code=status;
            final JSONObject result=data;
            runOnUiThread(()->{
                if(ticket!=generation||isDestroyed()||isFinishing()||!unlocked)return;
                if(code>=200&&code<300&&code!=202&&result!=null){done.accept(result);return;}
                String error=result!=null && result.opt("error") instanceof String ? result.optString("error","") : "";
                if(method.equals("DELETE")){login("Signed out locally. Server revocation unconfirmed. Sessions expire within 15 minutes.");return;}
                if(isAccessGate(code,result!=null && !result.has("protection") && result.optJSONObject("error")==null)){
                    login("Preview access blocked before AMS sign-in. Check the protected preview endpoint.");return;
                }
                if(path.equals(AUTH)||code==401||code==403){
                    login(error.isEmpty()?(code==401?"Please sign in again.":"Mobile sign-in is unavailable. Check your connection or AMS activation."):error);
                    return;
                }
                title(code==202?"Still working":"Request interrupted");
                note(error.isEmpty()?"AMS could not confirm this request.":error);
                if(key!=null)note("Check Recent drafts before starting another run. Retrying here reuses the same request ID.");
                action("Try again",true,()->request(path,method,body,key,done));
                action("Recent drafts",false,this::history);
                action("Specialist activity",false,this::activityFeed);
                action("Sign out",false,this::signOut);
            });
        }).start();
    }
    private static boolean isJson(HttpsURLConnection connection){
        String type=connection.getContentType();
        return type!=null && "application/json".equalsIgnoreCase(type.split(";",2)[0].trim());
    }

    private static boolean isAccessGate(int status, boolean json){
        return (status>=300 && status<400) || (!json && (status==401 || status==403));
    }

    private final android.os.Handler feedHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private int feedVersion;
    private final String[] ids = {"engineering","compliance","revenue","growth","support","finance","creator","merch"};
    private final String[] names = {
        "Engineering & Release", "Google & Platform Compliance", "Revenue & Funnel",
        "Growth & Competitive Intelligence", "Customer Experience & Support",
        "Finance & Unit Economics", "Creator Automation", "Merch & Commerce"
    };

    private void stopActivityFeed() {
        feedVersion++;
        feedHandler.removeCallbacksAndMessages(null);
    }

    private boolean watching(int version) {
        return version == feedVersion && !stopped && unlocked && validSession()
            && !isDestroyed() && !isFinishing();
    }

    private void activityFeed() {
        title("Specialist activity");
        final int version = feedVersion;
        TextView summary = label("Checking reports…", 17, SKY, true, 14);
        note("Checks every 15 seconds while open. Active work needs a recent heartbeat. Scheduled checks age separately.");
        action("Draft tools and catalog", false, this::home);
        TextView[] cards = new TextView[ids.length];
        for (int i = 0; i < ids.length; i++) {
            TextView card = label(names[i] + "\nChecking…", 16, MUTED, false, 12);
            card.setPadding(dp(16), dp(14), dp(16), dp(14));
            card.setLineSpacing(dp(3), 1);
            GradientDrawable panel = new GradientDrawable();
            panel.setColor(0xff13243a);
            panel.setCornerRadius(dp(16));
            card.setBackground(panel);
            cards[i] = card;
        }
        action("Sign out", false, this::signOut);
        pollActivity(version, summary, cards, 0);
    }

    private void pollActivity(int version, TextView summary, TextView[] cards, int failures) {
        if (!watching(version)) return;
        String token = session;
        new Thread(() -> {
            HttpsURLConnection http = null;
            int code = 0;
            ActivitySnapshot records = null;
            boolean jsonResponse = false;
            try {
                http = (HttpsURLConnection)new URL(BASE + "/api/mobile/activity").openConnection();
                http.setInstanceFollowRedirects(false);
                http.setUseCaches(false);
                http.setConnectTimeout(5000);
                http.setReadTimeout(6000);
                http.setRequestProperty("X-AMS-Mobile-Session", token);
                code = http.getResponseCode();
                jsonResponse = isJson(http);
                if ((code==401 || code==403) && jsonResponse) {
                    try(InputStream error=http.getErrorStream()){
                        JSONObject body=new JSONObject(new String(error.readNBytes(16384),StandardCharsets.UTF_8));
                        jsonResponse=!body.has("protection") && body.optJSONObject("error")==null;
                    } catch(Exception ignored) { jsonResponse=false; }
                }
                if (code == 200 && jsonResponse) {
                    try (InputStream in = http.getInputStream()) {
                        JSONObject response = new JSONObject(new String(in.readNBytes(65536), StandardCharsets.UTF_8));
                        records = new ActivitySnapshot(response, ids);
                    }
                }
            } catch (Exception ignored) {
                // A failed read must never look like an idle specialist.
            } finally {
                if (http != null) http.disconnect();
            }
            final int status = code;
            final ActivitySnapshot board = records;
            final boolean gated = isAccessGate(status, jsonResponse);
            runOnUiThread(() -> {
                if (!watching(version)) return;
                if (gated) {
                    login("The protected preview did not admit this device.");return;
                }
                if (status == 401 || status == 403) {
                    login("Please sign in again.");
                    return;
                }
                boolean ok = board != null;
                int retry = ok ? 0 : Math.min(2, failures + 1);
                int delay = 15 << retry;
                long received = android.os.SystemClock.elapsedRealtime();
                Runnable render = new Runnable() {
                    public void run() {
                        if (!watching(version)) return;
                        long elapsed = android.os.SystemClock.elapsedRealtime() - received;
                        for (int i=0; i<ids.length; i++) {
                            String line=names[i]+"\n"+(ok ? board.description(i,elapsed) : "Feed unavailable");
                            TextView card=cards[i];
                            card.setTextColor(!ok ? MUTED : switch(board.tone(i,elapsed)){
                                case "working" -> LIME;
                                case "warning" -> 0xffffba76;
                                case "current" -> SKY;
                                default -> MUTED;
                            });
                            if(!line.contentEquals(card.getText()))card.setText(line);
                        }
                        String headline=ok ? board.summary(elapsed) :
                            (status==503 ? "Activity service unavailable" : "Feed unavailable")+" • retry in "+delay+"s";
                        summary.setTextColor(ok && board.payments.equals("PAUSED") ? SKY : 0xffffba76);
                        if(!headline.contentEquals(summary.getText()))summary.setText(headline);
                        if (ok) feedHandler.postDelayed(this, 1000);
                    }
                };
                feedHandler.removeCallbacksAndMessages(null);
                render.run();
                if (ok) {
                    summary.setAlpha(.55f);
                    summary.animate().alpha(1f).setDuration(450).start();
                }
                feedHandler.postDelayed(() -> pollActivity(version, summary, cards, retry), delay * 1000L);
            });
        }).start();
    }

    void home(){
        request(CATALOG,"GET",null,null,data->{
            title("Your agents");
            label(data.optString("plan")+"   /   "+data.optInt("credits")+" credits",18,LIME,true,12);
            action("Specialist activity  •  8",true,this::activityFeed);
            action("Recent drafts",false,this::history);
            boolean ready=data.optBoolean("entitled")&&data.optBoolean("configured")&&data.optInt("credits")>0;
            if(!ready)note("Runs unavailable. Check plan access, available credits and provider configuration.");
            JSONArray agents=data.optJSONArray("agents");
            if(agents!=null)for(int i=0;i<agents.length();i++){
                JSONObject a=agents.optJSONObject(i);
                action(a.optString("name"),false,()->form(a,data.optString("provider"),ready));
            }
            action("Full catalog",false,()->{
                title("Agent catalog");
                action("Back to agents",false,this::home);
                JSONArray all=data.optJSONArray("inventory");
                if(all!=null)for(int i=0;i<all.length();i++){
                    JSONObject a=all.optJSONObject(i);
                    label(a.optString("name"),19,WHITE,true,22);
                    note(a.optString("status")+"  "+a.optString("statusReason",""));
                }
            });
            action("Sign out",false,this::signOut);
        });
    }
    void form(JSONObject agent,String provider,boolean ready){
        title(agent.optString("name"));
        action("Back to agents",false,this::home);
        JSONObject schema=agent.optJSONObject("form");
        if(schema==null){note("Form unavailable.");return;}
        JSONObject props=schema.optJSONObject("properties");
        JSONArray required=schema.optJSONArray("required");
        Set<String> needed=new HashSet<>();
        if(required!=null)for(int i=0;i<required.length();i++)needed.add(required.optString(i));
        Map<String,View> inputs=new LinkedHashMap<>();
        Iterator<String> names=props.keys();
        while(names.hasNext()){
            String key=names.next();
            JSONObject rule=props.optJSONObject(key);
            String name=key.substring(0,1).toUpperCase(Locale.US)+key.substring(1).replaceAll("([A-Z])"," $1").toLowerCase(Locale.US);
            TextView caption=label(name+(needed.contains(key)?"":" (optional)"),16,SKY,true,20);
            JSONArray values=rule.optJSONArray("enum");
            View view;
            if(values!=null){
                List<String> options=new ArrayList<>();
                for(int i=0;i<values.length();i++)options.add(values.optString(i));
                Spinner picker=new Spinner(this);
                picker.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,options));
                view=picker;
            }else{
                EditText box=new EditText(this);
                int max=rule.optInt("maxLength",500);
                box.setHint(rule.optInt("minLength",1)+"–"+max+" characters");
                box.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(max)});
                box.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
                box.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
                view=box;
            }
            view.setSaveEnabled(false);view.setId(View.generateViewId());caption.setLabelFor(view.getId());
            view.setMinimumHeight(dp(52));column.addView(view);inputs.put(key,view);
        }
        if(!ready){note("Runs are unavailable for this account right now.");return;}
        CheckBox consent=new CheckBox(this);
        consent.setText("Allow "+provider+" to process this brief and relevant workspace context. Do not include secrets or sensitive customer details.");
        consent.setTextSize(16);consent.setPadding(dp(10),dp(18),0,dp(12));column.addView(consent);
        action("Review run  ·  1 credit",true,()->{
            JSONObject fields=new JSONObject();
            for(String k:inputs.keySet()){
                View v=inputs.get(k);
                String val=v instanceof Spinner?((Spinner)v).getSelectedItem().toString():((EditText)v).getText().toString().trim();
                if(val.isEmpty()&&!needed.contains(k))continue;
                if(val.length()<props.optJSONObject(k).optInt("minLength",1)){
                    ((EditText)v).setError("Add more detail");v.requestFocus();return;
                }
                try{fields.put(k,val);}catch(JSONException e){return;}
            }
            if(!consent.isChecked()){consent.setError("Consent required");consent.requestFocus();return;}
            JSONObject body=json("agent",agent.optString("slug"));
            try{body.put("fields",fields);}catch(JSONException e){return;}
            confirmation=new AlertDialog.Builder(this).setTitle("Run "+agent.optString("name")+"?")
                .setMessage("Use 1 AMS credit for a draft. Nothing will be sent to customers or published.")
                .setNegativeButton("Cancel",null)
                .setPositiveButton("Use 1 credit",(d,w)->request(RUN,"POST",body,UUID.randomUUID().toString(),r->showRun(r.optJSONObject("run")))).show();
        });
    }
    void history(){
        request(RUN,"GET",null,null,data->{
            title("Recent drafts");action("Back to agents",false,this::home);
            JSONArray list=data.optJSONArray("runs");
            if(list==null||list.length()==0){note("No recent runs.");return;}
            for(int i=0;i<list.length();i++){
                JSONObject run=list.optJSONObject(i),out=run.optJSONObject("output");
                action((out==null?run.optString("status"):out.optString("headline"))+"\n"+run.optString("createdAt"),false,()->showRun(run));
            }
        });
    }
    void showRun(JSONObject run){
        title("Draft review");
        action("Back to agents",false,this::home);
        if(run!=null){
            label(run.optString("status"),15,LIME,true,18);
            JSONObject out=run.optJSONObject("output");
            if(out!=null){
                label(out.optString("headline"),22,WHITE,true,20).setTextIsSelectable(true);
                label(out.optString("body"),17,WHITE,false,16).setTextIsSelectable(true);
                label(out.optString("callToAction"),18,SKY,true,18).setTextIsSelectable(true);
                JSONArray notes=out.optJSONArray("safetyNotes");
                if(notes!=null)for(int i=0;i<notes.length();i++)note(notes.optString(i));
            }else note("No draft is available for this run.");
        }
        action("Recent drafts",false,this::history);
    }
}
