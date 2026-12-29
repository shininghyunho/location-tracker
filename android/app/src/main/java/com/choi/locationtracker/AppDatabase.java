package com.choi.locationtracker;

import android.content.Context;
import android.database.Cursor;

import net.zetetic.database.sqlcipher.SQLiteDatabase;

import java.io.Closeable;
import java.io.File;

// 앱 화면(JS)이 쓰는 DB(src/db/client.ts)를 읽기 전용으로 연다.
// 안드로이드 기본 SQLite로 열면 안 된다. 한 프로세스에서 두 SQLite가 같은 파일을 열면, 한쪽이 파일을 닫을 때
// 다른 쪽의 잠금까지 풀려 DB가 깨질 수 있다(https://www.sqlite.org/howtocorrupt.html 2.2.1).
// 그래서 플러그인과 같은 라이브러리를 쓴다
final class AppDatabase implements PlaceTimeline.AppDb, Closeable {

    private static final String FILE_NAME = "trackerSQLite.db";

    private final SQLiteDatabase db;

    // 앱을 한 번도 열지 않아 DB가 없으면 null
    static AppDatabase open(Context context) {
        File file = context.getDatabasePath(FILE_NAME);
        if (!file.exists()) return null;
        System.loadLibrary("sqlcipher");
        // 오류 처리기를 넘기지 않으면 파일이 손상됐다고 판단했을 때 DB를 지운다. 위젯은 지우지 않고 건너뛴다
        return new AppDatabase(SQLiteDatabase.openDatabase(
                file.getPath(), "", null, SQLiteDatabase.OPEN_READONLY, (broken, error) -> {}, null));
    }

    private AppDatabase(SQLiteDatabase db) {
        this.db = db;
    }

    @Override
    public Cursor query(String sql, String... args) {
        return db.rawQuery(sql, args);
    }

    @Override
    public void close() {
        db.close();
    }
}
