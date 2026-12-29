package com.choi.locationtracker;

import android.os.Bundle;

import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.BridgeActivity;

import java.util.concurrent.TimeUnit;

public class MainActivity extends BridgeActivity {

    private static final String REVIVAL_WORK_NAME = "revival-worker";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CollectorPlugin.class); // super.onCreate가 브릿지를 만들기 전에 등록해야 한다
        registerPlugin(LocationBacklogPlugin.class);
        registerPlugin(AppLanguage.class);
        DistributionPlugins.register(this);
        super.onCreate(savedInstanceState);

        // 프로세스가 죽어도 OS에 영속되는 15분 주기 부활 잡. KEEP이라 이미 등록돼 있으면 그대로 둔다.
        PeriodicWorkRequest revival = new PeriodicWorkRequest.Builder(
                RevivalWorker.class, 15, TimeUnit.MINUTES).build();
        WorkManager.getInstance(getApplicationContext())
                .enqueueUniquePeriodicWork(REVIVAL_WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, revival);
    }
}
