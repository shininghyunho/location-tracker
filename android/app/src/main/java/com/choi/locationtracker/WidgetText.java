package com.choi.locationtracker;

import com.choi.locationtracker.PlaceTimeline.Stay;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

// 위젯에 쓰는 글자. 시간 표기는 앱(src/lib/date.ts의 fmtDuration)과 같다
final class WidgetText {

    // 1분마다 수집하고, 멈춰도 15분마다 되살린다(RevivalWorker). 그보다 오래됐으면 새 위치가 없는 것으로 본다
    static final long STALE_MS = 16 * 60_000L;

    static final class Past {
        final String name;
        final String range; // 시작~끝 시각
        final String duration;

        private Past(Stay s, long now) {
            name = nameOf(s);
            range = time(s.start, now) + "~" + (sameDay(s.start, s.end) ? clock(s.end) : time(s.end, now));
            duration = duration(s.end - s.start);
        }
    }

    final String name; // 지금 장소, '이동 중', '기록 없음'
    final String duration; // 머문(이동한) 시간. 기록이 없으면 빈 글자
    final String checked; // 새 위치가 없을 때 마지막으로 확인한 시각. 정상이면 null
    final List<Past> past = new ArrayList<>(); // 최신순

    WidgetText(PlaceTimeline t, boolean collecting, long now) {
        boolean stale = t.checkedAt != -1 && (!collecting || now - t.checkedAt > STALE_MS);
        checked = stale ? time(t.checkedAt, now) + " 확인" : null;
        String suffix = stale ? "" : "째";
        if (t.current != null) {
            name = nameOf(t.current);
            duration = duration(t.current.end - t.current.start) + suffix;
        } else if (t.checkedAt != -1) {
            name = "이동 중";
            duration = duration(t.checkedAt - t.movingSince) + suffix;
        } else {
            name = "기록 없음";
            duration = "";
        }
        for (int i = t.past.size() - 1; i >= 0; i--) past.add(new Past(t.past.get(i), now));
    }

    private static String nameOf(Stay s) {
        return s.label == null ? "이름 없는 장소" : s.label;
    }

    static String duration(long ms) {
        long min = Math.round(ms / 60_000.0);
        return min >= 60 ? min / 60 + "시간 " + min % 60 + "분" : min + "분";
    }

    // 오늘이 아니면 앞에 날짜를 붙인다: '어제 23:10', '12/27 23:10'
    private static String time(long time, long now) {
        if (sameDay(time, now)) return clock(time);
        Calendar yesterday = Calendar.getInstance();
        yesterday.setTimeInMillis(now);
        yesterday.add(Calendar.DATE, -1);
        return (sameDay(time, yesterday.getTimeInMillis()) ? "어제 " : format("M/d ", time)) + clock(time);
    }

    private static String clock(long time) {
        return format("HH:mm", time);
    }

    private static boolean sameDay(long a, long b) {
        return format("yyyyMMdd", a).equals(format("yyyyMMdd", b));
    }

    private static String format(String pattern, long time) {
        return new SimpleDateFormat(pattern, Locale.KOREA).format(new Date(time));
    }
}
