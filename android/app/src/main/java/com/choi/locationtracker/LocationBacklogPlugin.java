package com.choi.locationtracker;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.List;

// 네이티브에 쌓인 위치를 묶음으로 읽고 지운다. 한 번에 전부 올리면 십만 건대에서 메모리가 부족해진다(ADR-012).
// source: "collector" = 현재 수집기, "legacy" = v0.14.1까지 쓰던 SDK가 남긴 기록
@CapacitorPlugin(name = "LocationBacklog")
public class LocationBacklogPlugin extends Plugin {

    // afterId보다 뒤의 기록을 id 순으로 최대 limit개. lastId는 다음 묶음의 시작점이다
    @PluginMethod
    public void read(PluginCall call) {
        long afterId = call.getLong("afterId", 0L);
        int limit = call.getInt("limit", 900);
        try {
            List<JSObject> records;
            long lastId = afterId;
            if (isLegacy(call)) {
                LegacyCollector.Page page = LegacyCollector.read(getContext(), afterId, limit);
                records = page.records;
                lastId = page.lastId;
            } else {
                records = LocationStore.get(getContext()).read(afterId, limit);
                if (!records.isEmpty()) lastId = records.get(records.size() - 1).getLong("id");
            }
            JSObject result = new JSObject();
            result.put("records", new JSArray(records));
            result.put("lastId", lastId);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(AppLanguage.localized(getContext()).getString(R.string.error_backlog_read, e.getMessage()), e);
        }
    }

    // 실제로 옮긴 id만 지운다
    @PluginMethod
    public void remove(PluginCall call) {
        JSArray array = call.getArray("ids");
        if (array == null) {
            call.reject("ids가 필요합니다");
            return;
        }
        try {
            List<Long> ids = toLongs(array);
            if (isLegacy(call)) {
                LegacyCollector.remove(getContext(), ids);
            } else {
                LocationStore.get(getContext()).remove(ids);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject(AppLanguage.localized(getContext()).getString(R.string.error_backlog_remove, e.getMessage()), e);
        }
    }

    private static boolean isLegacy(PluginCall call) {
        return "legacy".equals(call.getString("source"));
    }

    private static List<Long> toLongs(JSArray array) throws JSONException {
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < array.length(); i++) ids.add(array.getLong(i));
        return ids;
    }
}
