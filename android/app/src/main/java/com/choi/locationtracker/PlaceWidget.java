package com.choi.locationtracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// 홈 화면 위젯 3종의 공통 부분(ADR-024). 종류마다 화면만 다르고, 내용과 갱신 시점은 같다.
// 갱신: 새 위치 저장(LocationCollectorService), 앱에서 나갈 때(CollectorPlugin), 15분마다(RevivalWorker),
// 위젯을 놓거나 크기를 바꿨을 때, 재부팅·앱 업데이트 뒤(OS가 부른다)
abstract class PlaceWidget extends AppWidgetProvider {

    private static final String TAG = "PlaceWidget";
    // 지금 장소가 저장된 체류일 때도 이전 장소 네 곳이 남는 수
    private static final int PAST_LIMIT = 5;
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    // 위젯의 실제 크기(dp). 한 칸의 크기가 폰마다 달라서 칸 수가 아니라 길이로 모양을 고른다
    static final class Size {
        final float width;
        final float height;

        // 글자를 크게 쓰는 폰에서는 같은 자리에 덜 들어가므로 그만큼 작은 위젯으로 본다
        Size(Context context, float width, float height) {
            float fontScale = Math.max(1, context.getResources().getConfiguration().fontScale);
            this.width = width / fontScale;
            this.height = height / fontScale;
        }

        // 네 칸(폰에 따라 세 칸) 폭
        boolean wide() {
            return width >= 250;
        }
    }

    abstract RemoteViews render(Context context, WidgetText text, int widgetId, Size size);

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        refreshFromBroadcast(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int widgetId, Bundle options) {
        refreshFromBroadcast(context);
    }

    // 방송을 받은 뒤 작업이 끝날 때까지 OS가 프로세스를 정리하지 않게 한다
    final void refreshFromBroadcast(Context context) {
        PendingResult pending = goAsync();
        refreshInBackground(context, () -> {
            if (pending != null) pending.finish();
        });
    }

    // DB를 읽으므로 화면을 그리는 스레드에서는 이 메서드를 쓴다
    static void refreshInBackground(Context context, Runnable done) {
        Context app = context.getApplicationContext();
        EXECUTOR.execute(() -> {
            try {
                refresh(app);
            } finally {
                done.run();
            }
        });
    }

    // 놓인 위젯을 모두 다시 그린다. 위젯이 없으면 DB도 읽지 않는다
    static synchronized void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return; // 위젯을 지원하지 않는 기기
        try {
            WidgetText text = null;
            Context localized = AppLanguage.localized(context);
            for (PlaceWidget widget : new PlaceWidget[]{new LinkWidget(), new MiniWidget(), new ListWidget()}) {
                for (int id : manager.getAppWidgetIds(new ComponentName(context, widget.getClass()))) {
                    if (text == null) text = read(context);
                    manager.updateAppWidget(id, widget.renderForSizes(localized, text, id, manager.getAppWidgetOptions(id)));
                }
            }
        } catch (RuntimeException e) {
            // 앱이 DB를 쓰는 중이라 잠겨 있는 경우 등. 전에 그린 내용을 두고 다음 갱신 때 다시 읽는다
            Log.w(TAG, "위젯 갱신 실패", e);
        }
    }

    // 폰을 돌리거나 접으면 크기가 달라진다. 가능한 크기를 모두 그려 넘기면 홈 앱이 맞는 것을 고른다
    private RemoteViews renderForSizes(Context context, WidgetText text, int id, Bundle options) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            List<SizeF> sizes = options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (sizes != null && !sizes.isEmpty()) {
                Map<SizeF, RemoteViews> views = new HashMap<>();
                for (SizeF s : sizes) {
                    views.put(s, render(context, text, id, new Size(context, s.getWidth(), s.getHeight())));
                }
                return new RemoteViews(views);
            }
        }
        // 세로 화면은 최소 폭과 최대 높이, 가로 화면은 최대 폭과 최소 높이다. 값이 없으면 0이라 처음 모양이 된다
        Size portrait = new Size(context, options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT));
        Size landscape = new Size(context, options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH),
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT));
        return new RemoteViews(render(context, text, id, landscape), render(context, text, id, portrait));
    }

    private static WidgetText read(Context context) {
        try (AppDatabase db = AppDatabase.open(context)) {
            return new WidgetText(context, PlaceTimeline.load(db, LocationStore.get(context), PAST_LIMIT),
                    CollectorState.isEnabled(context), System.currentTimeMillis());
        }
    }

    static void setTextOrHide(RemoteViews views, int id, String text) {
        views.setTextViewText(id, text);
        views.setViewVisibility(id, text == null || text.isEmpty() ? View.GONE : View.VISIBLE);
    }

    static void openAppOnClick(Context context, RemoteViews views) {
        views.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(context, 0,
                new Intent(context, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
    }
}
