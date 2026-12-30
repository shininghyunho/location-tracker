package com.choi.locationtracker;

import java.util.ArrayList;
import java.util.List;

// 좌표로 머문 곳을 판정한다. src/features/stays/detectStays.ts와 같은 계산이며, 규칙의 이유는 그쪽 주석과
// ADR-005에 있다. 위젯은 앱(웹뷰)이 꺼져 있을 때도 계산해야 해서 Java로 한 벌 더 둔다(ADR-024).
// 한쪽만 바꾸면 PlaceTimelineTest나 stayParity.test.ts가 실패한다
final class StayDetector {

    // stayParams.ts의 DEFAULT_STAY_PARAMS와 같은 값
    static final double RADIUS_M = 100;
    static final long MIN_DURATION_MS = 10 * 60_000L;
    static final long GRACE_MS = 5 * 60_000L;
    static final double MAX_ACCURACY_M = 100;
    static final long BRIDGE_MAX_GAP_MS = 16 * 3_600_000L;

    static final class Point {
        final long time;
        final double lat;
        final double lng;
        final Double accuracy; // null = 정보 없음
        final int offset; // 기록한 곳의 시간대

        Point(long time, double lat, double lng, Double accuracy, int offset) {
            this.time = time;
            this.lat = lat;
            this.lng = lng;
            this.accuracy = accuracy;
            this.offset = offset;
        }
    }

    // 이어진 좌표 묶음. 최소 시간을 넘기면 체류가 된다
    static final class Cluster {
        final long start;
        long end;
        private final int firstOffset;
        int endOffset;
        private double latSum;
        private double lngSum;
        private int count;

        private Cluster(Point first) {
            start = first.time;
            firstOffset = first.offset;
            add(first);
        }

        private void add(Point p) {
            end = p.time;
            endOffset = p.offset;
            latSum += p.lat;
            lngSum += p.lng;
            count++;
        }

        int startOffset() {
            return LocalTime.matchOffset(start, firstOffset, end, endOffset);
        }

        double lat() {
            return latSum / count;
        }

        double lng() {
            return lngSum / count;
        }

        private boolean isStay() {
            return end - start >= MIN_DURATION_MS;
        }
    }

    final List<Cluster> finalized = new ArrayList<>(); // 떠나서 확정된 체류
    Cluster ongoing; // 아직 떠나지 않은 체류. 없으면 null

    // points는 시간순
    StayDetector(List<Point> points) {
        Cluster cluster = null;
        List<Point> usable = new ArrayList<>(points.size());
        for (Point p : points) if (p.accuracy == null || p.accuracy <= MAX_ACCURACY_M) usable.add(p);
        int outStart = -1; // 연속으로 반경 밖에 있는 구간의 첫 좌표 위치. 없으면 -1
        for (int i = 0; i < usable.size(); i++) {
            Point p = usable.get(i);
            if (cluster == null) {
                cluster = new Cluster(p);
                continue;
            }
            if (distanceM(cluster.lat(), cluster.lng(), p.lat, p.lng) <= RADIUS_M) {
                outStart = -1;
                if (p.time - cluster.end > BRIDGE_MAX_GAP_MS && cluster.isStay()) {
                    finalized.add(cluster);
                    cluster = new Cluster(p);
                } else {
                    cluster.add(p);
                }
                continue;
            }
            if (outStart == -1) outStart = i;
            if (p.time - usable.get(outStart).time < GRACE_MS) continue;
            // 떠난 것이 확정되면 반경 밖 구간의 첫 좌표부터 다시 판정한다
            if (cluster.isStay()) finalized.add(cluster);
            i = outStart;
            cluster = new Cluster(usable.get(i));
            outStart = -1;
        }
        if (cluster != null && cluster.isStay()) ongoing = cluster;
    }

    // src/lib/geo.ts의 haversineM과 같은 식
    static double distanceM(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
    }
}
