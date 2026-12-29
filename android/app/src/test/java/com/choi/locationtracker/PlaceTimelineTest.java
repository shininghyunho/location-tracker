package com.choi.locationtracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import android.app.Application;
import android.database.sqlite.SQLiteDatabase;
import android.location.Location;

import androidx.test.core.app.ApplicationProvider;

import com.choi.locationtracker.PlaceTimeline.Stay;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;

// 위젯(Java)의 체류 계산이 앱(TypeScript)과 같은지 본다. 결과 파일은 stayParity.test.ts가 만든다
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class PlaceTimelineTest {

    private final Application app = ApplicationProvider.getApplicationContext();

    @Test
    public void 계산_기준값이_앱과_같다() throws Exception {
        JSONObject params = new JSONObject(resource("stay-cases.expected.json")).getJSONObject("params");
        assertEquals(5, params.length());
        assertEquals(params.getDouble("radiusM"), StayDetector.RADIUS_M, 0);
        assertEquals(params.getLong("minDurationMs"), StayDetector.MIN_DURATION_MS);
        assertEquals(params.getLong("graceMs"), StayDetector.GRACE_MS);
        assertEquals(params.getDouble("maxAccuracyM"), StayDetector.MAX_ACCURACY_M, 0);
        assertEquals(params.getLong("bridgeMaxGapMs"), StayDetector.BRIDGE_MAX_GAP_MS);
    }

    @Test
    public void 같은_좌표로_계산한_체류가_앱과_같다() throws Exception {
        JSONArray cases = new JSONArray(resource("stay-cases.json"));
        JSONArray results = new JSONObject(resource("stay-cases.expected.json")).getJSONArray("results");
        assertEquals(cases.length(), results.length());
        for (int i = 0; i < cases.length(); i++) {
            JSONObject expected = results.getJSONObject(i);
            String name = expected.getString("name");
            assertEquals(cases.getJSONObject(i).getString("name"), name);

            PlaceTimeline actual = load(cases.getJSONObject(i));

            JSONObject current = expected.optJSONObject("current");
            if (current == null) assertNull(name, actual.current);
            else assertStay(name, current, actual.current);

            // 앱은 지금 머무는 체류도 저장 목록에 둘 수 있고, 위젯은 따로 뺀다
            int count = 0;
            JSONArray stays = expected.getJSONArray("stays");
            for (int j = 0; j < stays.length(); j++) {
                JSONObject stay = stays.getJSONObject(j);
                if (current != null && stay.getString("start").equals(current.getString("start"))) continue;
                assertStay(name, stay, actual.past.get(count++));
            }
            assertEquals(name, count, actual.past.size());
        }
    }

    // 좌표를 반으로 나눠 앞은 앱 DB에, 뒤는 임시 저장소에 넣는다. 옮기는 중인 상황처럼 5개는 양쪽에 둔다
    private PlaceTimeline load(JSONObject input) throws Exception {
        app.deleteDatabase("collector.db");
        try (SQLiteDatabase db = SQLiteDatabase.create(null); LocationStore store = new LocationStore(app)) {
            db.execSQL("CREATE TABLE stays (id INTEGER PRIMARY KEY AUTOINCREMENT, start_ts TEXT, end_ts TEXT, "
                    + "lat REAL, lng REAL, label TEXT, source TEXT, deleted INTEGER)");
            db.execSQL("CREATE TABLE points (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, lat REAL, lng REAL, "
                    + "accuracy_m REAL, source TEXT)");
            JSONArray stays = input.getJSONArray("stays");
            for (int i = 0; i < stays.length(); i++) {
                JSONObject s = stays.getJSONObject(i);
                db.execSQL("INSERT INTO stays (start_ts, end_ts, lat, lng, label, source, deleted) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?)", new Object[]{s.getString("start_ts"), s.getString("end_ts"),
                        s.getDouble("lat"), s.getDouble("lng"), s.getString("label"), s.getString("source"),
                        s.getInt("deleted")});
            }
            JSONArray points = input.getJSONArray("points");
            int half = points.length() / 2;
            for (int i = 0; i < points.length(); i++) {
                String[] p = points.getString(i).split(",", -1);
                if (i < half) {
                    db.execSQL("INSERT INTO points (ts, lat, lng, accuracy_m, source) VALUES (?, ?, ?, ?, 'collector')",
                            new Object[]{p[0], Double.valueOf(p[1]), Double.valueOf(p[2]),
                                    p[3].isEmpty() ? null : Double.valueOf(p[3])});
                }
                if (i >= half - 5) {
                    Location location = new Location("test");
                    location.setTime(millis(p[0]));
                    location.setLatitude(Double.parseDouble(p[1]));
                    location.setLongitude(Double.parseDouble(p[2]));
                    if (!p[3].isEmpty()) location.setAccuracy(Float.parseFloat(p[3]));
                    store.insert(location);
                }
            }
            return PlaceTimeline.load(db::rawQuery, store, 100);
        }
    }

    private static void assertStay(String name, JSONObject expected, Stay actual) throws Exception {
        assertNotNull(name, actual);
        assertEquals(name, millis(expected.getString("start")), actual.start);
        assertEquals(name, millis(expected.getString("end")), actual.end);
        assertEquals(name, expected.getDouble("lat"), actual.lat, 1e-9);
        assertEquals(name, expected.getDouble("lng"), actual.lng, 1e-9);
        assertEquals(name, expected.isNull("label") ? null : expected.getString("label"), actual.label);
    }

    private static long millis(String ts) {
        return OffsetDateTime.parse(ts).toInstant().toEpochMilli();
    }

    private static String resource(String name) throws Exception {
        try (InputStream in = PlaceTimelineTest.class.getClassLoader().getResourceAsStream(name)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
