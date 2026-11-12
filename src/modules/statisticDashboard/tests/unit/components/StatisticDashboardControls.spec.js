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

    const relativeStatistics = {
        popTotal: {name: "Population", category: "Category", specifics: {gender: ["pop_m", "pop_f", "pop_m_prozent_aller", "pop_f_prozent_aller"]}},
        pop_m: {name: "Male", category: "Category"},
        pop_f: {name: "Female", category: "Category"},
        pop_m_prozent_aller: {name: "Male (%)", category: "Category", isRelative: true},
        pop_f_prozent_aller: {name: "Female (%)", category: "Category", isRelative: true}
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

        it("should find the button group for a statistic with specifics shown as table", () => {
            showSpecificsChart();
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");

            expect(createWrapper().findComponent(ButtonGroup).exists()).to.be.true;
        });

        it("should not find the button group for the map view", () => {
            showSpecificsChart();
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "map");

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

        it("should show the all-regions label for the specifics region grid", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({isSpecificsRegionGrid: true});

            await wrapper.vm.$nextTick();

            expect(wrapper.find(".back-overview span").text()).to.equal(wrapper.vm.$t("common:modules.statisticDashboard.backToAllRegions"));
        });

        it("should show the back to overview element for a broken down statistic in the specifics region grid", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({isSpecificsRegionGrid: true, specificOption: "gender"});

            await wrapper.vm.$nextTick();

            expect(wrapper.find(".back-overview").exists()).to.be.true;
        });

        it("should not show the back to overview element for a broken down statistic outside the specifics region grid", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({isSpecificsRegionGrid: false, specificOption: "gender"});

            await wrapper.vm.$nextTick();

            expect(wrapper.find(".back-overview").exists()).to.be.false;
        });

        it("should show the regular overview label outside the specifics region grid", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({isSpecificsRegionGrid: false});

            await wrapper.vm.$nextTick();

            expect(wrapper.find(".back-overview span").text()).to.equal(wrapper.vm.$t("common:modules.statisticDashboard.backToOverview"));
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
        it("should set showStatisticInChartOrTable to be true for the chart view", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticInChartOrTable).to.be.true;
        });
        it("should set showStatisticInChartOrTable to be true for the table view", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticInChartOrTable).to.be.true;
        });
        it("should set showStatisticInChartOrTable to be false for the map view", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "map");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticInChartOrTable).to.be.false;
        });
        it("should set showStatisticInChartOrTable to be false for an empty statistic name", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticInChartOrTable).to.be.false;
        });
        it("should set showStatisticnameInChart to be true", () => {
            const wrapper = createWrapper();

            wrapper.vm.setChosenStatisticName("name");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            setSelectedStatistics();
            expect(wrapper.vm.showStatisticnameInChart).to.be.true;
        });
        describe("displayedValueDisplay", () => {
            it("should identify a relative total statistic", () => {
                const result = StatisticDashboardControls.computed.displayedValueDisplay.call({
                    specificOption: "total",
                    currentStatistic: {key: "pop_m_prozent_aller"},
                    selectedStatistics: relativeStatistics,
                    valueDisplay: "absolute"
                });

                expect(result).to.equal("relative");
            });

            it("should identify an absolute total statistic", () => {
                const result = StatisticDashboardControls.computed.displayedValueDisplay.call({
                    specificOption: "total",
                    currentStatistic: {key: "pop_m"},
                    selectedStatistics: relativeStatistics,
                    valueDisplay: "relative"
                });

                expect(result).to.equal("absolute");
            });

            it("should identify a total statistic as absolute if no statistics are selected", () => {
                [undefined, null, {}].forEach(selectedStatistics => {
                    const result = StatisticDashboardControls.computed.displayedValueDisplay.call({
                        specificOption: "total",
                        currentStatistic: {key: "pop_m_prozent_aller"},
                        selectedStatistics,
                        valueDisplay: "relative"
                    });

                    expect(result).to.equal("absolute");
                });
            });
        });
    });

    describe("hasRelativeData", () => {
        /**
         * Shows the chart of the statistic "Population" with the specifics tag "gender", which has relative statistics.
         * @param {String[]} [keys] The keys of the selected statistics.
         * @returns {void}
         */
        function showRelativeChart (keys = Object.keys(relativeStatistics)) {
            setSelectedStatistics(relativeStatistics);
            store.commit("Modules/StatisticDashboard/setSelectedStatisticsKeys", keys);
            store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
            store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
        }

        it("should be true if a relative statistic of the specific option is selected", () => {
            showRelativeChart();

            expect(createWrapper({specificOption: "gender"}).vm.hasRelativeData).to.be.true;
        });
        it("should be false if the relative statistics are configured but not selected", () => {
            showRelativeChart(["popTotal", "pop_m", "pop_f"]);

            expect(createWrapper({specificOption: "gender"}).vm.hasRelativeData).to.be.false;
        });
        it("should be false if the specifics only contain absolute statistics", () => {
            showSpecificsChart();

            expect(createWrapper({specificOption: "gender"}).vm.hasRelativeData).to.be.false;
        });
        it("should be false for the total option", () => {
            showRelativeChart();

            expect(createWrapper({specificOption: "total"}).vm.hasRelativeData).to.be.false;
        });
        it("should be false for a specific option the statistic does not have", () => {
            showRelativeChart();

            expect(createWrapper({specificOption: "age"}).vm.hasRelativeData).to.be.false;
        });
        it("should be false if no statistic is chosen", () => {
            setSelectedStatistics(relativeStatistics);

            expect(createWrapper({specificOption: "gender"}).vm.hasRelativeData).to.be.false;
        });

        describe("watcher", () => {
            it("should switch back to absolute if the relative statistics are no longer selected", async () => {
                showRelativeChart();
                store.commit("Modules/StatisticDashboard/setValueDisplay", "relative");
                createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedStatisticsKeys", ["popTotal", "pop_m", "pop_f"]);
                await Promise.resolve();
                await Promise.resolve();

                expect(store.getters["Modules/StatisticDashboard/valueDisplay"]).to.equal("absolute");
            });
            it("should keep relative if relative statistics are still selected", async () => {
                showRelativeChart();
                store.commit("Modules/StatisticDashboard/setValueDisplay", "relative");
                createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedStatisticsKeys", ["popTotal", "pop_m", "pop_m_prozent_aller"]);
                await Promise.resolve();
                await Promise.resolve();

                expect(store.getters["Modules/StatisticDashboard/valueDisplay"]).to.equal("relative");
            });
            it("should keep absolute if the relative statistics are no longer selected", async () => {
                showRelativeChart();
                createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedStatisticsKeys", ["popTotal", "pop_m", "pop_f"]);
                await Promise.resolve();
                await Promise.resolve();

                expect(store.getters["Modules/StatisticDashboard/valueDisplay"]).to.equal("absolute");
            });
        });
    });

    describe("chart settings dropdown", () => {
        it("should be shown if the chart is shown", () => {
            showSpecificsChart();

            expect(createWrapper({showChart: true}).find("#chart-settings-button").exists()).to.be.true;
        });
        it("should not be shown if the charts are shown in the grid", () => {
            showSpecificsChart();

            expect(createWrapper({showChart: true, showGrid: true}).find("#chart-settings-button").exists()).to.be.false;
        });
        it("should disable the relative option if there is no relative data", () => {
            showSpecificsChart();
            const wrapper = createWrapper({showChart: true, specificOption: "gender"});

            expect(wrapper.find("#chart-value-display-relative").element.disabled).to.be.true;
            expect(wrapper.find("#chart-value-display-absolute").element.disabled).to.be.false;
        });
        it("should enable the relative option if there is relative data", () => {
            setSelectedStatistics(relativeStatistics);
            store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
            store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");

            expect(createWrapper({showChart: true, specificOption: "gender"}).find("#chart-value-display-relative").element.disabled).to.be.false;
        });
        it("should set the value display if an enabled option is selected", async () => {
            setSelectedStatistics(relativeStatistics);
            store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
            store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Population");
            store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");
            const wrapper = createWrapper({showChart: true, specificOption: "gender"});

            await wrapper.find("#chart-value-display-relative").trigger("change");

            expect(store.getters["Modules/StatisticDashboard/valueDisplay"]).to.equal("relative");
        });
        it("should not set the value display if the disabled relative option is triggered", async () => {
            showSpecificsChart();
            const wrapper = createWrapper({showChart: true, specificOption: "gender"});

            await wrapper.find("#chart-value-display-relative").trigger("change");

            expect(store.getters["Modules/StatisticDashboard/valueDisplay"]).to.equal("absolute");
        });
    });

    describe("specific options", () => {
        describe("specificOptions without a chosen statistic", () => {
            it("should return an empty array if no statistic is chosen", () => {
                setSelectedStatistics(specificsStatistics);

                expect(createWrapper().vm.specificOptions).to.deep.equal([]);
            });
            it("should return an empty array if the chosen statistic has no specifics", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "Male");

                expect(createWrapper().vm.specificOptions).to.deep.equal([]);
            });
        });

        describe("showSpecificOptions", () => {
            it("should be true if a specifics tag is active", () => {
                showSpecificsChart();

                expect(createWrapper().vm.showSpecificOptions).to.be.true;
            });
            it("should be false if no specifics tag is active", () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {});

                expect(createWrapper().vm.showSpecificOptions).to.be.false;
            });
            it("should be false if only tags of other statistics are active", () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {other: ["age"]});

                expect(createWrapper().vm.showSpecificOptions).to.be.false;
            });
            it("should be true if the statistic is shown as table", () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setChartTableToggle", "table");

                expect(createWrapper().vm.showSpecificOptions).to.be.true;
            });
            it("should be false if the statistic is shown in the map view", () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setChartTableToggle", "map");

                expect(createWrapper().vm.showSpecificOptions).to.be.false;
            });
            it("should be false if no statistic is chosen", () => {
                setSelectedStatistics(specificsStatistics);
                store.commit("Modules/StatisticDashboard/setChartTableToggle", "chart");

                expect(createWrapper().vm.showSpecificOptions).to.be.false;
            });
            it("should hide the button group if the last specifics tag is removed", async () => {
                showSpecificsChart();
                const wrapper = createWrapper();

                expect(wrapper.findComponent(ButtonGroup).exists()).to.be.true;

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: []});
                await wrapper.vm.$nextTick();

                expect(wrapper.findComponent(ButtonGroup).exists()).to.be.false;
            });
            it("should keep the button group if another specifics tag is still active", async () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender", "age"]});
                const wrapper = createWrapper();

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["age"]});
                await wrapper.vm.$nextTick();

                expect(wrapper.findComponent(ButtonGroup).exists()).to.be.true;
            });
        });

        describe("specificOptions watcher", () => {
            it("should reset to the total option if the tag of the selected option is removed", async () => {
                showSpecificsChart();
                const wrapper = createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: []});
                await wrapper.vm.$nextTick();

                expect(wrapper.emitted("updateSpecificOption")).to.deep.equal([["total"]]);
            });
            it("should reset to the first remaining specifics tag if the tag of the selected option is removed", async () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender", "age"]});
                const wrapper = createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["age"]});
                await wrapper.vm.$nextTick();

                expect(wrapper.emitted("updateSpecificOption")).to.deep.equal([["age"]]);
            });
            it("should not emit if the total option is selected", async () => {
                showSpecificsChart();
                const wrapper = createWrapper({specificOption: "total"});

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: []});
                await wrapper.vm.$nextTick();

                expect(wrapper.emitted("updateSpecificOption")).to.be.undefined;
            });
            it("should not emit if the selected option is still available", async () => {
                showSpecificsChart();
                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender", "age"]});
                const wrapper = createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setSelectedSpecificsTags", {popTotal: ["gender"]});
                await wrapper.vm.$nextTick();

                expect(wrapper.emitted("updateSpecificOption")).to.be.undefined;
            });
            it("should not emit if no statistic is chosen anymore", async () => {
                showSpecificsChart();
                const wrapper = createWrapper({specificOption: "gender"});

                store.commit("Modules/StatisticDashboard/setChosenStatisticName", "");
                await wrapper.vm.$nextTick();

                expect(wrapper.emitted("updateSpecificOption")).to.be.undefined;
            });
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
