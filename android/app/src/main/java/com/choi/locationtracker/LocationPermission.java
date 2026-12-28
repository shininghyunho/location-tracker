package com.choi.locationtracker;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

final class LocationPermission {

    private LocationPermission() {}

    // '앱 사용 중에만 허용' 이상
    static boolean hasForeground(Context context) {
        return granted(context, Manifest.permission.ACCESS_FINE_LOCATION)
                || granted(context, Manifest.permission.ACCESS_COARSE_LOCATION);
    }

    // '항상 허용'. Android 9 이하는 둘을 구분하지 않는다
    static boolean hasBackground(Context context) {
        return hasForeground(context)
                && (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                || granted(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION));
    }

    private static boolean granted(Context context, String permission) {
        return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED;
    }
}
