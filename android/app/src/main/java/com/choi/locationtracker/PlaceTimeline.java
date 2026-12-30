package com.choi.locationtracker;

import android.database.Cursor;

import com.choi.locationtracker.StayDetector.Cluster;
import com.choi.locationtracker.StayDetector.Point;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// 위젯이 보여줄 지금 장소와 이전 장소. 앱 DB에 저장된 체류에, 앱이 아직 처리하지 않은 좌표를 이어서 계산한다.
// recomputeStays.ts의 settlePage와 같은 계산이지만 결과를 저장하지 않는다. 저장은 앱만 한다(ADR-024)
final class PlaceTimeline {

    // 앱 DB에 SELECT를 실행하는 함수. 폰에서는 AppDatabase, 테스트에서는 안드로이드 기본 SQLite를 쓴다
    interface AppDb {
        Cursor query(String sql, String... args);
    }

    static final class Stay {
        final long start;
        long end;
        final int startOffset; // 머문 곳의 시간대
        int endOffset;
        final double lat;
        final double lng;
        final String label; // null = 이름 없는 장소
        final boolean collected; // false = 구글 타임라인에서 가져온 기록
        final boolean deleted;

        Stay(long start, int startOffset, long end, int endOffset, double lat, double lng, String label, boolean collected, boolean deleted) {
            this.start = start;
            this.startOffset = startOffset;
            this.end = end;
            this.endOffset = endOffset;
            this.lat = lat;
            this.lng = lng;
            this.label = label;
            this.collected = collected;
            this.deleted = deleted;
        }

        private void extend(long time, int offset) {
            endOffset = LocalTime.matchOffset(time, offset, end, endOffset);
            end = time;
        }
    }

    final List<Stay> past = new ArrayList<>(); // 지금 장소를 뺀 체류, 시작 시각순. 지운 체류는 없다
    Stay current; // 지금 머무는 곳. 이동 중이거나 기록이 없으면 null
    long movingSince = -1; // 이동 중일 때 마지막 체류가 끝난 뒤 첫 좌표의 시각
    long checkedAt = -1; // 마지막으로 위치를 확인한 시각. 수집한 기록이 없으면 -1

    // db가 null이면 앱 DB가 아직 없는 상태. pastLimit은 읽어 올 저장된 체류 수
    static PlaceTimeline load(AppDb db, LocationStore store, int pastLimit) {
        // 앱은 좌표를 앱 DB에 넣은 뒤 임시 저장소에서 지운다. 임시 저장소를 먼저 읽어야 옮기는 중인 좌표를 놓치지 않는다
        List<Point> waiting = store.points();
        List<Stay> stays = new ArrayList<>();
        List<Stay> labeled = new ArrayList<>();
        List<Point> points = new ArrayList<>();
        if (db != null) {
            // 마지막 수집 체류는 지웠더라도 읽는다. 계산을 이어 갈 기준 시각이다
            readStays(stays, db.query(STAY_COLUMNS + "WHERE id IN "
                    + "(SELECT id FROM stays WHERE deleted = 0 ORDER BY julianday(start_ts) DESC LIMIT " + pastLimit + ") "
                    + "OR id = (SELECT id FROM stays WHERE source = 'collector' ORDER BY julianday(end_ts) DESC LIMIT 1) "
                    + "ORDER BY julianday(start_ts)"));
            readStays(labeled, db.query(STAY_COLUMNS
                    + "WHERE deleted = 0 AND label IS NOT NULL ORDER BY julianday(start_ts)"));
            try (Cursor c = db.query("SELECT " + epochMs("ts") + ", lat, lng, accuracy_m, substr(ts, -6) FROM points "
                    + "WHERE source = 'collector' AND julianday(ts) > "
                    + "COALESCE((SELECT MAX(julianday(end_ts)) FROM stays WHERE source = 'collector'), 0) "
                    + "ORDER BY julianday(ts)")) {
                while (c.moveToNext()) {
                    points.add(new Point(c.getLong(0), c.getDouble(1), c.getDouble(2),
                            c.isNull(3) ? null : c.getDouble(3), LocalTime.parseOffset(c.getString(4))));
                }
            }
        }
        points.addAll(waiting);
        return new PlaceTimeline(stays, labeled, points);
    }

    // stays는 시작 시각순. points는 순서가 섞이거나 겹쳐도 되고, 마지막 수집 체류보다 앞선 것은 쓰지 않는다
    PlaceTimeline(List<Stay> stays, List<Stay> labeled, List<Point> unsortedPoints) {
        labeled = new ArrayList<>(labeled);
        Stay last = lastCollected(stays);
        List<Point> points = after(last == null ? Long.MIN_VALUE : last.end, unsortedPoints);
        Point latest = points.isEmpty() ? null : points.get(points.size() - 1);
        if (latest != null) checkedAt = latest.time;
        else if (last != null) checkedAt = last.end;

        StayDetector detected = new StayDetector(points);
        List<Cluster> finalized = detected.finalized;
        Cluster first = finalized.isEmpty() ? detected.ongoing : finalized.get(0);
        boolean resumable = last != null && !last.deleted;
        Departure departure = resumable ? findDeparture(last, points) : null;
        boolean bridged = resumable && first != null && continues(last, first)
                && (departure == null || first.start < departure.since);
        // 떠나기 전에 잠깐 머문 시간은 체류로 잡히지 않으므로, 끝을 마지막으로 안에 있던 시각까지 늘린다
        if (bridged) last.extend(first.end, first.endOffset);
        else if (departure != null && departure.lastInside != null) {
            last.extend(departure.lastInside.time, departure.lastInside.offset);
        }

        for (Stay s : stays) if (!s.deleted) past.add(s);
        for (Cluster c : bridged && !finalized.isEmpty() ? finalized.subList(1, finalized.size()) : finalized) {
            Stay stay = toStay(c, labeled);
            past.add(stay);
            if (stay.label != null) labeled.add(stay);
        }

        if (resumable && departure == null && finalized.isEmpty()) {
            boolean latestIsHere = latest != null
                    && StayDetector.distanceM(last.lat, last.lng, latest.lat, latest.lng) <= StayDetector.RADIUS_M
                    && latest.time - last.end <= StayDetector.BRIDGE_MAX_GAP_MS;
            if (bridged || latest == null || latestIsHere) {
                current = last;
                if (latestIsHere && latest.time > last.end) last.extend(latest.time, latest.offset);
                past.remove(last);
            }
        }
        if (current == null && detected.ongoing != null) current = toStay(detected.ongoing, labeled);
        if (current == null && checkedAt != -1) movingSince = firstAfterLastStay(last, points);
    }

    private static final class Departure {
        final long since; // 반경 밖으로 나간 시각
        final Point lastInside; // 나가기 전 마지막으로 반경 안이던 좌표. 없으면 null

        private Departure(long since, Point lastInside) {
            this.since = since;
            this.lastInside = lastInside;
        }
    }

    // recomputeStays.ts의 findDeparture와 같은 규칙. 떠난 적이 없으면 null
    private static Departure findDeparture(Stay stay, List<Point> points) {
        long since = -1;
        Point lastInside = null;
        long end = stay.end;
        for (Point p : points) {
            if (p.accuracy != null && p.accuracy > StayDetector.MAX_ACCURACY_M) continue;
            if (StayDetector.distanceM(stay.lat, stay.lng, p.lat, p.lng) <= StayDetector.RADIUS_M) {
                since = -1;
                if (p.time - end <= StayDetector.BRIDGE_MAX_GAP_MS) {
                    lastInside = p;
                    end = p.time;
                }
                continue;
            }
            if (since == -1) since = p.time;
            if (p.time - since >= StayDetector.GRACE_MS) return new Departure(since, lastInside);
        }
        return null;
    }

    private static Stay lastCollected(List<Stay> stays) {
        Stay last = null;
        for (Stay s : stays) if (s.collected && (last == null || s.end > last.end)) last = s;
        return last;
    }

    // 시간순으로 정렬하고 같은 시각의 좌표는 하나만 남긴다
    private static List<Point> after(long time, List<Point> points) {
        List<Point> sorted = new ArrayList<>(points);
        Collections.sort(sorted, (a, b) -> Long.compare(a.time, b.time));
        List<Point> result = new ArrayList<>(sorted.size());
        long previous = time;
        for (Point p : sorted) {
            if (p.time <= previous) continue;
            result.add(p);
            previous = p.time;
        }
        return result;
    }

    private static boolean continues(Stay last, Cluster next) {
        long gap = next.start - last.end;
        return StayDetector.distanceM(last.lat, last.lng, next.lat(), next.lng()) <= StayDetector.RADIUS_M
                && gap >= 0 && gap <= StayDetector.BRIDGE_MAX_GAP_MS;
    }

    private static Stay toStay(Cluster c, List<Stay> labeled) {
        return new Stay(c.start, c.startOffset(), c.end, c.endOffset, c.lat(), c.lng(), nearestLabel(labeled, c.lat(), c.lng()), true, false);
    }

    // src/features/stays/nearestLabel.ts와 같은 규칙. 거리가 같으면 먼저 온 체류의 이름을 쓴다
    private static String nearestLabel(List<Stay> labeled, double lat, double lng) {
        String best = null;
        double bestDistance = Double.MAX_VALUE;
        for (Stay s : labeled) {
            double distance = StayDetector.distanceM(lat, lng, s.lat, s.lng);
            if (distance <= StayDetector.RADIUS_M && distance < bestDistance) {
                best = s.label;
                bestDistance = distance;
            }
        }
        return best;
    }

    private long firstAfterLastStay(Stay last, List<Point> points) {
        long end = last == null ? Long.MIN_VALUE : last.end;
        for (Stay s : past) if (s.collected) end = Math.max(end, s.end);
        for (Point p : points) if (p.time > end) return p.time;
        return checkedAt;
    }

    private static final String STAY_COLUMNS = "SELECT " + epochMs("start_ts") + ", " + epochMs("end_ts")
            + ", lat, lng, label, source = 'collector', deleted, substr(start_ts, -6), substr(end_ts, -6) FROM stays ";

    // 앱 DB의 시각은 '2026-07-17T13:33:09.000+09:00' 형식의 글자다. 1970년부터 센 밀리초로 바꾼다
    private static String epochMs(String column) {
        return "CAST(ROUND((julianday(" + column + ") - 2440587.5) * 86400000) AS INTEGER)";
    }

    private static void readStays(List<Stay> into, Cursor cursor) {
        try (Cursor c = cursor) {
            while (c.moveToNext()) {
                into.add(new Stay(c.getLong(0), LocalTime.parseOffset(c.getString(7)),
                        c.getLong(1), LocalTime.parseOffset(c.getString(8)), c.getDouble(2), c.getDouble(3), c.getString(4),
                        c.getInt(5) == 1, c.getInt(6) == 1));
            }
        }
    }
}
