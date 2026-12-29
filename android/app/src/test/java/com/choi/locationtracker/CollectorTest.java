package com.choi.locationtracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.Application;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.database.sqlite.SQLiteDatabase;
import android.location.Location;

import androidx.test.core.app.ApplicationProvider;

import com.getcapacitor.JSObject;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TimeZone;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class CollectorTest {

    private Application app;

    @Before
    public void setUp() {
        app = ApplicationProvider.getApplicationContext();
    }

    private static Location location(long time, double lat) {
        Location location = new Location("test");
        location.setTime(time);
        location.setLatitude(lat);
        location.setLongitude(126.6);
        location.setAccuracy(12);
        return location;
    }

    private void grant(String... permissions) {
        shadowOf(app).grantPermissions(permissions);
    }

    private void legacyState(boolean enabled) {
        app.getSharedPreferences("tsconfig2_dev", Context.MODE_PRIVATE).edit()
                .putString("state_json", "{\"app\":{\"startOnBoot\":true},\"enabled\":" + enabled + "}").commit();
    }

    private void boot() {
        new CollectorRestartReceiver().onReceive(app, new Intent(Intent.ACTION_BOOT_COMPLETED));
    }

    // --- 저장소 ---

    @Test
    public void 같은_시각의_위치는_한_번만_저장한다() throws Exception {
        try (LocationStore store = new LocationStore(app)) {
            assertTrue(store.insert(location(1000, 37.4)));
            assertFalse(store.insert(location(1000, 37.4)));
            List<JSObject> rows = store.read(0, 10);
            assertEquals(1, rows.size());
            assertEquals(1000L, rows.get(0).getLong("timestamp"));
            assertEquals(37.4, rows.get(0).getDouble("lat"), 0);
            assertEquals(12, rows.get(0).getDouble("accuracy"), 0.001);
        }
    }

    @Test
    public void 나눠_읽고_지정한_것만_지우며_지운_id를_다시_쓰지_않는다() throws Exception {
        try (LocationStore store = new LocationStore(app)) {
            for (int i = 1; i <= 5; i++) store.insert(location(i * 1000L, 37));
            assertEquals(2, store.read(0, 2).size());
            assertEquals(3, store.read(2, 10).size());
            store.remove(Arrays.asList(4L, 5L));
            store.insert(location(6000, 37));
            List<JSObject> rows = store.read(3, 10);
            assertEquals(1, rows.size());
            assertTrue(rows.get(0).getLong("id") > 5);
        }
    }

    @Test
    public void 기록할_때_폰의_시간대를_함께_저장한다() throws Exception {
        TimeZone original = TimeZone.getDefault();
        try (LocationStore store = new LocationStore(app)) {
            TimeZone.setDefault(TimeZone.getTimeZone("America/New_York"));
            store.insert(location(1_798_000_000_000L, 40.7)); // 2026-12-23
            TimeZone.setDefault(TimeZone.getTimeZone("Asia/Seoul")); // 돌아온 뒤에 앱을 연다
            assertEquals(-300, store.read(0, 10).get(0).getInt("offsetMin"));
            assertEquals(-300 * 60_000, store.points().get(0).offset);
        } finally {
            TimeZone.setDefault(original);
        }
    }

    @Test
    public void 이전_버전이_쌓아_둔_위치는_업데이트해도_남는다() throws Exception {
        java.io.File file = app.getDatabasePath("collector.db");
        file.getParentFile().mkdirs();
        try (SQLiteDatabase db = SQLiteDatabase.openOrCreateDatabase(file, null)) {
            db.execSQL("CREATE TABLE locations (id INTEGER PRIMARY KEY AUTOINCREMENT, "
                    + "time_ms INTEGER NOT NULL UNIQUE, lat REAL NOT NULL, lng REAL NOT NULL, accuracy REAL)");
            db.execSQL("INSERT INTO locations (time_ms, lat, lng) VALUES (1000, 37.4, 126.6)");
            db.setVersion(1);
        }
        try (LocationStore store = new LocationStore(app)) {
            assertTrue(store.insert(location(2000, 37.5)));
            List<JSObject> rows = store.read(0, 10);
            assertEquals(2, rows.size());
            assertFalse(rows.get(0).has("offsetMin"));
            assertTrue(rows.get(1).has("offsetMin"));
        }
    }

    // --- 이전 SDK 이어받기 ---

    @Test
    public void 이전_SDK_기록을_읽고_해석_못_한_기록은_남긴다() throws Exception {
        java.io.File file = app.getDatabasePath("transistor_location_manager");
        file.getParentFile().mkdirs();
        try (SQLiteDatabase db = SQLiteDatabase.openOrCreateDatabase(file, null)) {
            db.execSQL("CREATE TABLE locations (id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT NOT NULL DEFAULT '', "
                    + "timestamp TEXT, json TEXT, data BLOB, encrypted BOOLEAN NOT NULL DEFAULT 0, "
                    + "locked BOOLEAN NOT NULL DEFAULT 0)");
            for (String json : new String[]{
                    "{\"timestamp\":\"2026-12-27T07:56:50.375Z\",\"coords\":{\"latitude\":37.4,\"longitude\":126.6,\"accuracy\":9.5}}",
                    "깨진 기록"}) {
                db.execSQL("INSERT INTO locations (data) VALUES (?)",
                        new Object[]{json.getBytes(StandardCharsets.UTF_8)});
            }
        }
        LegacyCollector.Page page = LegacyCollector.read(app, 0, 900);
        assertEquals(1, page.records.size());
        assertEquals(2, page.lastId);
        assertEquals("2026-12-27T07:56:50.375Z", page.records.get(0).getString("timestamp"));

        LegacyCollector.remove(app, Collections.singletonList(1L));
        page = LegacyCollector.read(app, 0, 900);
        assertEquals(0, page.records.size());
        assertEquals(2, page.lastId);
    }

    @Test
    public void 새로_설치한_앱에는_이전_기록이_없고_수집은_꺼져_있다() {
        assertEquals(0, LegacyCollector.read(app, 0, 900).records.size());
        assertFalse(app.getDatabasePath("transistor_location_manager").exists());
        assertFalse(CollectorState.isEnabled(app));
    }

    @Test
    public void 켜짐_상태를_이어받고_그_뒤에는_새_값을_따른다() {
        legacyState(true);
        assertTrue(CollectorState.isEnabled(app));
        CollectorState.setEnabled(app, false);
        assertFalse(CollectorState.isEnabled(app));
    }

    @Test
    public void 꺼_둔_상태도_이어받는다() {
        legacyState(false);
        assertFalse(CollectorState.isEnabled(app));
    }

    // --- 재시작 ---

    @Test
    public void 업데이트_직후_이전_SDK에서_켜_둔_수집을_다시_시작한다() {
        legacyState(true);
        grant(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_BACKGROUND_LOCATION);
        new CollectorRestartReceiver().onReceive(app, new Intent(Intent.ACTION_MY_PACKAGE_REPLACED));
        Intent started = shadowOf(app).getNextStartedService();
        assertNotNull(started);
        assertEquals(LocationCollectorService.class.getName(), started.getComponent().getClassName());
    }

    @Test
    public void 수집을_꺼_두면_재부팅해도_시작하지_않는다() {
        grant(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_BACKGROUND_LOCATION);
        CollectorState.setEnabled(app, false);
        boot();
        assertNull(shadowOf(app).getNextStartedService());
    }

    @Test
    public void 앱_사용_중에만_허용이면_재부팅_때는_시작하지_않고_앱을_열면_시작한다() {
        grant(Manifest.permission.ACCESS_FINE_LOCATION);
        CollectorState.setEnabled(app, true);
        boot();
        assertNull(shadowOf(app).getNextStartedService());
        LocationCollectorService.startFromApp(app);
        assertNotNull(shadowOf(app).getNextStartedService());
    }

    // --- 서비스 ---

    @Test
    public void 서비스는_알림을_띄우고_죽으면_다시_시작되도록_등록한다() {
        grant(Manifest.permission.ACCESS_FINE_LOCATION);
        CollectorState.setEnabled(app, true);
        ServiceController<LocationCollectorService> c = Robolectric.buildService(LocationCollectorService.class).create();
        // OS가 다시 시작할 때는 intent가 null이다
        assertEquals(Service.START_STICKY, c.get().onStartCommand(null, 0, 1));
        assertNotNull(shadowOf(c.get()).getLastForegroundNotification());
        c.destroy();
    }

    @Test
    public void 수집이_꺼져_있으면_서비스가_스스로_끝난다() {
        CollectorState.setEnabled(app, false);
        ServiceController<LocationCollectorService> c = Robolectric.buildService(LocationCollectorService.class).create();
        assertEquals(Service.START_NOT_STICKY, c.get().onStartCommand(null, 0, 1));
        assertTrue(shadowOf(c.get()).isStoppedBySelf());
        c.destroy();
    }
}
