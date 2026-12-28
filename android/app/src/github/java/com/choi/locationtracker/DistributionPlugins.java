package com.choi.locationtracker;

import com.getcapacitor.BridgeActivity;

// GitHub용 앱에만 있는 기능. 같은 이름의 클래스가 src/store에도 있고, 빌드할 때 하나만 들어간다(ADR-022)
final class DistributionPlugins {

    private DistributionPlugins() {}

    static void register(BridgeActivity activity) {
        activity.registerPlugin(AppUpdatePlugin.class);
    }
}
