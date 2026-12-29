package com.choi.locationtracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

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

    // 앱에서 장소 이름을 바꾸거나 기록을 지우고 홈 화면으로 나갈 때 위젯에 반영한다
    @Override
    protected void handleOnPause() {
        PlaceWidget.refreshInBackground(getContext(), () -> {});
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!LocationPermission.hasForeground(getContext())) {
            call.reject(text(R.string.error_location_permission));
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

    // 배터리 최적화 대상이면 Android 12+가 백그라운드에서 포그라운드 서비스 시작을 막아, 프로세스가
    // 죽은 뒤 RevivalWorker가 수집 서비스를 되살리지 못한다. 최적화 제외 앱은 이 제약의 공식 예외다.
    // 이유를 설명하는 화면(BatterySheet) 뒤에만 부른다. 결과는 handleOnResume이 화면에 알린다
    @SuppressLint("BatteryLife") // 끊김 없는 위치 기록이 핵심 기능이라 직접 요청한다
    @PluginMethod
    public void requestBatteryExemption(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject(text(R.string.error_battery_settings), e);
        }
    }

    private boolean isBatteryExempt() {
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        return pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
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
            call.reject(text(R.string.error_location_permission));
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
                        call.reject(text(R.string.error_position_not_found));
                        return;
                    }
                    JSObject result = new JSObject();
                    result.put("lat", location.getLatitude());
                    result.put("lng", location.getLongitude());
                    call.resolve(result);
                })
                .addOnFailureListener(e -> call.reject(text(R.string.error_position_failed, e.getMessage()), e));
    }

    // 오류 문구는 화면에 그대로 나오므로 앱의 언어로 쓴다
    private String text(int id, Object... args) {
        return AppLanguage.localized(getContext()).getString(id, args);
    }

    private JSObject status() {
        JSObject status = new JSObject();
        status.put("enabled", CollectorState.isEnabled(getContext()));
        status.put("permission", permission());
        status.put("batteryExempt", isBatteryExempt());
        return status;
    }

    private String permission() {
        if (LocationPermission.hasBackground(getContext())) return "always";
        if (LocationPermission.hasForeground(getContext())) return "whenInUse";
        // PROMPT = 아직 한 번도 묻지 않음
        return getPermissionState(LOCATION) == PermissionState.PROMPT ? "notDetermined" : "denied";
    }
}
