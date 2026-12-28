package com.choi.locationtracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// 재부팅하거나 앱을 업데이트하면 서비스가 내려간다. 수집을 켜 둔 상태였으면 다시 시작한다.
public class CollectorRestartReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            LocationCollectorService.startFromBackground(context);
        }
    }
}
