package com.choi.locationtracker;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;

import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

// 릴리스 APK를 캐시 폴더에 받아 시스템 설치 화면을 연다. 설치 여부는 사용자가 그 화면에서 정하고,
// 서명 키가 지금 앱과 다르면 안드로이드가 설치를 거부한다.
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private File apkFile() {
        return new File(getContext().getCacheDir(), "update.apk");
    }

    // 설치를 마친 APK는 지운다. 설치 권한을 켜는 동안 앱이 재시작될 수 있어 아직 설치 전인 것은 남긴다
    @Override
    public void load() {
        File apk = apkFile();
        if (!apk.exists()) return;
        new Thread(() -> {
            try {
                PackageManager pm = getContext().getPackageManager();
                PackageInfo downloaded = pm.getPackageArchiveInfo(apk.getPath(), 0);
                PackageInfo installed = pm.getPackageInfo(getContext().getPackageName(), 0);
                if (downloaded == null || PackageInfoCompat.getLongVersionCode(downloaded)
                        <= PackageInfoCompat.getLongVersionCode(installed)) {
                    apk.delete();
                }
            } catch (PackageManager.NameNotFoundException e) {
                // 자기 자신의 패키지라 일어나지 않는다
            }
        }).start();
    }

    // 플러그인 메서드는 모두 한 스레드에서 돌아서, 여기서 받으면 그동안 위치 저장(SQLite)이 멈춘다
    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        String sha256 = call.getString("sha256");
        if (url == null || sha256 == null) {
            call.reject("url과 sha256이 필요합니다");
            return;
        }
        new Thread(() -> {
            try {
                File apk = apkFile();
                if (!apk.exists() || !sha256.equalsIgnoreCase(hash(apk))) {
                    // 받는 도중 끊긴 파일이 완성본으로 쓰이지 않게 임시 이름으로 받고, 검증 뒤에 바꾼다
                    File part = new File(getContext().getCacheDir(), "update.apk.part");
                    try {
                        fetch(url, part);
                        if (!sha256.equalsIgnoreCase(hash(part))) throw new IOException("SHA-256 불일치");
                        if (!part.renameTo(apk)) throw new IOException("파일 이름 변경 실패");
                    } finally {
                        part.delete();
                    }
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("업데이트 다운로드 실패: " + e.getMessage(), e);
            }
        }).start();
    }

    @PluginMethod
    public void install(PluginCall call) {
        try {
            Uri uri = FileProvider.getUriForFile(
                    getContext(), getContext().getPackageName() + ".fileprovider", apkFile());
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("설치 화면 열기 실패: " + e.getMessage(), e);
        }
    }

    private void fetch(String url, File dest) throws IOException {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setConnectTimeout(15_000);
        conn.setReadTimeout(30_000);
        try {
            int status = conn.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) throw new IOException("HTTP " + status);
            long total = conn.getContentLengthLong();
            long done = 0;
            int lastPercent = 0;
            byte[] buf = new byte[64 * 1024];
            try (InputStream in = conn.getInputStream(); OutputStream out = new FileOutputStream(dest)) {
                for (int n; (n = in.read(buf)) != -1; ) {
                    out.write(buf, 0, n);
                    done += n;
                    int percent = total > 0 ? (int) (done * 100 / total) : 0;
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        JSObject event = new JSObject();
                        event.put("percent", percent);
                        notifyListeners("progress", event);
                    }
                }
            }
        } finally {
            conn.disconnect();
        }
    }

    private static String hash(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buf = new byte[64 * 1024];
        try (InputStream in = new FileInputStream(file)) {
            for (int n; (n = in.read(buf)) != -1; ) digest.update(buf, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(String.format("%02x", b));
        return hex.toString();
    }
}
