package com.choi.locationtracker;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.HandlerThread;
import android.os.IBinder;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

// 1분마다 위치를 받아 LocationStore에 저장한다. 정지 중에도 포그라운드 상태를 유지해 OS가
// 프로세스를 정리하는 것을 막고(ADR-009), 그래도 죽으면 START_STICKY와 RevivalWorker가 되살린다.
public class LocationCollectorService extends Service {

    private static final String TAG = "LocationCollector";
    private static final String CHANNEL_ID = "location_collector";
    private static final int NOTIFICATION_ID = 1001;
    static final long INTERVAL_MS = 60_000;

    // 저장 직후 화면에 알린다. 앱 화면이 없으면 null이다
    static volatile Runnable onSaved;

    private HandlerThread thread;
    private FusedLocationProviderClient client;

    private final LocationCallback callback = new LocationCallback() {
        @Override
        public void onLocationResult(@NonNull LocationResult result) {
            save(result);
        }
    };

    // 앱 화면이 떠 있을 때. '앱 사용 중에만 허용'이어도 시작할 수 있다
    static void startFromApp(Context context) {
        if (CollectorState.isEnabled(context) && LocationPermission.hasForeground(context)) start(context);
    }

    // 재부팅·앱 업데이트·부활 잡. 화면이 없을 때 위치 서비스를 시작하려면 '항상 허용'이 필요하고,
    // 없는데 시작하면 startForeground가 거부되어 앱이 강제 종료되므로 미리 확인한다
    static void startFromBackground(Context context) {
        if (CollectorState.isEnabled(context) && LocationPermission.hasBackground(context)) start(context);
    }

    private static void start(Context context) {
        try {
            ContextCompat.startForegroundService(context, new Intent(context, LocationCollectorService.class));
        } catch (RuntimeException e) {
            // 배터리 최적화 대상이면 백그라운드 시작을 OS가 막는다. 다음 부활 잡이나 앱 실행 때 다시 시도한다
            Log.w(TAG, "서비스 시작 실패", e);
        }
    }

    static void stop(Context context) {
        context.stopService(new Intent(context, LocationCollectorService.class));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        thread = new HandlerThread(TAG);
        thread.start();
        client = LocationServices.getFusedLocationProviderClient(this);
    }

    // 이미 실행 중일 때 다시 불려도 된다. 같은 callback으로 요청하면 기존 요청이 교체되므로,
    // 부활 잡이 부를 때마다 멈춘 위치 요청도 함께 복구된다
    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            ServiceCompat.startForeground(this, NOTIFICATION_ID, buildNotification(),
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            if (!CollectorState.isEnabled(this)) {
                stopSelf();
                return START_NOT_STICKY;
            }
            requestUpdates();
            return START_STICKY;
        } catch (RuntimeException e) {
            // 그 사이 권한이 바뀐 경우 등. 켜짐 상태는 그대로 두어 조건이 갖춰지면 다시 시작한다
            Log.w(TAG, "수집 시작 실패", e);
            stopSelf();
            return START_NOT_STICKY;
        }
    }

    @SuppressLint("MissingPermission") // 권한이 없으면 onStartCommand가 SecurityException을 처리한다
    private void requestUpdates() {
        LocationRequest request = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, INTERVAL_MS).build();
        client.requestLocationUpdates(request, callback, thread.getLooper())
                .addOnFailureListener(e -> Log.w(TAG, "위치 요청 실패", e));
    }

    private void save(LocationResult result) {
        boolean saved = false;
        try {
            for (Location location : result.getLocations()) {
                saved |= LocationStore.get(this).insert(location);
            }
        } catch (RuntimeException e) {
            // 저장 공간 부족 등. 서비스는 유지해 다음 위치부터 다시 저장한다
            Log.e(TAG, "위치 저장 실패", e);
        }
        Runnable listener = onSaved;
        if (saved && listener != null) listener.run();
        if (saved) PlaceWidget.refresh(this);
    }

    private Notification buildNotification() {
        Context localized = AppLanguage.localized(this);
        // MIN: 무음, 알림함 최하단. 포그라운드 서비스라서 완전히 없앨 수는 없다
        NotificationManagerCompat manager = NotificationManagerCompat.from(this);
        manager.createNotificationChannel(
                new NotificationChannelCompat.Builder(CHANNEL_ID, NotificationManagerCompat.IMPORTANCE_MIN)
                        .setName(localized.getString(R.string.collector_channel))
                        .setShowBadge(false)
                        .build());
        // 이전 위치 SDK가 만든 채널
        manager.deleteNotificationChannel("bggeo");
        manager.deleteNotificationChannel(getPackageName() + "TSLocationManager");

        PendingIntent openApp = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_location)
                .setContentTitle(localized.getString(R.string.collector_title))
                .setContentText(localized.getString(R.string.collector_text))
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setOngoing(true)
                .setContentIntent(openApp)
                .build();
    }

    @Override
    public void onDestroy() {
        client.removeLocationUpdates(callback);
        thread.quitSafely();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
