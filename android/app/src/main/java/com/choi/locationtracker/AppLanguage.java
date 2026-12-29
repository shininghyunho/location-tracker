package com.choi.locationtracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;
import java.util.Objects;

// 앱의 언어 설정(src/i18n)을 받아, 화면 없이 그리는 위젯과 알림에도 같은 언어를 쓴다(ADR-026).
// 고른 언어가 없으면 폰의 언어를 따르고, 지원하지 않는 언어면 values의 영어가 나온다
@CapacitorPlugin(name = "AppLanguage")
public class AppLanguage extends Plugin {

    private static final String PREFS = "app_language";
    private static final String KEY = "language";

    // language가 없으면 폰의 언어를 따른다. 위젯은 앱에서 나갈 때 다시 그린다(CollectorPlugin)
    @PluginMethod
    public void set(PluginCall call) {
        String language = call.getString("language");
        if (!Objects.equals(language, get(getContext()))) {
            save(getContext(), language);
            LocationCollectorService.startFromApp(getContext()); // 떠 있는 알림의 글자를 바꾼다
        }
        call.resolve();
    }

    static void save(Context context, String language) {
        prefs(context).edit().putString(KEY, language).apply();
    }

    private static String get(Context context) {
        return prefs(context).getString(KEY, null);
    }

    // 고른 언어의 문구를 읽는 Context
    static Context localized(Context context) {
        String language = get(context);
        if (language == null) return context;
        Configuration config = new Configuration(context.getResources().getConfiguration());
        config.setLocale(Locale.forLanguageTag(language));
        return context.createConfigurationContext(config);
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
