import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {createStore} from "vuex";
import ButtonGroup from "@shared/modules/buttons/components/ButtonGroup.vue";
import NavTab from "@shared/modules/tabs/components/NavTab.vue";
import InputText from "@shared/modules/inputs/components/InputText.vue";
import StatisticDashboardCarousel from "@modules/statisticDashboard/components/StatisticDashboardCarousel.vue";
import StatisticDashboardControls from "@modules/statisticDashboard/components/StatisticDashboardControls.vue";
import indexStatisticDashboard from "@modules/statisticDashboard/store/indexStatisticDashboard.js";


describe("src/modules/statiscticDashboard/components/StatisticDashboardControls.vue", () => {
    const specificsStatistics = {
        popTotal: {name: "Population", category: "Category", specifics: {gender: ["popM", "popF"], age: ["popOld"]}},
        popM: {name: "Male", category: "Category"},
        popF: {name: "Female", category: "Category"},
        popOld: {name: "Old", category: "Category"}
    };

    let store;

    beforeAll(() => {
        i18next.init({
            lng: "cimode",
            debug: false
        });
    });

    beforeEach(() => {
        store = createStore({
            namespaced: true,
            modules: {
                Modules: {
                    namespaced: true,
                    modules: {
                        StatisticDashboard: {
                            ...indexStatisticDashboard,
                            state: structuredClone(indexStatisticDashboard.state)
                        }
                    }
                }
            }});
    });

    /**
     * Mounts the component with the test store.
     * @param {Object} [props] The props of the component.
     * @returns {Object} The wrapper.
     */
    function createWrapper (props = {}) {
        return shallowMount(StatisticDashboardControls, {
            props,
            global: {
                plugins: [store]
            }
        });
    }

    /**
     * Shows the chart of the statistic "Population", which has the active specifics tag "gender".
     * @returns {void}
     */
    function showSpecificsChart () {
        setSelectedStatistics(specificsStatistics);
        store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
        store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");
        store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
    }

    /**
     * Sets up the selected statistics and the filters required for their display.
     * @param {Object} [statistics] The statistics of the level.
     * @returns {void}
     */
    function setSelectedStatistics (statistics = {
        statisticOne: {name: "Statistic one", category: "Category"},
        statisticTwo: {name: "Statistic two", category: "Category"}
    }) {
        store.commit("Modules/StatisticDashboard/setData", [{
            levelName: "test",
            mappingFilter: {
                statisticsAttributes: statistics
            }
        }]);
        store.commit("Modules/StatisticDashboard/setSelectedLevelName", "test");
        store.commit("Modules/StatisticDashboard/setSelectedStatisticsKeys", Object.keys(statistics));
        store.commit("Modules/StatisticDashboard/setSelectedDates", [{value: "2024"}]);
        store.commit("Modules/StatisticDashboard/setSelectedRegions", [{value: "Region"}]);
    }


    describe("Component DOM", () => {
        [
            {manualValueRange: true, isValueRangeValid: false, visible: true},
            {manualValueRange: true, isValueRangeValid: true, visible: false},
            {manualValueRange: false, isValueRangeValid: false, visible: false}
        ].forEach(({manualValueRange, isValueRangeValid, visible}) => {
            it(`should ${visible ? "show" : "hide"} the range error for manual mode ${manualValueRange} and validity ${isValueRangeValid}`, () => {
                showSpecificsChart();
                const wrapper = createWrapper({showChart: true, manualValueRange, isValueRangeValid}),
                    error = wrapper.find("#statistic-dashboard-value-range-error");

                expect(error.exists()).to.equal(visible);
                if (visible) {
                    expect(error.attributes("role")).to.equal("alert");
                    expect(error.text()).to.equal("common:modules.statisticDashboard.chartSettings.valueAxis.invalidRange");
                }
            });
        });
        it("should remove the range error when the bounds become valid", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({showChart: true, manualValueRange: true, isValueRangeValid: false});

            await wrapper.setProps({isValueRangeValid: true});

            expect(wrapper.find("#statistic-dashboard-value-range-error").exists()).to.be.false;
        });
        it("should exist", () => {
            expect(createWrapper().exists()).to.be.true;
        });

        it("should not find a back-overview element", () => {
            expect(createWrapper().find(".back-overview").exists()).to.be.false;
        });

        it("should find a back to overview element", async () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            setSelectedStatistics();
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".back-overview").exists()).to.be.true;
        });

        it("should emit showChartsInGrid if the back to overview element is clicked", async () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            setSelectedStatistics();
            await wrapper.vm.$nextTick();
            await wrapper.find(".back-overview").trigger("click");

            expect(wrapper.emitted("showChartsInGrid")).to.deep.equal([[true]]);
        });

        it("should not find a statistic-name-subtitle element", () => {
            store.commit("Modules/StatisticDashboard/setSelectedReferenceData", undefined);

            expect(createWrapper().find(".statistic-name-subtitle").exists()).to.be.false;
        });

        it("should find a StatisticDashboardCarousel component", () => {
            const wrapper = createWrapper({showGrid: false});

            expect(wrapper.findComponent(StatisticDashboardCarousel).exists()).to.be.true;
        });

        it("should not find a StatisticDashboardCarousel component if the grid is shown", () => {
            const wrapper = createWrapper({showGrid: true});

            expect(wrapper.findComponent(StatisticDashboardCarousel).exists()).to.be.false;
        });

        it("should not find a StatisticDashboardCarousel component for the map tab", () => {
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "map");

            expect(createWrapper().findComponent(StatisticDashboardCarousel).exists()).to.be.false;
        });

        it("should find the button group for a statistic with specifics shown as chart", () => {
            showSpecificsChart();

            expect(createWrapper().findComponent(ButtonGroup).exists()).to.be.true;
        });

        it("should not find the button group for the table view", () => {
            showSpecificsChart();
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");

            expect(createWrapper().findComponent(ButtonGroup).exists()).to.be.false;
        });

        it("should not find the button group for a statistic without specifics", () => {
            setSelectedStatistics();
            store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Statistic one");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");

            expect(createWrapper().findComponent(ButtonGroup).exists()).to.be.false;
        });

        it("should emit updateSpecificOption if a button of the button group is selected", () => {
            showSpecificsChart();
            const wrapper = createWrapper();

            wrapper.findComponent(ButtonGroup).vm.$emit("set-selected-button", "gender");

            expect(wrapper.emitted("updateSpecificOption")).to.deep.equal([["gender"]]);
        });
    });

    describe("Computed Properties", () => {
        describe("currentStatistic", () => {
            it("should return undefined if no statistic is chosen", () => {
                setSelectedStatistics(specificsStatistics);

                expect(createWrapper().vm.currentStatistic).to.be.undefined;
            });

            it("should return undefined if the chosen statistic is not selected", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Unknown");

                expect(createWrapper().vm.currentStatistic).to.be.undefined;
            });

            it("should return the chosen statistic", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");

                expect(createWrapper().vm.currentStatistic.key).to.equal("popTotal");
            });
        });

        describe("isStatisticBrokenDown", () => {
            it("should be false if no statistic is chosen", () => {
                setSelectedStatistics(specificsStatistics);

                expect(createWrapper().vm.isStatisticBrokenDown).to.be.false;
            });

            it("should be false if the chosen statistic has no specifics", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Male");

                expect(createWrapper().vm.isStatisticBrokenDown).to.be.false;
            });

            it("should be true if the chosen statistic has specifics", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");

                expect(createWrapper().vm.isStatisticBrokenDown).to.be.true;
            });
        });

        describe("specificOptions", () => {
            it("should only contain the total option if no tag is active", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");

                const options = createWrapper().vm.specificOptions;

                expect(options.map(option => option.value)).to.deep.equal(["total"]);
                expect(options[0].name).to.equal("common:modules.statisticDashboard.dataSelectionExpanded.totalOption");
            });

            it("should contain the total option and the active tags only", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");

                expect(createWrapper().vm.specificOptions.map(option => option.value)).to.deep.equal(["total", "gender"]);
            });

            it("should ignore active tags of other statistics", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {other: ["age"]});
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");

                expect(createWrapper().vm.specificOptions.map(option => option.value)).to.deep.equal(["total"]);
            });
        });

        it("should set showStatisticnameInChart to be false for an empty statistic name", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            expect(wrapper.vm.showStatisticnameInChart).to.be.false;
        });
        it("should set showStatisticnameInChart to be false for the table view", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");
            expect(wrapper.vm.showStatisticnameInChart).to.be.false;
        });
        it("should set showStatisticnameInChart to be true", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticnameInChart).to.be.true;
        });
    });

    describe("Methods", () => {
        describe("setSpecificOption", () => {
            it("should emit updateSpecificOption with the given sign", () => {
                const wrapper = createWrapper();

                wrapper.vm.setSpecificOption("age");

                expect(wrapper.emitted("updateSpecificOption")).to.deep.equal([["age"]]);
            });
        });
    });

    describe("User Interaction", () => {
        it("should request numeric input emission and forward raw bounds including empty values", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({showChart: true, manualValueRange: true}),
                inputs = wrapper.findAllComponents(InputText);

            expect(inputs).to.have.lengthOf(2);
            expect(inputs.every(input => input.props("emitNumber"))).to.be.true;

            inputs[0].vm.$emit("update:modelValue", -20.5);
            inputs[1].vm.$emit("update:modelValue", "");
            expect(wrapper.emitted("update:valueRangeMinimum")).to.deep.equal([[-20.5]]);
            expect(wrapper.emitted("update:valueRangeMaximum")).to.deep.equal([[""]]);

            await wrapper.setProps({valueRangeMinimum: -20.5, valueRangeMaximum: ""});
            expect(inputs[0].props("modelValue")).to.equal(-20.5);
            expect(inputs[1].props("modelValue")).to.equal("");
        });
        it("should emit showChartTable with the view of the clicked tab", () => {
            const wrapper = createWrapper();

            wrapper.findAllComponents(NavTab)[1].vm.$emit("click");

            expect(wrapper.emitted("showChartTable")).to.deep.equal([["chart"]]);
        });
    });
});
