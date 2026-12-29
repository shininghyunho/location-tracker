package com.choi.locationtracker;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.location.Location;

import com.getcapacitor.JSObject;

import java.util.ArrayList;
import java.util.List;

// 수집한 위치의 임시 저장소. 앱 화면(웹뷰)이 꺼져 있어도 여기 쌓이고, 앱을 열면 drainBacklog가
// 앱 DB로 옮긴 뒤 지운다. 옮기기 전에는 기간이나 개수로 지우지 않는다(ADR-012).
class LocationStore extends SQLiteOpenHelper {

    private static final String DB_NAME = "collector.db";
    private static LocationStore instance;

    // 서비스와 플러그인이 같은 연결을 쓰게 해 서로의 쓰기 잠금에 걸리지 않게 한다
    static synchronized LocationStore get(Context context) {
        if (instance == null) instance = new LocationStore(context.getApplicationContext());
        return instance;
    }

    LocationStore(Context context) {
        super(context, DB_NAME, null, 2);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        // AUTOINCREMENT: 지운 id를 다시 쓰지 않아야 "읽은 id만 삭제"가 새 기록을 지우지 않는다
        db.execSQL("CREATE TABLE locations (id INTEGER PRIMARY KEY AUTOINCREMENT, "
                + "time_ms INTEGER NOT NULL UNIQUE, lat REAL NOT NULL, lng REAL NOT NULL, accuracy REAL, "
                + "offset_min INTEGER)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        // 2: 기록할 때 폰의 시간대(UTC와의 차이, 분). 앱을 여행이 끝난 뒤에 열어도 그곳의 날짜로 나누려고 함께 적는다.
        // 이미 쌓인 기록은 비워 두고, 읽을 때 폰의 시간대로 본다
        db.execSQL("ALTER TABLE locations ADD COLUMN offset_min INTEGER");
    }

    // 같은 위치가 다시 전달되면 저장하지 않고 false를 돌려준다
    boolean insert(Location location) {
        ContentValues row = new ContentValues();
        row.put("time_ms", location.getTime());
        row.put("lat", location.getLatitude());
        row.put("lng", location.getLongitude());
        if (location.hasAccuracy()) row.put("accuracy", location.getAccuracy());
        row.put("offset_min", LocalTime.phoneOffset(location.getTime()) / 60_000);
        return getWritableDatabase()
                .insertWithOnConflict("locations", null, row, SQLiteDatabase.CONFLICT_IGNORE) != -1;
    }

    // afterId보다 뒤의 기록을 id 순으로 최대 limit개
    List<JSObject> read(long afterId, int limit) {
        List<JSObject> records = new ArrayList<>();
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT id, time_ms, lat, lng, accuracy, offset_min FROM locations "
                        + "WHERE id > ? ORDER BY id LIMIT " + limit,
                new String[]{String.valueOf(afterId)})) {
            while (c.moveToNext()) {
                JSObject record = new JSObject();
                record.put("id", c.getLong(0));
                record.put("timestamp", c.getLong(1));
                record.put("lat", c.getDouble(2));
                record.put("lng", c.getDouble(3));
                if (!c.isNull(4)) record.put("accuracy", c.getDouble(4));
                if (!c.isNull(5)) record.put("offsetMin", c.getInt(5));
                records.add(record);
            }
        }
        return records;
    }

    // 위젯용. 아직 앱 DB로 옮기지 않은 좌표 전부
    List<StayDetector.Point> points() {
        List<StayDetector.Point> points = new ArrayList<>();
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT time_ms, lat, lng, accuracy, offset_min FROM locations ORDER BY time_ms", null)) {
            while (c.moveToNext()) {
                points.add(new StayDetector.Point(c.getLong(0), c.getDouble(1), c.getDouble(2),
                        c.isNull(3) ? null : c.getDouble(3),
                        c.isNull(4) ? LocalTime.phoneOffset(c.getLong(0)) : c.getInt(4) * 60_000));
            }
        }
        return points;
    }

    void remove(List<Long> ids) {
        delete(getWritableDatabase(), ids);
    }

    static void delete(SQLiteDatabase db, List<Long> ids) {
        if (ids.isEmpty()) return;
        StringBuilder in = new StringBuilder();
        for (long id : ids) {
            if (in.length() > 0) in.append(',');
            in.append(id);
        }
        db.execSQL("DELETE FROM locations WHERE id IN (" + in + ")");
    }
}
