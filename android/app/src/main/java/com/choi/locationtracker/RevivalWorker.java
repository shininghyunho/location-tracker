package com.choi.locationtracker;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

// 상시 포그라운드로도 못 막는 종료(제조사 절전 등) 대비. WorkManager가 프로세스가 죽어 있어도
// 15분 주기로 이 잡을 깨우고, 수집이 켜진 상태면 서비스를 다시 시작한다. 이미 실행 중이어도 무해하다.
public class RevivalWorker extends Worker {

    public RevivalWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        LocationCollectorService.startFromBackground(getApplicationContext());
        return Result.success();
    }
}
