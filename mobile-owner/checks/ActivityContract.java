package com.aspectmarketingsolutions.commander;

import java.nio.file.Files;
import java.nio.file.Path;
import org.json.JSONException;
import org.json.JSONObject;

// Host JVM contract test. Takes a synthetic v1 response as its only argument.
public final class ActivityContract {
    public static void main(String[] args) throws Exception {
        String[] ids={"engineering","compliance","revenue","growth","support","finance","creator","merch"};
        JSONObject fixture=new JSONObject(Files.readString(Path.of(args[0])));
        ActivitySnapshot board=new ActivitySnapshot(fixture,ids);
        if (!board.summary(0).contains("8/8 reporting") || !board.summary(0).contains("4/8 external")
                || !board.summary(0).contains("Payments  UNKNOWN")) throw new AssertionError("Summary");
        for(int i=0;i<ids.length;i++) {
            if(!board.description(i,0).contains("Fixture "+ids[i])) throw new AssertionError(ids[i]);
        }
        if(!board.tone(0,0).equals("working") || !board.tone(1,0).equals("warning"))
            throw new AssertionError("Activity and approval");
        if(!board.description(0,90000).contains("Stale") || !board.summary(90000).contains("7/8 reporting"))
            throw new AssertionError("Expired heartbeat");
        fixture.getJSONArray("reports").getJSONObject(0).put("agent","merch");
        try {
            new ActivitySnapshot(fixture,ids);
            throw new AssertionError("Duplicate accepted");
        } catch(JSONException expected) {
            System.out.println("Android activity contract passed");
        }
    }
}
