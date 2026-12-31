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

    private static boolean hasUpdatePlugin() {
        try {
            Class.forName("com.choi.locationtracker.AppUpdatePlugin");
            return true;
        } catch (ClassNotFoundException e) {
            return false;
        }
    }
}
