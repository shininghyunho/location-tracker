package com.choi.locationtracker;

import java.util.TimeZone;

// 기록을 남긴 곳의 시간대. UTC와의 차이(offset)를 밀리초로 다룬다. src/lib/localTime.ts와 같은 규칙이다(ADR-027)
final class LocalTime {

    private LocalTime() {}

    // 그 시각에 폰의 시간대가 UTC와 얼마나 차이 나는지
    static int phoneOffset(long time) {
        return TimeZone.getDefault().getOffset(time);
    }

    // '+09:00' 형식의 글자를 밀리초로 바꾼다
    static int parseOffset(String text) {
        return TimeZone.getTimeZone("GMT" + text).getRawOffset();
    }

    // 한 장소에서는 시간대가 바뀌지 않는다. 서머타임이 아닌데 다르면 기준 시각(reference)의 시간대로 맞춘다
    static int matchOffset(long time, int offset, long reference, int referenceOffset) {
        boolean daylightSaving = offset == phoneOffset(time) && referenceOffset == phoneOffset(reference);
        return daylightSaving ? offset : referenceOffset;
    }
}
