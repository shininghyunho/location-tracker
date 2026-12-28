package com.choi.locationtracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

// 화면(JS)에서 수집을 켜고 끄고, 위치 권한을 확인·요청하는 통로
@CapacitorPlugin(name = "Collector", permissions = {
        @Permission(alias = CollectorPlugin.LOCATION, strings = {
                Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}),
        @Permission(alias = CollectorPlugin.BACKGROUND, strings = {
                Manifest.permission.ACCESS_BACKGROUND_LOCATION}),
})
public class CollectorPlugin extends Plugin {

    static final String LOCATION = "location";
    static final String BACKGROUND = "background";
    private static final long CURRENT_LOCATION_TIMEOUT_MS = 30_000;

    private final Runnable savedListener = () -> notifyListeners("saved", new JSObject());

    @Override
    public void load() {
        LocationCollectorService.onSaved = savedListener;
    }

    @Override
    protected void handleOnDestroy() {
        if (LocationCollectorService.onSaved == savedListener) LocationCollectorService.onSaved = null;
    }

    // 앱을 열거나 설정에서 돌아올 때. 멈춰 있던 수집을 바로 되살리고, 바뀐 권한을 화면에 알린다
    @Override
    protected void handleOnResume() {
        LocationCollectorService.startFromApp(getContext());
        notifyListeners("statusChange", status());
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!LocationPermission.hasForeground(getContext())) {
            call.reject("위치 권한이 없습니다");
            return;
        }
        CollectorState.setEnabled(getContext(), true);
        LocationCollectorService.startFromApp(getContext());
        call.resolve(status());
    }

    @PluginMethod
    public void stop(PluginCall call) {
        CollectorState.setEnabled(getContext(), false);
        LocationCollectorService.stop(getContext());
        call.resolve(status());
    }

    // Android는 '앱 사용 중 허용'을 먼저 받은 뒤에만 '항상 허용'을 물을 수 있어 두 번에 나눠 요청한다
    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (LocationPermission.hasForeground(getContext())) {
            requestBackground(call);
        } else {
            requestPermissionForAlias(LOCATION, call, "onLocationPermission");
        }
    }

    @PermissionCallback
    private void onLocationPermission(PluginCall call) {
        if (LocationPermission.hasForeground(getContext())) {
            requestBackground(call);
        } else {
            call.resolve(status());
        }
    }

    private void requestBackground(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || LocationPermission.hasBackground(getContext())) {
            call.resolve(status());
        } else {
            requestPermissionForAlias(BACKGROUND, call, "onBackgroundPermission");
        }
    }

    @PermissionCallback
    private void onBackgroundPermission(PluginCall call) {
        call.resolve(status());
    }

    // '내 위치' 버튼용 1회 조회. 기록으로 저장하지 않는다
    @PluginMethod
    public void getCurrentPosition(PluginCall call) {
        if (LocationPermission.hasForeground(getContext())) {
            resolveCurrentPosition(call);
        } else {
            requestPermissionForAlias(LOCATION, call, "onCurrentPositionPermission");
        }
    }

    @PermissionCallback
    private void onCurrentPositionPermission(PluginCall call) {
        if (LocationPermission.hasForeground(getContext())) {
            resolveCurrentPosition(call);
        } else {
            call.reject("위치 권한이 없습니다");
        }
    }

    @SuppressLint("MissingPermission") // 부르는 쪽에서 권한을 확인한다
    private void resolveCurrentPosition(PluginCall call) {
        CurrentLocationRequest request = new CurrentLocationRequest.Builder()
                .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
                .setDurationMillis(CURRENT_LOCATION_TIMEOUT_MS)
                .build();
        LocationServices.getFusedLocationProviderClient(getContext())
                .getCurrentLocation(request, null)
                .addOnSuccessListener(location -> {
                    if (location == null) {
                        call.reject("현재 위치를 찾지 못했습니다");
                        return;
                    }
                    JSObject result = new JSObject();
                    result.put("lat", location.getLatitude());
                    result.put("lng", location.getLongitude());
                    call.resolve(result);
                })
                .addOnFailureListener(e -> call.reject("현재 위치 조회 실패: " + e.getMessage(), e));
    }

    private JSObject status() {
        JSObject status = new JSObject();
        status.put("enabled", CollectorState.isEnabled(getContext()));
        status.put("permission", permission());
        return status;
    }

    private String permission() {
        if (LocationPermission.hasBackground(getContext())) return "always";
        if (LocationPermission.hasForeground(getContext())) return "whenInUse";
        // PROMPT = 아직 한 번도 묻지 않음
        return getPermissionState(LOCATION) == PermissionState.PROMPT ? "notDetermined" : "denied";
    }
}
