package com.choi.locationtracker;

import com.getcapacitor.BridgeActivity;

// 스토어용 앱은 구글 플레이가 업데이트하므로 앱 내 업데이트를 넣지 않는다(ADR-022).
// 화면은 AppUpdate 플러그인이 없는 것을 보고 업데이트 버튼과 제안 창을 숨긴다
final class DistributionPlugins {

    private DistributionPlugins() {}

    static void register(BridgeActivity activity) {}
}
