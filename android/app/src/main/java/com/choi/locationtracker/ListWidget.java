package com.choi.locationtracker;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

// 2×2칸. 최근 세 곳을 최신순으로 보여준다. 가로로 키우면 머문 시간을 오른쪽에 붙이고, 세로로 키우면 다섯 곳까지 보여준다
public class ListWidget extends PlaceWidget {

    @Override
    RemoteViews render(Context context, WidgetText text, int widgetId, Size size) {
        boolean wide = size.wide();
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_list);
        // 레이아웃에 적힌 줄은 위젯 목록의 미리보기용이다
        views.removeAllViews(android.R.id.background);

        RemoteViews now = new RemoteViews(context.getPackageName(), R.layout.widget_list_now);
        now.setTextViewText(R.id.now_name, text.name);
        setTextOrHide(now, R.id.now_duration, wide ? null : text.duration);
        setTextOrHide(now, R.id.now_duration_end, wide ? text.duration : null);
        setTextOrHide(now, R.id.now_checked, wide && text.checked == null && !text.duration.isEmpty()
                ? context.getString(R.string.widget_now) : text.checked);
        views.addView(android.R.id.background, now);

        // 좁으면 확인 시각이 한 줄을 더 쓴다. 칸이 모자라서 이전 장소를 한 곳만 보여준다
        int limit = size.height >= 230 ? 4 : wide || text.checked == null ? 2 : 1;
        for (WidgetText.Past past : text.past.subList(0, Math.min(limit, text.past.size()))) {
            RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.widget_list_past);
            row.setTextViewText(R.id.past_name, past.name);
            row.setTextViewText(R.id.past_range, past.range);
            row.setTextViewText(R.id.past_duration, past.duration);
            row.setViewVisibility(R.id.past_duration, wide ? View.VISIBLE : View.GONE);
            views.addView(android.R.id.background, row);
        }
        openAppOnClick(context, views);
        return views;
    }
}
