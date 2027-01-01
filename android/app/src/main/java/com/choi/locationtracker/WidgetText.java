package com.choi.locationtracker;

import android.content.Context;
import android.content.res.Resources;

import com.choi.locationtracker.PlaceTimeline.Stay;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.SimpleTimeZone;

// 위젯에 쓰는 글자. 시간 표기는 앱(src/i18n의 date.duration)과 같다
final class WidgetText {

    // 1분마다 수집하고, 멈춰도 15분마다 되살린다(RevivalWorker). 그보다 오래됐으면 새 위치가 없는 것으로 본다
    static final long STALE_MS = 16 * 60_000L;

    static final class Past {
        final String name;
        final String range; // 시작~끝 시각
        final String duration;

        private Past(Resources res, Stay s, long now) {
            name = nameOf(res, s);
            boolean sameDay = day(s.start, s.startOffset).equals(day(s.end, s.endOffset));
            range = time(res, s.start, s.startOffset, now) + "~"
                    + (sameDay ? clock(s.end, s.endOffset) : time(res, s.end, s.endOffset, now));
            duration = duration(res, s.end - s.start);
        }
    }

    final String name; // 지금 장소, '이동 중', '기록 없음'
    final String duration; // 머문(이동한) 시간. 기록이 없으면 빈 글자
    final String checked; // 새 위치가 없을 때 마지막으로 확인한 시각. 정상이면 null
    final List<Past> past = new ArrayList<>(); // 최신순

    WidgetText(Context context, PlaceTimeline t, boolean collecting, long now) {
        Resources res = AppLanguage.localized(context).getResources();
        boolean stale = t.checkedAt != -1 && (!collecting || now - t.checkedAt > STALE_MS);
        checked = stale ? res.getString(R.string.widget_checked,
                time(res, t.checkedAt, LocalTime.phoneOffset(t.checkedAt), now)) : null;
        if (t.current != null) {
            name = nameOf(res, t.current);
            duration = lasting(res, t.current.end - t.current.start, stale);
        } else if (t.checkedAt != -1) {
            name = res.getString(R.string.widget_moving);
            duration = lasting(res, t.checkedAt - t.movingSince, stale);
        } else {
            name = res.getString(R.string.widget_no_record);
            duration = "";
        }
        for (int i = t.past.size() - 1; i >= 0; i--) past.add(new Past(res, t.past.get(i), now));
    }

    private static String nameOf(Resources res, Stay s) {
        return s.label == null ? res.getString(R.string.widget_unnamed) : s.label;
    }

    // 새 위치가 없으면 지금도 머무는지 알 수 없으므로 '째'를 붙이지 않는다
    private static String lasting(Resources res, long ms, boolean stale) {
        String duration = duration(res, ms);
        return stale ? duration : res.getString(R.string.widget_lasting, duration);
    }

    private static String duration(Resources res, long ms) {
        long min = Math.round(ms / 60_000.0);
        // 숫자를 %d로 넘기면 아랍어 폰에서 아랍 숫자로 바뀌므로 글자로 넘긴다
        if (min < 60) return res.getString(R.string.widget_duration_minutes, String.valueOf(min));
        return min % 60 == 0
                ? res.getString(R.string.widget_duration_whole_hours, String.valueOf(min / 60))
                : res.getString(R.string.widget_duration_hours,
                        String.valueOf(min / 60), String.valueOf(min % 60));
    }

    // 오늘이 아니면 앞에 날짜를 붙인다: '어제 23:10', '12/27 23:10'.
    // 기록의 날짜와 시각은 기록을 남긴 곳의 시간대로, 오늘은 폰의 시간대로 본다
    private static String time(Resources res, long time, int offset, long now) {
        String clock = clock(time, offset);
        String day = day(time, offset);
        if (day.equals(day(now, LocalTime.phoneOffset(now)))) return clock;
        Calendar yesterday = Calendar.getInstance();
        yesterday.setTimeInMillis(now);
        yesterday.add(Calendar.DATE, -1);
        long before = yesterday.getTimeInMillis();
        return day.equals(day(before, LocalTime.phoneOffset(before)))
                ? res.getString(R.string.widget_yesterday, clock)
                : format(res.getString(R.string.widget_date), time, offset) + " " + clock;
    }

    private static String clock(long time, int offset) {
        return format("HH:mm", time, offset);
    }

    private static String day(long time, int offset) {
        return format("yyyyMMdd", time, offset);
    }

    private static String format(String pattern, long time, int offset) {
        SimpleDateFormat format = new SimpleDateFormat(pattern, Locale.ROOT);
        format.setTimeZone(new SimpleTimeZone(offset, "local"));
        return format.format(new Date(time));
    }
}
