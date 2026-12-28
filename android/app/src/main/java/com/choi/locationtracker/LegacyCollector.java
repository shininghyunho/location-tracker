package com.choi.locationtracker;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import com.getcapacitor.JSObject;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

// v0.14.1까지 쓰던 위치 SDK(Transistorsoft)가 폰에 남긴 데이터를 이어받는다.
// SDK는 제거했으므로 파일 형식은 더 바뀌지 않는다. 새로 설치한 앱에는 이 파일들이 없다.
final class LegacyCollector {

    private static final String DB_NAME = "transistor_location_manager";
    private static final String PREFS = "tsconfig2_dev";

    static class Page {
        final List<JSObject> records = new ArrayList<>();
        long lastId;
    }

    private LegacyCollector() {}

    // 이전 버전에서 수집을 켜 둔 상태였는지. 확인할 수 없으면 사용자가 켠 적 없는 것으로 본다
    static boolean wasEnabled(Context context) {
        String json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("state_json", null);
        if (json == null) return false;
        try {
            return new JSONObject(json).optBoolean("enabled", false);
        } catch (JSONException e) {
            return false;
        }
    }

    static Page read(Context context, long afterId, int limit) {
        Page page = new Page();
        page.lastId = afterId;
        try (SQLiteDatabase db = open(context)) {
            if (db == null) return page;
            try (Cursor c = db.rawQuery(
                    "SELECT id, data FROM locations WHERE id > ? ORDER BY id LIMIT " + limit,
                    new String[]{String.valueOf(afterId)})) {
                while (c.moveToNext()) {
                    page.lastId = c.getLong(0);
                    // 해석 못 한 기록은 지우지 않고 남긴 채 건너뛴다
                    JSObject record = parse(page.lastId, c.getBlob(1));
                    if (record != null) page.records.add(record);
                }
            }
        }
        return page;
    }

    static void remove(Context context, List<Long> ids) {
        try (SQLiteDatabase db = open(context)) {
            if (db != null) LocationStore.delete(db, ids);
        }
    }

    private static SQLiteDatabase open(Context context) {
        File file = context.getDatabasePath(DB_NAME);
        if (!file.exists()) return null;
        return SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READWRITE);
    }

    private static JSObject parse(long id, byte[] data) {
        if (data == null) return null;
        try {
            JSONObject json = new JSONObject(new String(data, StandardCharsets.UTF_8));
            JSONObject coords = json.getJSONObject("coords");
            JSObject record = new JSObject();
            record.put("id", id);
            record.put("timestamp", json.get("timestamp"));
            record.put("lat", coords.getDouble("latitude"));
            record.put("lng", coords.getDouble("longitude"));
            if (!coords.isNull("accuracy")) record.put("accuracy", coords.getDouble("accuracy"));
            return record;
        } catch (JSONException e) {
            return null;
        }
    }
}
