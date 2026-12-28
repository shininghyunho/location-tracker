package com.choi.locationtracker;

import android.content.Context;
import android.content.SharedPreferences;

// 사용자가 수집을 켰는지 여부. 프로세스가 죽거나 재부팅해도 남아서 다시 켤지 판단하는 기준이 된다.
final class CollectorState {

    private static final String PREFS = "collector";
    private static final String KEY_ENABLED = "enabled";

    private CollectorState() {}

    static boolean isEnabled(Context context) {
        SharedPreferences prefs = prefs(context);
        // 업데이트 후 처음 읽을 때 한 번만 이전 SDK의 켜짐 상태를 이어받는다
        if (!prefs.contains(KEY_ENABLED)) setEnabled(context, LegacyCollector.wasEnabled(context));
        return prefs.getBoolean(KEY_ENABLED, false);
    }

    static void setEnabled(Context context, boolean enabled) {
        prefs(context).edit().putBoolean(KEY_ENABLED, enabled).commit();
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
