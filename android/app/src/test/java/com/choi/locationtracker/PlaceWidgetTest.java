package com.choi.locationtracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.Application;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.location.Location;
import android.os.Bundle;
import android.os.Looper;
import android.util.SizeF;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.test.core.app.ApplicationProvider;

import com.choi.locationtracker.PlaceTimeline.Stay;
import com.choi.locationtracker.StayDetector.Point;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TimeZone;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35, qualifiers = "ko")
public class PlaceWidgetTest {

    private static final long MIN = 60_000;
    private final Application app = ApplicationProvider.getApplicationContext();
    private final TimeZone original = TimeZone.getDefault();

    @Before
    public void setUp() {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Seoul"));
    }

    @After
    public void tearDown() {
        TimeZone.setDefault(original);
    }

    private static final int KST = 9 * 60 * (int) MIN;

    private static long at(String dayTime) {
        return OffsetDateTime.parse("2026-12-" + dayTime + ":00+09:00").toInstant().toEpochMilli();
    }

    private static Stay stay(String start, String end, double lat, String label) {
        return new Stay(at(start), KST, at(end), KST, lat, 127, label, true, false);
    }

    private static List<Point> points(String from, String to, double lat) {
        List<Point> points = new ArrayList<>();
        for (long t = at(from); t <= at(to); t += MIN) points.add(new Point(t, lat, 127, 10.0, KST));
        return points;
    }

    private WidgetText text(List<Stay> stays, List<Point> points, boolean collecting, String now) {
        return new WidgetText(app, new PlaceTimeline(stays, stays, points), collecting, at(now));
    }

    // --- 글자 ---

    @Test
    public void 머무는_중이면_머문_시간과_이전_장소를_보여준다() {
        WidgetText t = text(Arrays.asList(stay("28T23:10", "29T07:30", 37.1, "집"), stay("29T09:00", "29T12:00", 37.2, null)),
                points("29T12:20", "29T13:40", 37.3), true, "29T13:41");
        assertEquals("이름 없는 장소", t.name);
        assertEquals("1시간 20분째", t.duration);
        assertNull(t.checked);
        assertEquals("이름 없는 장소", t.past.get(0).name);
        assertEquals("09:00~12:00", t.past.get(0).range);
        assertEquals("3시간 0분", t.past.get(0).duration);
        assertEquals("집", t.past.get(1).name);
        assertEquals("어제 23:10~07:30", t.past.get(1).range);
    }

    @Test
    public void 이동_시간은_마지막_체류가_끝난_뒤_첫_좌표부터_센다() {
        // 폰이 14시간 꺼져 있던 시간은 이동으로 세지 않는다
        WidgetText t = text(Collections.singletonList(stay("28T20:00", "28T22:00", 37.1, "집")),
                points("29T12:00", "29T12:05", 37.3), true, "29T12:05");
        assertEquals("이동 중", t.name);
        assertEquals("5분째", t.duration);
        assertEquals("어제 20:00~22:00", t.past.get(0).range);
    }

    @Test
    public void 새_위치가_없으면_시간을_늘리지_않고_확인한_시각을_보여준다() {
        List<Point> points = points("27T12:00", "27T13:00", 37.3);
        WidgetText t = text(Collections.emptyList(), points, true, "29T09:00");
        assertEquals("1시간 0분", t.duration);
        assertEquals("12/27 13:00 확인", t.checked);

        assertNull(text(Collections.emptyList(), points, true, "27T13:15").checked);
        // 수집을 껐으면 바로 보여준다
        assertEquals("13:00 확인", text(Collections.emptyList(), points, false, "27T13:01").checked);
    }

    @Test
    public void 기록이_없거나_가져온_기록만_있으면_지금_장소를_지어내지_않는다() {
        assertEquals("기록 없음", text(Collections.emptyList(), Collections.emptyList(), true, "29T09:00").name);
        Stay imported = new Stay(at("01T09:00"), KST, at("01T10:00"), KST, 37, 127, null, false, false);
        WidgetText t = text(Collections.singletonList(imported), Collections.emptyList(), false, "29T09:00");
        assertEquals("기록 없음", t.name);
        assertEquals("", t.duration);
        assertNull(t.checked);
        assertEquals(1, t.past.size());
    }

    @Test
    public void 이전_장소의_시각은_그곳의_시간대로_보여준다() {
        // 한국 시각 28일 16:00~18:00은 뉴욕(-05:00)에서 28일 02:00~04:00이다
        int newYork = -5 * 60 * (int) MIN;
        Stay hotel = new Stay(at("28T16:00"), newYork, at("28T18:00"), newYork, 40.7, -74, "호텔", true, false);
        WidgetText t = text(Collections.singletonList(hotel), points("29T12:00", "29T12:05", 37.3), true, "29T12:05");
        assertEquals("어제 02:00~04:00", t.past.get(0).range);
    }

    @Test
    public void 도착한_뒤_늦게_바뀐_시간대는_머문_곳_전체에_맞춘다() {
        int tokyo = KST;
        int taipei = 8 * 60 * (int) MIN;
        List<Point> points = new ArrayList<>();
        for (int i = 0; i <= 30; i++) {
            points.add(new Point(at("29T12:00") + i * MIN, 25, 121, 10.0, i < 5 ? tokyo : taipei));
        }
        points.add(new Point(at("29T12:40"), 25.1, 121, 10.0, taipei));
        points.add(new Point(at("29T12:46"), 25.1, 121, 10.0, taipei));
        WidgetText t = text(Collections.emptyList(), points, true, "29T12:46");
        assertEquals("11:00~11:30", t.past.get(0).range);
    }

    // --- 언어 ---

    @Test
    public void 앱에서_고른_언어로_글자와_화면을_쓴다() {
        AppLanguage.save(app, "en");
        WidgetText t = text(Collections.singletonList(stay("28T23:10", "29T07:30", 37.1, null)),
                Collections.emptyList(), false, "29T09:00");
        assertEquals("Unnamed place", t.name);
        assertEquals("8h 20m", t.duration);
        assertEquals("as of 07:30", t.checked);
        assertEquals("No previous place", AppLanguage.localized(app).getString(R.string.widget_no_past));

        AppLanguage.save(app, null);
        assertEquals("이전 장소 없음", AppLanguage.localized(app).getString(R.string.widget_no_past));
    }

    @Test
    public void 언어마다_문구_폴더를_찾고_날짜_순서를_맞춘다() {
        List<Stay> stays = Collections.singletonList(stay("27T23:10", "27T23:40", 37.1, null));
        String[][] expected = {
                {"zh", "未命名地点", "截至 12/27 23:40"},
                {"zh-HK", "未改名嘅地點", "截至 27/12 23:40"},
                {"zh-TW", "未命名地點", "截至 12/27 23:40"},
                {"hi", "बिना नाम की जगह", "27/12 23:40 तक"},
                {"ar", "مكان بلا اسم", "حتى 27/12 23:40"},
                {"id", "Tempat tanpa nama", "per 27/12 23:40"},
                {"de", "Unbenannter Ort", "Stand: 27.12. 23:40"},
        };
        for (String[] e : expected) {
            AppLanguage.save(app, e[0]);
            WidgetText t = text(stays, Collections.emptyList(), false, "29T09:00");
            assertEquals(e[1], t.name);
            assertEquals(e[2], t.checked);
        }
    }

    // 앱(src/i18n의 pickLanguage)과 같은 언어를 골라야 한다
    @Test
    @Config(qualifiers = "zh-rTW")
    public void 대만_폰에서는_대만_문구를_쓴다() {
        assertEquals("沒有上一個地點", AppLanguage.localized(app).getString(R.string.widget_no_past));
    }

    @Test
    @Config(qualifiers = "b+zh+Hant+MO")
    public void 마카오_폰에서는_홍콩_문구를_쓴다() {
        assertEquals("冇之前嘅地點", AppLanguage.localized(app).getString(R.string.widget_no_past));
    }

    @Test
    @Config(qualifiers = "b+zh+Hant+US")
    public void 다른_지역의_번체_폰에서는_대만_문구를_쓴다() {
        assertEquals("沒有上一個地點", AppLanguage.localized(app).getString(R.string.widget_no_past));
    }

    @Test
    @Config(qualifiers = "ar-rEG")
    public void 아랍어에서도_숫자를_0부터_9로_쓴다() {
        WidgetText t = text(Collections.singletonList(stay("28T23:10", "29T07:30", 37.1, null)),
                Collections.emptyList(), false, "29T09:00");
        assertEquals("8 س 20 د", t.duration);
    }

    @Test
    @Config(qualifiers = "zh-rHK")
    public void 홍콩_폰에서는_광둥어로_쓴다() {
        assertEquals("冇之前嘅地點", AppLanguage.localized(app).getString(R.string.widget_no_past));
    }

    @Test
    @Config(qualifiers = "fi")
    public void 지원하지_않는_언어의_폰에서는_영어로_보여준다() {
        assertEquals("No record", text(Collections.emptyList(), Collections.emptyList(), true, "29T09:00").name);
    }

    // --- 화면 ---

    // 회사 30분 → 지금 장소 20분째
    private void saveTwoPlaces() {
        CollectorState.setEnabled(app, true);
        long now = System.currentTimeMillis();
        for (int i = 60; i >= 0; i--) {
            Location location = new Location("test");
            location.setTime(now - i * MIN);
            location.setLatitude(i > 30 ? 37.1 : 37.2);
            location.setLongitude(127);
            location.setAccuracy(10);
            LocationStore.get(app).insert(location);
        }
    }

    // 위젯을 만들거나 누르면 앱이 다른 스레드에서도 그린다. 그 작업 뒤에 줄을 서서 끝날 때까지 기다리지 않으면
    // 줄을 지우고 다시 넣는 도중의 화면을 읽을 수 있다
    private void refreshAndWait() {
        CountDownLatch done = new CountDownLatch(1);
        PlaceWidget.refreshInBackground(app, done::countDown);
        try {
            assertTrue(done.await(10, TimeUnit.SECONDS));
        } catch (InterruptedException e) {
            throw new AssertionError(e);
        }
    }

    private View place(Class<? extends PlaceWidget> widget, int layout) {
        int id = shadowOf(AppWidgetManager.getInstance(app)).createWidget(widget, layout);
        refreshAndWait();
        return shadowOf(AppWidgetManager.getInstance(app)).getViewFor(id);
    }

    private static String shown(View root, int id) {
        TextView view = root.findViewById(id);
        return view.getVisibility() == View.VISIBLE ? view.getText().toString() : null;
    }

    @Test
    public void 큰_위젯은_이전_장소와_지금_장소를_보여주고_누르면_앱을_연다() {
        saveTwoPlaces();
        View view = place(LinkWidget.class, R.layout.widget_link);
        assertEquals("29분", shown(view, R.id.past_duration));
        assertTrue(shown(view, R.id.now_duration).endsWith("분째"));
        assertNull(shown(view, R.id.now_checked));

        view.findViewById(android.R.id.background).performClick();
        shadowOf(Looper.getMainLooper()).idle();
        Intent opened = shadowOf(app).getNextStartedActivity();
        assertEquals(MainActivity.class.getName(), opened.getComponent().getClassName());
    }

    @Test
    public void 목록_위젯은_없는_이전_장소의_줄을_숨긴다() {
        saveTwoPlaces();
        View view = place(ListWidget.class, R.layout.widget_list);
        assertEquals(2, ((ViewGroup) view.findViewById(android.R.id.background)).getChildCount());
    }

    // --- 크기 ---

    // 회사 → 집 → 회사 → 집 → 회사 → 지금 장소(집)
    private static final List<Stay> FIVE = Arrays.asList(
            stay("29T00:00", "29T01:00", 37.1, "회사"), stay("29T02:00", "29T03:00", 37.2, "집"),
            stay("29T04:00", "29T05:00", 37.1, "회사"), stay("29T06:00", "29T07:00", 37.2, "집"),
            stay("29T08:00", "29T09:00", 37.1, "회사"));

    private View render(PlaceWidget widget, boolean collecting, float width, float height) {
        WidgetText t = text(FIVE, points("29T09:20", "29T10:20", 37.2), collecting, "29T10:20");
        PlaceWidget.Size size = new PlaceWidget.Size(app, width, height);
        return widget.render(app, t, 1, size).apply(app, new FrameLayout(app));
    }

    private static int rows(View list) {
        return ((ViewGroup) list.findViewById(android.R.id.background)).getChildCount();
    }

    @Test
    public void 지금_장소_위젯은_세로로_키우면_이전_장소도_보여준다() {
        View wide = render(new MiniWidget(), true, 401, 96);
        assertEquals("지금 장소", shown(wide, R.id.caption));
        assertEquals("1시간 0분째", shown(wide, R.id.duration));

        View tall = render(new MiniWidget(), true, 188, 217);
        assertEquals("회사", shown(tall, R.id.past_name));
        assertEquals(View.GONE, tall.findViewById(R.id.past_time).getVisibility());

        View large = render(new MiniWidget(), true, 401, 217);
        assertEquals("08:00~09:00", shown(large, R.id.past_range));
        assertEquals(View.VISIBLE, large.findViewById(R.id.past_time).getVisibility());
    }

    @Test
    public void 목록_위젯은_키우면_다섯_곳까지_보여주고_넓으면_머문_시간을_붙인다() {
        assertEquals(3, rows(render(new ListWidget(), true, 188, 217)));
        assertEquals(2, rows(render(new ListWidget(), false, 188, 217)));
        assertEquals(5, rows(render(new ListWidget(), true, 188, 338)));

        View large = render(new ListWidget(), true, 401, 338);
        assertEquals(5, rows(large));
        assertEquals("1시간 0분째", shown(large, R.id.now_duration_end));
        assertNull(shown(large, R.id.now_duration));
        assertEquals("1시간 0분", shown(large, R.id.past_duration));
    }

    @Test
    public void 이어진_위젯은_세로로_키우면_그_전_장소까지_잇는다() {
        assertNull(render(new LinkWidget(), true, 401, 217).findViewById(R.id.older_name));
        assertEquals("집", shown(render(new LinkWidget(), true, 401, 338), R.id.older_name));
    }

    @Test
    public void 글자를_크게_쓰면_더_커야_모양이_바뀐다() {
        app.getResources().getConfiguration().fontScale = 1.5f;
        assertEquals(3, rows(render(new ListWidget(), true, 188, 338)));
    }

    @Test
    public void 놓인_위젯의_크기를_읽어_모양을_고른다() {
        saveTwoPlaces();
        AppWidgetManager manager = AppWidgetManager.getInstance(app);
        int id = shadowOf(manager).createWidget(MiniWidget.class, R.layout.widget_mini);
        Bundle options = new Bundle();
        options.putParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES,
                new ArrayList<>(Collections.singletonList(new SizeF(401, 217))));
        manager.updateAppWidgetOptions(id, options);
        refreshAndWait();
        assertEquals("29분", shown(shadowOf(manager).getViewFor(id), R.id.past_duration));
    }

    @Test
    public void 작은_위젯은_누를_때마다_이전_장소와_지금_장소가_바뀐다() {
        saveTwoPlaces();
        View view = place(MiniWidget.class, R.layout.widget_mini);
        assertNull(shown(view, R.id.caption));
        press(view);
        assertEquals("이전 장소", shown(view, R.id.caption));
        assertEquals("29분", shown(view, R.id.duration));
        press(view);
        assertNull(shown(view, R.id.caption));
    }

    // Robolectric은 매니페스트의 필터에 없는 동작을 수신기에 전달하지 않아 직접 넘긴다
    private void press(View view) {
        view.findViewById(android.R.id.background).performClick();
        shadowOf(Looper.getMainLooper()).idle();
        List<Intent> sent = shadowOf(app).getBroadcastIntents();
        new MiniWidget().onReceive(app, sent.get(sent.size() - 1));
        refreshAndWait();
        shadowOf(Looper.getMainLooper()).idle();
    }
}
