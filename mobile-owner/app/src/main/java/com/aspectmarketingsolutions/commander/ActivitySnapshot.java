package com.aspectmarketingsolutions.commander;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.Map;

// Pure Java so the exact mobile contract can be tested without packaging the app.
final class ActivitySnapshot {
    private final JSONObject[] rows;
    final String payments;

    ActivitySnapshot(JSONObject data, String[] ids) throws JSONException {
        JSONArray reports = data.getJSONArray("reports");
        if (data.getInt("schemaVersion") != 1 || reports.length() != ids.length)
            throw new JSONException("Invalid activity envelope");
        Map<String,JSONObject> index = new HashMap<>();
        for (int i=0; i<reports.length(); i++) {
            JSONObject row = reports.getJSONObject(i);
            if (index.put(row.getString("agent"),row)!=null) throw new JSONException("Duplicate specialist");
        }
        rows = new JSONObject[ids.length];
        for (int i=0; i<ids.length; i++) {
            rows[i] = index.get(ids[i]);
            if (rows[i]==null) throw new JSONException("Missing specialist");
        }
        String value = data.optString("paymentsStatus");
        payments = "PAUSED".equals(value) || "ACTIVE".equals(value) ? value : "UNKNOWN";
    }

    private String state(int i,long elapsed) {
        JSONObject r=rows[i];
        long age=r.optLong("age",-1), ttl=r.optLong("staleAfterMs",0);
        String state=r.optString("state");
        if (age<0 || r.optLong("at",0)<=0 || ttl<=0 || ttl>86400000 || elapsed<0) return "unknown";
        if ("working".equals(state)) ttl=Math.min(ttl,90000);
        if (age>=ttl || elapsed>=ttl-age) return "stale";
        return switch(state) {
            case "working","completed","idle","approval","failed","blocked","stale" -> state;
            default -> "unknown";
        };
    }

    private boolean current(int i,long elapsed) {
        String state=state(i,elapsed);
        return !state.equals("unknown") && !state.equals("stale");
    }

    String summary(long elapsed) {
        int working=0, dashboard=0, external=0;
        for (int i=0;i<rows.length;i++) {
            if (!current(i,elapsed)) continue;
            if ("working".equals(state(i,elapsed))) working++;
            if ("connected".equals(rows[i].optString("dashboardConnection"))) dashboard++;
            if ("connected".equals(rows[i].optString("externalConnection"))) external++;
        }
        return working+" working   •   "+dashboard+"/8 reporting\n"+external+
            "/8 external connections\nPayments  "+payments;
    }

    String tone(int i,long elapsed) {
        if (!current(i,elapsed)) return "muted";
        JSONObject row=rows[i];
        String s=state(i,elapsed);
        if (row.optBoolean("requiresApproval") || s.equals("blocked") || s.equals("failed") ||
            s.equals("approval") || row.optString("health").equals("degraded") ||
            row.optString("health").equals("not_connected")) return "warning";
        return s.equals("working") ? "working" : "current";
    }

    private static String connection(String value) {
        return switch(value) {
            case "connected" -> "connected";
            case "not_connected" -> "disconnected";
            default -> "unverified";
        };
    }

    String description(int i,long elapsed) {
        JSONObject r=rows[i];
        String s=state(i,elapsed);
        if (s.equals("unknown")) return "No verified report";
        long seconds=(r.optLong("age")+elapsed)/1000;
        String age=seconds<60 ? seconds+"s" : seconds<3600 ? seconds/60+"m" : seconds/3600+"h";
        String task=r.optString("task","");
        if (s.equals("stale")) return "Stale • "+age+" ago\nLast report: "+task;
        String line=s.equals("approval") ? "Needs approval" : Character.toUpperCase(s.charAt(0))+s.substring(1);
        if (r.optBoolean("requiresApproval") && !s.equals("approval")) line+=" • Needs approval";
        line+=" • "+age+" ago\n"+task+"\nHealth "+r.optString("health","unknown").replace('_',' ')+
            " • External "+connection(r.optString("externalConnection"));
        JSONArray providers=r.optJSONArray("providers");
        if (providers!=null) for(int j=0;j<providers.length();j++){
            JSONObject p=providers.optJSONObject(j);
            if(p!=null) line+="\n"+p.optString("name")+" • "+p.optString("status","unknown");
        }
        return line;
    }
}
