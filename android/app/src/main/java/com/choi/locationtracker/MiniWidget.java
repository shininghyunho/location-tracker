package com.choi.locationtracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

// 2×1칸. 지금 장소를 보여주고, 누르면 이전 장소로 바뀐다. 다시 누르면 돌아온다.
// 가로로 키우면 한 줄로 펼치고, 세로로 키우면 이전 장소도 함께 보여준다
public class MiniWidget extends PlaceWidget {

    static final String ACTION_TOGGLE = "com.choi.locationtracker.widget.TOGGLE";
    // 위젯마다 이전 장소를 보여주는 중인지. 키는 위젯 id
    private static final String PREFS = "mini_widget";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!ACTION_TOGGLE.equals(intent.getAction())) {
            super.onReceive(context, intent);
            return;
        }
        String key = String.valueOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0));
        SharedPreferences prefs = prefs(context);
        prefs.edit().putBoolean(key, !prefs.getBoolean(key, false)).apply();
        refreshFromBroadcast(context);
    }

    @Override
    public void onDeleted(Context context, int[] widgetIds) {
        SharedPreferences.Editor editor = prefs(context).edit();
        for (int id : widgetIds) editor.remove(String.valueOf(id));
        editor.apply();
    }

    @Override
    RemoteViews render(Context context, WidgetText text, int widgetId, Size size) {
        if (size.height >= 130) return renderTall(context, text, size.wide(), size.wide() && size.height >= 180);
        boolean wide = size.wide();
        RemoteViews views = new RemoteViews(context.getPackageName(),
                wide ? R.layout.widget_mini_wide : R.layout.widget_mini);
        if (prefs(context).getBoolean(String.valueOf(widgetId), false)) {
            WidgetText.Past past = text.past.isEmpty() ? null : text.past.get(0);
            setTextOrHide(views, R.id.caption, context.getString(R.string.widget_past_place));
            views.setTextViewText(R.id.name, past == null ? context.getString(R.string.widget_no_record) : past.name);
            setTextOrHide(views, R.id.duration, past == null ? null : past.duration);
        } else {
            setTextOrHide(views, R.id.caption, wide && text.checked == null
                    ? context.getString(R.string.widget_now_place) : text.checked);
            views.setTextViewText(R.id.name, text.name);
            setTextOrHide(views, R.id.duration, text.duration);
        }
        Intent toggle = new Intent(context, MiniWidget.class).setAction(ACTION_TOGGLE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        // 요청 번호를 위젯 id로 나눠야 여러 개를 놓았을 때 누른 위젯만 바뀐다
        views.setOnClickPendingIntent(android.R.id.background, PendingIntent.getBroadcast(context, widgetId,
                toggle, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return views;
    }

    // 두 장소가 다 보이므로 눌러서 바꿀 것이 없다. 다른 위젯처럼 앱을 연다
    private static RemoteViews renderTall(Context context, WidgetText text, boolean wide, boolean large) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_mini_tall);
        WidgetText.Past past = text.past.isEmpty() ? null : text.past.get(0);
        views.setTextViewText(R.id.now_name, text.name);
        setTextOrHide(views, R.id.now_duration, text.duration);
        setTextOrHide(views, R.id.now_checked, text.checked);
        views.setTextViewText(R.id.past_caption, context.getString(R.string.widget_past_place));
        views.setTextViewText(R.id.past_name, past == null ? context.getString(R.string.widget_no_record) : past.name);
        views.setTextViewText(R.id.past_range, past == null ? null : past.range);
        views.setTextViewText(R.id.past_duration, past == null ? null : past.duration);
        views.setViewVisibility(R.id.past_time, wide && past != null ? View.VISIBLE : View.GONE);
        views.setTextViewTextSize(R.id.now_name, TypedValue.COMPLEX_UNIT_SP, large ? 27 : 20);
        views.setTextViewTextSize(R.id.now_duration, TypedValue.COMPLEX_UNIT_SP, large ? 19 : 15);
        openAppOnClick(context, views);
        return views;
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
