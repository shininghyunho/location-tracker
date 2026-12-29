package com.choi.locationtracker;

import android.content.Context;
import android.widget.RemoteViews;

// 4×2칸. 위에 이전 장소, 아래에 지금 장소를 놓고 세로선으로 잇는다. 세로로 키우면 그 전 장소까지 세 곳을 잇는다
public class LinkWidget extends PlaceWidget {

    @Override
    RemoteViews render(Context context, WidgetText text, int widgetId, Size size) {
        boolean tall = size.height >= 230 && text.past.size() > 1;
        RemoteViews views = new RemoteViews(context.getPackageName(),
                tall ? R.layout.widget_link_tall : R.layout.widget_link);
        if (tall) {
            WidgetText.Past older = text.past.get(1);
            views.setTextViewText(R.id.older_name, older.name);
            views.setTextViewText(R.id.older_range, older.range);
            views.setTextViewText(R.id.older_duration, older.duration);
        }
        WidgetText.Past past = text.past.isEmpty() ? null : text.past.get(0);
        views.setTextViewText(R.id.past_name, past == null ? context.getString(R.string.widget_no_past) : past.name);
        setTextOrHide(views, R.id.past_range, past == null ? null : past.range);
        setTextOrHide(views, R.id.past_duration, past == null ? null : past.duration);
        views.setTextViewText(R.id.now_name, text.name);
        // 비어 있어도 줄은 남긴다. 숨기면 지금 장소가 내려와 왼쪽 점과 높이가 어긋난다
        views.setTextViewText(R.id.now_duration, text.duration);
        setTextOrHide(views, R.id.now_checked, text.checked);
        openAppOnClick(context, views);
        return views;
    }
}
