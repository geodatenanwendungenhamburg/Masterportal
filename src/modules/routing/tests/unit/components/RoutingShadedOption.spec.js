import {createStore} from "vuex";
import {expect} from "chai";
import sinon from "sinon";
import {config, shallowMount} from "@vue/test-utils";

import RoutingShadedOption from "../../../components/RoutingShadedOption.vue";
import mutations from "../../../store/mutationsRouting.js";

config.global.mocks.$t = key => key;

describe("src/modules/routing/components/RoutingShadedOption.vue", () => {

    /**
     * Creates wrapper for unit testing
     * @returns {Object} wrapper
     */
    function createWrapper () {
        return shallowMount(RoutingShadedOption, {
            global: {
                plugins: [store],
                stubs: {
                    RoutingDurationDisplay: true,
                    RoutingDistanceDisplay: true
                }
            }
        });
    }

    let store,
        wrapper,
        alternativeRouteActive,
        routingDirections,
        routingDirectionsAlt;

    beforeEach(() => {
        alternativeRouteActive = false;
        routingDirections = {
            distance: 1000,
            duration: 600,
            extras: {
                csv: {
                    summary: [
                        {
                            value: 10,
                            amount: 50
                        },
                        {
                            value: 50,
                            amount: 30
                        },
                        {
                            value: 90,
                            amount: 20
                        }
                    ]
                }
            }
        };

        routingDirectionsAlt = {
            distance: 1200,
            duration: 650,
            extras: {
                csv: {
                    summary: [
                        {
                            value: 20,
                            amount: 60
                        },
                        {
                            value: 40,
                            amount: 25
                        },
                        {
                            value: 80,
                            amount: 15
                        }
                    ]
                }
            }
        };

        store = createStore({
            modules: {
                Modules: {
                    namespaced: true,
                    modules: {
                        Routing: {
                            namespaced: true,
                            mutations,
                            getters: {
                                directionsSettings: () => ({
                                    shadedRoutingData: {
                                        toggleState: true,
                                        shadedTime: null,
                                        monthReferences: [
                                            "05",
                                            "06",
                                            "07",
                                            "08"
                                        ],
                                        timeReferences: [
                                            "08",
                                            "10",
                                            "12"
                                        ]
                                    }
                                })
                            },
                            modules: {
                                Directions: {
                                    namespaced: true,
                                    getters: {
                                        routingDirections: () => routingDirections,
                                        routingDirectionsAlt: () => routingDirectionsAlt,
                                        alternativeRouteActive: () => alternativeRouteActive
                                    },
                                    actions: {
                                        findDirections: sinon.stub(),
                                        switchRoutes: sinon.stub()
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        sinon.stub(
            RoutingShadedOption.methods,
            "getTranslatedMonths"
        ).returns([
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec"
        ]);

        sinon.stub(document.body, "appendChild");
        sinon.stub(document.body, "removeChild");
    });

    afterEach(() => {
        if (wrapper) {
            wrapper.unmount();
        }

        sinon.restore();
    });

    it("should render component", () => {
        wrapper = createWrapper();
        expect(wrapper.exists()).to.be.true;
    });

    it("should initialize selected month", () => {
        wrapper = createWrapper();
        expect(wrapper.vm.selectedMonth).to.equal("May");
    });

    it("should initialize selected time", () => {
        wrapper = createWrapper();
        expect(wrapper.vm.selectedTime).to.equal("08:00");
    });

    it("should initialize months", () => {
        wrapper = createWrapper();
        expect(wrapper.vm.months).to.deep.equal([
            "May",
            "Jun",
            "Jul",
            "Aug"
        ]);
    });

    it("should initialize times", () => {
        wrapper = createWrapper();
        expect(wrapper.vm.times).to.deep.equal([
            "08:00",
            "10:00",
            "12:00"
        ]);
    });

    it("should toggle shaded routing", () => {
        wrapper = createWrapper();
        expect(wrapper.vm.directionsSettings.shadedRoutingData.toggleState).to.equal(true);
        wrapper.vm.changeToggleState();
        expect(wrapper.vm.directionsSettings.shadedRoutingData.toggleState).to.equal(false);
    });

    it("should map month and time correctly", async () => {
        wrapper = createWrapper();
        await wrapper.setData({
            selectedMonth: "Jun",
            selectedTime: "10:00"
        });

        wrapper.vm.mapToTimeReference();
        expect(wrapper.vm.directionsSettings.shadedRoutingData.shadedTime).to.equal("06_10");
    });

    it("should reset shadedTime on unmount", () => {
        wrapper = createWrapper();
        wrapper.unmount();
        expect(store.getters["Modules/Routing/directionsSettings"].shadedRoutingData.shadedTime).to.equal(null);
    });

    it("should return zero shares if total equals zero", () => {
        wrapper = createWrapper();
        const result = wrapper.vm.calculateRoundedShares({
            low: 0,
            medium: 0,
            high: 0
        });

        expect(result).to.deep.equal({
            low: 0,
            medium: 0,
            high: 0
        });
    });

    it("should calculate exact percentages", () => {
        wrapper = createWrapper();
        const result = wrapper.vm.calculateRoundedShares({
            low: 20,
            medium: 30,
            high: 50
        });

        expect(result).to.deep.equal({
            low: 20,
            medium: 30,
            high: 50
        });
    });

    it("should always sum up to 100 percent", () => {
        wrapper = createWrapper();
        const result = wrapper.vm.calculateRoundedShares({
            low: 1,
            medium: 1,
            high: 1
        });

        expect(
            result.low +
            result.medium +
            result.high
        ).to.equal(100);
    });

    it("should distribute remaining percentages correctly", () => {
        wrapper = createWrapper();
        const result = wrapper.vm.calculateRoundedShares({
            low: 2,
            medium: 2,
            high: 3
        });

        expect(result.high).to.be.at.least(42);
        expect(
            result.low +
            result.medium +
            result.high
        ).to.equal(100);
    });

    it("should calculate diagram data", () => {
        wrapper = createWrapper();
        wrapper.vm.getDiagramData();
        expect(wrapper.vm.diagramData[0].shares).to.deep.equal({
            low: 20,
            medium: 30,
            high: 50
        });
        expect(wrapper.vm.diagramData[0].distance).to.equal(1000);
        expect(wrapper.vm.diagramData[0].duration).to.equal(600);
    });

    it("should reverse routes if alternative route is active", () => {
        alternativeRouteActive = true;
        wrapper = createWrapper();
        wrapper.vm.getDiagramData();
        expect(wrapper.vm.diagramData[0].distance).to.equal(1200);
        expect(wrapper.vm.diagramData[0].duration).to.equal(650);
        expect(wrapper.vm.diagramData[1].distance).to.equal(1000);
        expect(wrapper.vm.diagramData[1].duration).to.equal(600);
    });

    it("should reset diagram data before calculation", () => {
        wrapper = createWrapper();
        wrapper.vm.diagramData[0].shares.low = 99;
        wrapper.vm.getDiagramData();
        expect(wrapper.vm.diagramData[0].shares.low).to.not.equal(99);
    });

    it("should classify entries into low medium and high", () => {
        routingDirections.extras.csv.summary = [
            {
                value: 10,
                amount: 10
            },
            {
                value: 50,
                amount: 20
            },
            {
                value: 90,
                amount: 70
            }
        ];
        wrapper = createWrapper();
        wrapper.vm.getDiagramData();

        expect(wrapper.vm.diagramData[0].shares).to.deep.equal({
            low: 70,
            medium: 20,
            high: 10
        });
    });
});
