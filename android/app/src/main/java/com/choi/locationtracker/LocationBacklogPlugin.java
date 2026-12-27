package com.choi.locationtracker;

import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;

// 위치 플러그인의 getLocations()는 개수 제한 없이 전량을 메모리에 올려, 백로그가 십만 건대로 쌓이면
// OutOfMemoryError로 앱이 죽는다. 플러그인에 나눠 읽는 API가 없어 그 SQLite를 직접 묶음으로 읽고 지운다.
// 플러그인 내부 스키마(locations.id/data)에 의존하므로 플러그인을 올릴 때 스키마를 확인해야 한다.
@CapacitorPlugin(name = "LocationBacklog")
public class LocationBacklogPlugin extends Plugin {

    private static final String DB_NAME = "transistor_location_manager";

    // 플러그인도 같은 파일에 쓰므로 잠금이 겹치면 바로 실패하지 않고 기다린다
    private SQLiteDatabase open() {
        File file = getContext().getDatabasePath(DB_NAME);
        if (!file.exists()) return null;
        SQLiteDatabase db = SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READWRITE);
        try (Cursor c = db.rawQuery("PRAGMA busy_timeout = 5000", null)) {
            c.moveToFirst();
        }
        return db;
    }

    // afterId보다 뒤의 레코드를 id 순으로 최대 limit개. lastId는 다음 묶음의 시작점이다
    @PluginMethod
    public void read(PluginCall call) {
        long afterId = call.getLong("afterId", 0L);
        int limit = call.getInt("limit", 900);
        JSArray records = new JSArray();
        long lastId = afterId;
        try (SQLiteDatabase db = open()) {
            if (db != null) {
                try (Cursor c = db.rawQuery(
                        "SELECT id, data FROM locations WHERE id > ? ORDER BY id LIMIT " + limit,
                        new String[]{String.valueOf(afterId)})) {
                    while (c.moveToNext()) {
                        lastId = c.getLong(0);
                        JSObject record = parse(lastId, c.getBlob(1));
                        // 해석 못 한 레코드는 지우지 않고 남긴 채 건너뛴다
                        if (record != null) records.put(record);
                    }
                }
            }
        } catch (Exception e) {
            call.reject("백로그 읽기 실패: " + e.getMessage(), e);
            return;
        }
        JSObject result = new JSObject();
        result.put("records", records);
        result.put("lastId", lastId);
        call.resolve(result);
    }

    // 실제로 옮긴 id만 지운다
    @PluginMethod
    public void remove(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null) {
            call.reject("ids가 필요합니다");
            return;
        }
        try (SQLiteDatabase db = open()) {
            if (db != null && ids.length() > 0) {
                StringBuilder in = new StringBuilder();
                for (int i = 0; i < ids.length(); i++) {
                    if (i > 0) in.append(',');
                    in.append(ids.getLong(i));
                }
                db.execSQL("DELETE FROM locations WHERE id IN (" + in + ")");
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("백로그 삭제 실패: " + e.getMessage(), e);
        }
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
