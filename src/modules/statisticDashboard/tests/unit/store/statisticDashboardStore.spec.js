import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";

describe("src/modules/statisticDashboard/store/statisticDashboardStore.js", () => {
    beforeEach(() => {
        initTestPinia();
    });

    it("should initialize the upstream chart settings as Pinia state", () => {
        const store = useStatisticDashboardStore();

        expect(store.$state).to.have.property("valueDisplay", "absolute");
        expect(store.$state).to.have.property("yAxisScale", "automatic");
    });

    it("should patch the chart settings and reset them to their defaults", () => {
        const store = useStatisticDashboardStore();

        store.$patch({valueDisplay: "relative", yAxisScale: "manual"});

        expect(store.valueDisplay).to.equal("relative");
        expect(store.yAxisScale).to.equal("manual");

        store.$reset();

        expect(store.valueDisplay).to.equal("absolute");
        expect(store.yAxisScale).to.equal("automatic");
    });
});
