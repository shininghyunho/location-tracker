package com.choi.locationtracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;

import androidx.test.core.app.ApplicationProvider;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class DistributionTest {

    @Test
    public void 스토어용_앱의_패키지_이름() {
        Context context = ApplicationProvider.getApplicationContext();
        assertEquals("com.shininghyunho.locationtracker", context.getPackageName());
    }

    @Test
    public void 스토어용_앱에는_앱_내_업데이트가_없다() throws Exception {
        Context context = ApplicationProvider.getApplicationContext();
        String[] permissions = context.getPackageManager()
                .getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions;
        assertFalse(Arrays.asList(permissions).contains(Manifest.permission.REQUEST_INSTALL_PACKAGES));
        assertFalse(hasUpdatePlugin());
    }

    @Test
    public void 스토어용_앱_권한은_신고한_목록과_같다() throws Exception {
        // 데이터 보안·광고 ID 신고(docs/06)와 병합 매니페스트가 어긋나지 않게,
        // 라이브러리가 권한을 몰래 더하면 여기서 실패한다. 권한을 바꿀 때는
        // docs/06 신고 내용도 함께 고쳐야 한다
        Context context = ApplicationProvider.getApplicationContext();
        String[] permissions = context.getPackageManager()
                .getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions;
        Set<String> expected = new HashSet<>(Arrays.asList(
                Manifest.permission.INTERNET,
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_BACKGROUND_LOCATION,
                Manifest.permission.FOREGROUND_SERVICE,
                Manifest.permission.FOREGROUND_SERVICE_LOCATION,
                Manifest.permission.POST_NOTIFICATIONS,
                Manifest.permission.RECEIVE_BOOT_COMPLETED,
                Manifest.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                // WorkManager가 더하는 권한
                Manifest.permission.WAKE_LOCK,
                Manifest.permission.ACCESS_NETWORK_STATE,
                // androidx가 동적 리시버 보호용으로 더하는 앱 전용 서명 권한
                "com.shininghyunho.locationtracker.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"));
        Set<String> actual = new HashSet<>(Arrays.asList(permissions));
        assertEquals("신고 목록과 실제 권한이 다르다. 실제: " + actual, expected, actual);
    }

    private static boolean hasUpdatePlugin() {
        try {
            Class.forName("com.choi.locationtracker.AppUpdatePlugin");
            return true;
        } catch (ClassNotFoundException e) {
            return false;
        }
    }
}
