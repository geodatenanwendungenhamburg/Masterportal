import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import StatisticDashboardDifference from "@modules/statisticDashboard/components/StatisticDashboardDifference.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";


describe("src/modules/statiscticDashboard/components/StatisticDashboardDifference.vue", () => {
    const referenceData = {
        "date": [
            {label: "2000", value: "2000"},
            {label: "2001", value: "2001"},
            {label: "2002", value: "2002"}
        ],
        "region": [
            {label: "Wandsbek", value: "Wandsbek"},
            {label: "Hamburg", value: "Hamburg"},
            {label: "Deutschland", value: "Deutschland"}
        ]
    };

    let pinia, store;

    beforeEach(() => {
        ({pinia} = initTestPinia());
        store = useStatisticDashboardStore();
        store.referenceData = referenceData;
    });


    describe("Component DOM", () => {
        it("does not render a separate title", () => {
            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("h4").exists()).to.be.false;
        });

        it("The date selection dropdown should exist", () => {
            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.findComponent(DropdownAutocomplete).exists()).to.be.true;
        });
    });

    describe("Methods", () => {
        describe("updateSelectedReferenceData", () => {
            it("should set the selectedReferenceData to the emit object for date", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                        global: {
                            plugins: [pinia]
                        }
                    }),
                    expected = {
                        type: "date",
                        value: {
                            label: "1999",
                            value: "1999-01-01"
                        }
                    };

                wrapper.vm.selectedDate = {label: "1999", value: "1999-01-01"};
                wrapper.vm.updateSelectedReferenceData("date");

                expect(store.selectedReferenceData).to.deep.equal(expected);
                expect(wrapper.vm.selectedRegion).to.be.an("string").that.is.empty;
            });
            it("should set the selectedReferenceData to undefined for date if no vale for selectedDate is set", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedReferenceData = {type: "region", value: "Hamburg"};
                wrapper.vm.selectedDate = undefined;
                wrapper.vm.updateSelectedReferenceData("date");

                expect(store.selectedReferenceData).to.be.undefined;
                expect(wrapper.vm.selectedRegion).to.be.an("string").that.is.empty;
            });
            it("should set the selectedReferenceData to the emit object for region", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                        global: {
                            plugins: [pinia]
                        }
                    }),
                    expected = {
                        type: "region",
                        value: "Hamburg"
                    };

                wrapper.vm.selectedRegion = "Hamburg";
                wrapper.vm.updateSelectedReferenceData("region");

                expect(store.selectedReferenceData).to.deep.equal(expected);
                expect(wrapper.vm.selectedDate).to.be.an("string").that.is.empty;
            });
            it("should set the selectedReferenceData to undefined for region", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedReferenceData = {type: "date", value: {label: "2000", value: "2000"}};
                wrapper.vm.selectedRegion = undefined;
                wrapper.vm.updateSelectedReferenceData("region");

                expect(store.selectedReferenceData).to.be.undefined;
                expect(wrapper.vm.selectedDate).to.be.an("string").that.is.empty;
            });
            it("should replace the previous reference when selecting a region", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedReferenceData = {type: "date", value: {label: "2000", value: "2000"}};
                wrapper.vm.selectedRegion = "Hamburg";
                wrapper.vm.updateSelectedReferenceData("region");
                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
            });
        });
    });
});
