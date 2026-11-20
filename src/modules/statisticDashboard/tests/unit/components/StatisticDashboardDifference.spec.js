import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import StatisticDashboardDifference from "@modules/statisticDashboard/components/StatisticDashboardDifference.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";


describe("src/modules/statiscticDashboard/components/StatisticDashboardDifference.vue", () => {
    const referenceData = {
        "date": [
            {title: "2000", value: "2000"},
            {title: "2001", value: "2001"},
            {title: "2002", value: "2002"}
        ],
        "region": ["Wandsbek", "Hamburg", "Deutschland"]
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

        it("should disable the dropdown and adjust the label if no date can be selected", () => {
            store.selectedDates = referenceData.date;

            const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                }),
                dropdown = wrapper.findComponent(DropdownAutocomplete);

            expect(dropdown.props("disabled")).to.be.true;
            expect(dropdown.props("label")).to.equal("common:modules.statisticDashboard.reference.noDateOptions");
        });

        it("should enable the dropdown with the default label if dates can be selected", () => {
            const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                }),
                dropdown = wrapper.findComponent(DropdownAutocomplete);

            expect(dropdown.props("disabled")).to.be.false;
            expect(dropdown.props("label")).to.equal("common:modules.statisticDashboard.reference.optionDate");
        });

        it("should disable the region dropdown and adjust the label if no region can be selected", async () => {
            store.selectedRegions = referenceData.region.map(region => ({title: region, value: region}));

            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.handleReference("region");
            await wrapper.vm.$nextTick();

            const dropdown = wrapper.findComponent(DropdownAutocomplete);

            expect(dropdown.props("disabled")).to.be.true;
            expect(dropdown.props("label")).to.equal("common:modules.statisticDashboard.reference.noRegionOptions");
        });
    });

    describe("Lifecycle Hooks", () => {
        describe("mounted", () => {
            it("should select the first year if no reference data is selected", () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[0]);
                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[0]});
            });
            it("should not select the first year if a region is already selected", () => {
                store.selectedReferenceData = {type: "region", value: "Hamburg"};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                expect(wrapper.vm.referenceType).to.equal("region");
                expect(wrapper.vm.selectedDate).to.be.null;
                expect(wrapper.vm.selectedRegion).to.equal("Hamburg");
                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
            });
            it("should not select a year if no dates are available", () => {
                store.referenceData = {date: [], region: []};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                expect(wrapper.vm.selectedDate).to.be.null;
                expect(store.selectedReferenceData).to.be.undefined;
            });
            it("should keep an already selected year", () => {
                store.selectedReferenceData = {type: "date", value: referenceData.date[2]};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                expect(wrapper.vm.referenceType).to.equal("date");
                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[2]});
            });
            it("should select the first year that is not selected in the data selection", () => {
                store.selectedDates = [{title: "2000", value: "2000"}];

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[1]);
            });
        });
    });

    describe("Computed", () => {
        it("dateOptions should exclude the dates selected in the data selection", () => {
            store.selectedDates = [{title: "2001", value: "2001"}];

            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.vm.dateOptions).to.deep.equal([referenceData.date[0], referenceData.date[2]]);
        });
        it("dateOptions should contain all dates if no date is selected in the data selection", () => {
            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.vm.dateOptions).to.deep.equal(referenceData.date);
        });
        it("regionOptions should exclude the regions selected in the data selection", () => {
            store.selectedRegions = [{title: "Hamburg", value: "Hamburg"}];

            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.vm.regionOptions).to.deep.equal(["Wandsbek", "Deutschland"]);
        });
        it("referenceButtons should provide the type as key", () => {
            const wrapper = shallowMount(StatisticDashboardDifference, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.vm.referenceButtons.map(button => button.key)).to.deep.equal(["date", "region"]);
        });
    });

    describe("Watchers", () => {
        describe("selectedDate", () => {
            it("should set the date as reference if date is the reference type", async () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.selectedDate = referenceData.date[1];
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[1]});
            });
            it("should not replace the region reference if region is the reference type", async () => {
                store.selectedReferenceData = {type: "region", value: "Hamburg"};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.selectedDate = referenceData.date[1];
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
                expect(wrapper.vm.selectedRegion).to.equal("Hamburg");
            });
        });
        describe("selectedRegion", () => {
            it("should set the region as reference and keep the selected date", async () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("region");
                wrapper.vm.selectedRegion = "Hamburg";
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[0]);
            });
            it("should not replace the date reference if date is the reference type", async () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.selectedRegion = "Hamburg";
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[0]});
            });
        });
        describe("selectedReferenceData", () => {
            it("should keep the selection if the reference data is set", async () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedReferenceData = {type: "date", value: referenceData.date[2]};
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[0]);
            });
        });
        describe("dateOptions", () => {
            it("should select the deselected date as reference if all dates were selected before", async () => {
                store.selectedDates = referenceData.date;

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedDates = referenceData.date.filter(date => date.value !== "2001");
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[1]});
            });
            it("should keep the selected reference date if dates were selectable before", async () => {
                store.selectedDates = [referenceData.date[0]];

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.selectedDate = referenceData.date[2];
                store.selectedDates = [];
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[2]});
            });
        });
        describe("regionOptions", () => {
            const allRegions = referenceData.region.map(region => ({title: region, value: region}));

            it("should select the deselected region as reference if all regions were selected before", async () => {
                store.selectedRegions = allRegions;

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("region");
                store.selectedRegions = allRegions.filter(region => region.value !== "Hamburg");
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
            });
            it("should not select a region if the reference type is date", async () => {
                store.selectedRegions = allRegions;
                store.referenceData = {date: [], region: referenceData.region};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                store.selectedRegions = allRegions.filter(region => region.value !== "Hamburg");
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.be.undefined;
            });
            it("should keep the selected reference region if regions were selectable before", async () => {
                store.selectedRegions = [allRegions[0]];

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("region");
                wrapper.vm.selectedRegion = "Deutschland";
                store.selectedRegions = [];
                await wrapper.vm.$nextTick();

                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Deutschland"});
            });
        });
    });

    describe("Methods", () => {
        describe("handleReference", () => {
            it("should select the first available region when switching to region", () => {
                store.selectedRegions = [{title: "Wandsbek", value: "Wandsbek"}];

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("region");

                expect(wrapper.vm.referenceType).to.equal("region");
                expect(wrapper.vm.selectedRegion).to.equal("Hamburg");
                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[0]);
                expect(store.selectedReferenceData).to.deep.equal({type: "region", value: "Hamburg"});
            });
            it("should select the first available year when switching back to year", () => {
                store.selectedReferenceData = {type: "region", value: "Hamburg"};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("date");

                expect(wrapper.vm.referenceType).to.equal("date");
                expect(wrapper.vm.selectedDate).to.deep.equal(referenceData.date[0]);
                expect(wrapper.vm.selectedRegion).to.equal("Hamburg");
                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[0]});
            });
            it("should restore the previous selection when switching back", async () => {
                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.selectedDate = referenceData.date[2];
                await wrapper.vm.$nextTick();
                wrapper.vm.handleReference("region");
                wrapper.vm.handleReference("date");

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[2]});
            });
            it("should clear the reference if no option of the new type is available", () => {
                store.referenceData = {date: referenceData.date, region: []};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("region");

                expect(wrapper.vm.referenceType).to.equal("region");
                expect(store.selectedReferenceData).to.be.undefined;
            });
            it("should not change the reference if the current type is selected again", () => {
                store.selectedReferenceData = {type: "date", value: referenceData.date[2]};

                const wrapper = shallowMount(StatisticDashboardDifference, {
                    global: {
                        plugins: [pinia]
                    }
                });

                wrapper.vm.handleReference("date");

                expect(store.selectedReferenceData).to.deep.equal({type: "date", value: referenceData.date[2]});
            });
        });
    });
});
