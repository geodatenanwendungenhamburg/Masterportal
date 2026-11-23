Error.stackTraceLimit = 50;
import {flushPromises, shallowMount} from "@vue/test-utils";
import {isReactive, toRaw} from "vue";
import {expect} from "chai";
import {vi} from "vitest";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import {createStore} from "vuex";
import dayjs from "dayjs";
import StatisticDashboard from "@modules/statisticDashboard/components/StatisticDashboard.vue";
import StatisticDashboardControls from "@modules/statisticDashboard/components/StatisticDashboardControls.vue";
import FeatureHandler from "@modules/statisticDashboard/js/handleFeatures.js";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";
import LegendComponent from "@modules/statisticDashboard/components/StatisticDashboardLegend.vue";
import StatisticDashboardMapSettings from "@modules/statisticDashboard/components/StatisticDashboardMapSettings.vue";
import sinon from "sinon";
import fetchData from "@modules/statisticDashboard/js/fetchData.js";
import ChartProcessor from "@modules/statisticDashboard/js/chartProcessor.js";
import Overlay from "ol/Overlay.js";
import Select from "ol/interaction/Select.js";
import Feature from "ol/Feature.js";
import {Stroke, Style} from "ol/style.js";
import mapCollection from "@core/maps/js/mapCollection.js";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";

import {
    and as andFilter,
    equalTo as equalToFilter,
    or as orFilter
} from "ol/format/filter.js";
import getOAFFeature from "@shared/js/api/oaf/getOAFFeature.js";


/**
 * mocks secondary menu
 * @returns {void}
 */
function addSecondaryMenuElement () {
    const app = document.createElement("div");

    app.setAttribute("id", "mp-menu-secondaryMenu");
    document.body.append(app);
}

describe("src/modules/statisticDashboard/components/StatisticDashboard.vue", () => {
    let store, pinia, dashboardStore, wrapper, getOAFFeatureStreamStub, initializeDataStub, mapsActions;

    /**
     * Configures the given level as the only level and selects it.
     * @param {Object} level The level to select.
     * @returns {void}
     */
    function setLevel (level) {
        dashboardStore.data = [{
            levelName: "test",
            ...level,
            mappingFilter: {
                statisticsAttributes: {},
                ...level.mappingFilter
            }
        }];
        dashboardStore.selectedLevelName = "test";
    }

    /**
     * Sets up a selected level with two statistic attributes.
     * @returns {void}
     */
    function setStatisticsLevel () {
        const statisticsAttributes = {
            bev_maennlich: {name: "Bevölkerung maennlich", category: "Bevölkerung"},
            bev_weiblich: {name: "Bevölkerung weiblich", category: "Bevölkerung"}
        };

        setLevel({mappingFilter: {statisticsAttributes}});
        dashboardStore.selectedStatisticsKeys = Object.keys(statisticsAttributes);
    }

    /**
     * Selects a specifics statistic, two dates, and two regions.
     * @returns {void}
     */
    function setSpecificsGridSelections () {
        setLevel({
            mappingFilter: {
                statisticsAttributes: {
                    population: {
                        name: "Population",
                        specifics: {gender: ["male", "female"]}
                    },
                    male: {name: "Male"},
                    female: {name: "Female"}
                }
            }
        });
        dashboardStore.selectedStatisticsKeys = ["population", "male", "female"];
        dashboardStore.chosenStatisticName = "Population";
        dashboardStore.selectedDates = [
            {title: "2020", value: "2020"},
            {title: "2021", value: "2021"}
        ];
        dashboardStore.selectedRegions = [
            {title: "Hamburg", value: "Hamburg"},
            {title: "Bremen", value: "Bremen"}
        ];
    }

    /**
     * Creates a shallow-mounted wrapper of the StatisticDashboard component
     * using the Vuex and Pinia store instances.
     * @param {Object} computed Optional computed property overrides.
     * @returns {Wrapper} The Vue Test Utils wrapper for the component.
     */
    function createWrapper (computed = {}) {
        return shallowMount(StatisticDashboard, {
            computed: {...StatisticDashboard.computed, ...computed},
            global: {
                plugins: [store, pinia]
            }
        });
    }

    const sourceStub = {
            clear: sinon.stub(),
            addFeature: sinon.stub(),
            addFeatures: sinon.stub(),
            getFeatures: sinon.stub().returns([])
        },
        featureList = [
            {
                type: "Feature",
                properties: {
                    bev_maennlich: "13",
                    bev_weiblich: "12",
                    jahr: "1890",
                    ort: "Hamburg"
                },
                geometry: null
            },
            {
                type: "Feature",
                properties: {
                    bev_maennlich: "113",
                    bev_weiblich: "112",
                    jahr: "1990",
                    ort: "Hamburg"
                },
                geometry: null
            },
            {
                type: "Feature",
                properties: {
                    bev_maennlich: "93",
                    bev_weiblich: "92",
                    jahr: "1990",
                    ort: "Bremen"
                },
                geometry: null
            }
        ];

    beforeEach(() => {
        addSecondaryMenuElement();
        ({pinia} = initTestPinia());
        dashboardStore = useStatisticDashboardStore();
        dashboardStore.$patch({
            data: [{
                levelName: "test",
                mappingFilter: {
                    statisticsAttributes: {}
                }
            }],
            selectedLevelName: "test"
        });
        mapsActions = {
            addInteraction: sinon.spy(),
            removeInteraction: sinon.spy(),
            registerListener: sinon.spy(),
            unregisterListener: sinon.spy(),
            zoomToExtent: sinon.spy()
        };
        store = createStore({
            namespaced: true,
            modules: {
                Maps: {
                    namespaced: true,
                    getters: {
                        projection: () => ({
                            getCode: () => "EPSG:25832"
                        })
                    },
                    actions: {
                        ...mapsActions,
                        addNewLayerIfNotExists: () => {
                            return Promise.resolve({
                                getSource: () => sourceStub,
                                setStyle: () => sinon.stub(),
                                changed: () => undefined
                            });
                        }
                    }
                }
            }});
        // eslint-disable-next-line no-empty-function
        getOAFFeatureStreamStub = sinon.stub(getOAFFeature, "getOAFFeatureStream").returns((async function*() {})());
        initializeDataStub = sinon.stub(StatisticDashboard.methods, "initializeData");
        sinon.stub(StatisticDashboard.methods, "handleFilterSettings");
    });

    afterEach(() => {
        if (wrapper) {
            wrapper.unmount();
        }
    });

    describe("created", () => {
        it("should initialize the data of the already selected level when the component is created again", async () => {
            wrapper = createWrapper();
            await flushPromises();

            expect(initializeDataStub.calledOnce).to.be.true;
        });
        it("should select the first level and initialize its data only once via the watcher if no level is selected yet", async () => {
            dashboardStore.selectedLevelName = undefined;
            wrapper = createWrapper();
            await flushPromises();

            expect(initializeDataStub.calledOnce).to.be.true;
            expect(dashboardStore.selectedLevelName).to.equal("test");
        });
    });

    describe("keep-alive hooks", () => {
        it("should remove the hover interaction when the dashboard is deactivated", () => {
            const removeHoverInteractionStub = sinon.stub(StatisticDashboard.methods, "removeHoverInteraction");

            wrapper = createWrapper();
            StatisticDashboard.deactivated.call(wrapper.vm);

            expect(removeHoverInteractionStub.calledOnce).to.be.true;
            removeHoverInteractionStub.restore();
        });
        it("should add the hover interaction again when the dashboard is activated with an existing layer", () => {
            const addHoverInteractionStub = sinon.stub(StatisticDashboard.methods, "addHoverInteraction");

            wrapper = createWrapper();
            addHoverInteractionStub.resetHistory();
            wrapper.vm.layer = {};
            wrapper.vm.hoverInteraction = null;
            StatisticDashboard.activated.call(wrapper.vm);

            expect(addHoverInteractionStub.calledOnce).to.be.true;
            addHoverInteractionStub.restore();
        });
        it("should not add the hover interaction when the dashboard is activated without layer or with an existing interaction", () => {
            const addHoverInteractionStub = sinon.stub(StatisticDashboard.methods, "addHoverInteraction");

            wrapper = createWrapper();
            addHoverInteractionStub.resetHistory();
            wrapper.vm.layer = undefined;
            StatisticDashboard.activated.call(wrapper.vm);
            wrapper.vm.layer = {};
            wrapper.vm.hoverInteraction = {};
            StatisticDashboard.activated.call(wrapper.vm);

            expect(addHoverInteractionStub.notCalled).to.be.true;
            addHoverInteractionStub.restore();
        });
        it("should remove the hover interaction and the overlay before unmount", () => {
            const removeHoverInteractionStub = sinon.stub(StatisticDashboard.methods, "removeHoverInteraction"),
                removeHoverOverlayStub = sinon.stub(StatisticDashboard.methods, "removeHoverOverlay");

            wrapper = createWrapper();
            wrapper.unmount();

            expect(removeHoverInteractionStub.calledOnce).to.be.true;
            expect(removeHoverOverlayStub.calledOnce).to.be.true;
            removeHoverInteractionStub.restore();
            removeHoverOverlayStub.restore();
        });
    });
    describe("showAggregatedView", () => {
        let warnStub;

        beforeEach(() => {
            warnStub = sinon.stub(console, "warn");
            setLevel({mappingFilter: {statisticsAttributes: {
                popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM", "popMissing"]}},
                popM: {name: "Male", category: "Pop"}
            }}});
        });

        afterEach(() => {
            warnStub.restore();
        });

        it("should warn about missing specific statistics on creation if showAggregatedView is enabled", () => {
            dashboardStore.showAggregatedView = true;
            wrapper = createWrapper();

            expect(warnStub.calledWithMatch("\"popMissing\"")).to.be.true;
        });

        it("should not warn about missing specific statistics if showAggregatedView is disabled", () => {
            wrapper = createWrapper();

            expect(warnStub.calledWithMatch("\"popMissing\"")).to.be.false;
        });

        it("should reset the selected specifics tags on resetAll", () => {
            wrapper = createWrapper();
            dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};

            wrapper.vm.resetAll();

            expect(dashboardStore.selectedSpecificsTags).to.deep.equal({});
        });

        it("should reset the selected specifics tags on resetLevel", () => {
            wrapper = createWrapper();
            dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};

            wrapper.vm.resetLevel();

            expect(dashboardStore.selectedSpecificsTags).to.deep.equal({});
        });
    });

    describe("Component DOM", () => {
        it("Level name as switch button should not exist", () => {
            wrapper = createWrapper();

            expect(wrapper.find(".level-switch").exists()).to.be.false;
        });

        it("The legend component should not exist", () => {
            wrapper = createWrapper();

            expect(wrapper.findComponent(LegendComponent).exists()).to.be.false;
        });

        it("The legend component should exist", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "map";
            await wrapper.setData({
                statisticsData: {"Statistik": {}}
            });
            dashboardStore.isFeatureLoaded = true;
            await wrapper.vm.$nextTick();
            expect(wrapper.findComponent(LegendComponent).exists()).to.be.true;
        });

        it("The StatisticDashboardMapSettings component should not exist", async () => {
            wrapper = createWrapper();

            expect(wrapper.findComponent(StatisticDashboardMapSettings).exists()).to.be.false;
        });

        it("The StatisticDashboardMapSettings component should exist", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "map";
            await wrapper.setData({
                statisticsData: {"Statistik": {}}
            });
            dashboardStore.isFeatureLoaded = true;
            await wrapper.vm.$nextTick();

            expect(wrapper.findComponent(StatisticDashboardMapSettings).exists()).to.be.true;
        });

        it("should render filter search field if showLimitView is true", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "chart";
            dashboardStore.isFeatureLoaded = true;
            await wrapper.setData({
                showLimitView: true
            });
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".filtered-areas").exists()).to.be.true;
        });
        it("should render the loading spinner while the reference data is not loaded", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.isFeatureLoaded = false;
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".statistic-dashboard-loading").exists()).to.be.true;
        });
        it("should not render the loading spinner if the reference data is loaded", async () => {
            wrapper = createWrapper();

            await wrapper.setData({loadedFilterData: true});

            expect(wrapper.find(".statistic-dashboard-loading").exists()).to.be.false;
        });
        it("should render info text, if no statistical data is available", async () => {
            wrapper = createWrapper();

            await wrapper.setData({statisticsData: undefined});

            expect(wrapper.find(".bi-info-circle").exists()).to.be.true;
        });
        it("should not render info text, if statistical data is available", async () => {
            wrapper = createWrapper();
            const statData = {
                "Arbeitslose": {
                    "Herzogtum Lauenburg": {
                        "2020": 5785,
                        "2021": 5603
                    },
                    "Harburg": {
                        "2020": 6166,
                        "2021": 6186
                    }
                },
                "Arbeitslose 15 bis unter 25 Jahre": {
                    "Herzogtum Lauenburg": {
                        "2020": 643,
                        "2021": 597
                    },
                    "Harburg": {
                        "2020": 670,
                        "2021": 591
                    }
                }
            };

            await wrapper.setData({statisticsData: statData});

            expect(wrapper.find(".no-data-content").exists()).to.be.false;
        });

        it("should not find a statistic-name-subtitle element", () => {
            // eslint-disable-next-line no-shadow
            const wrapper = shallowMount(StatisticDashboard, {
                global: {
                    plugins: [store, pinia]
                }
            });

            expect(wrapper.find(".statistic-name-subtitle").exists()).to.be.false;
        });

        it("should find a statistic-name-subtitle element", async () => {
            wrapper = createWrapper();

            await wrapper.setData({tableData: [{foo: {}}], referenceSubTitle: "title"});
            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "table";
            dashboardStore.isFeatureLoaded = true;
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".statistic-name-subtitle").exists()).to.be.true;
        });

        it("should render none IconButton", async () => {
            wrapper = createWrapper();

            await wrapper.setData({showGrid: false});
            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "table";
            dashboardStore.isFeatureLoaded = true;
            await wrapper.vm.$nextTick();

            expect(wrapper.findAllComponents({name: "IconButton"}).length).to.equal(1);
        });

        it("should render a DropdownAutocomplete component", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.chartTableToggle = "chart";
            dashboardStore.isFeatureLoaded = true;
            await wrapper.setData({
                showLimitView: true
            });

            expect(wrapper.findComponent({name: "DropdownAutocomplete"}).exists()).to.be.true;
        });

        it("should not render AlertMessage component", () => {
            wrapper = createWrapper();

            expect(wrapper.findComponent({name: "AlertMessage"}).exists()).to.be.false;
        });

        it("should render AlertMessage component", async () => {
            wrapper = createWrapper();

            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.isFeatureLoaded = true;
            dashboardStore.chartTableToggle = "map";
            dashboardStore.chosenStatisticName = "all";
            await wrapper.vm.$nextTick();

            expect(wrapper.findComponent({name: "AlertMessage"}).exists()).to.be.true;
        });

        it("should not render TableComponent component", () => {
            wrapper = createWrapper();

            expect(wrapper.findComponent({name: "TableComponent"}).exists()).to.be.false;
        });

        it("should not render TableComponent component if there are no reference value with specific statistic", () => {
            wrapper = createWrapper();

            dashboardStore.chartTableToggle = "table";

            expect(wrapper.findComponent({name: "TableComponent"}).exists()).to.be.false;
        });

        it("should not render TableComponent component if there are reference value with specific statistic", async () => {
            wrapper = createWrapper();

            dashboardStore.chartTableToggle = "table";
            dashboardStore.selectedReferenceData = {type: "region", value: "refRegion"};
            await wrapper.setData({specificOption: "gender"});

            expect(wrapper.findComponent({name: "TableComponent"}).exists()).to.be.false;
        });

        it("should render AlertMessage component if there are reference value with specific statistic", async () => {
            wrapper = createWrapper();

            dashboardStore.chartTableToggle = "table";
            dashboardStore.selectedReferenceData = {type: "region", value: "refRegion"};
            dashboardStore.selectedDates = [{value: "too"}];
            dashboardStore.selectedRegions = [{value: "too"}];
            dashboardStore.selectedStatisticsKeys = ["key1"];
            dashboardStore.isFeatureLoaded = true;
            await wrapper.setData({specificOption: "gender"});

            expect(wrapper.findComponent({name: "AlertMessage"}).exists()).to.be.true;
        });
    });

    describe("computed properties", () => {
        describe("differenceWithSpecific", () => {
            it("should return false there is no selected reference data", () => {
                wrapper = createWrapper();
                wrapper.vm.selectedReferenceData = undefined;

                expect(wrapper.vm.differenceWithSpecific).to.be.false;
            });

            it("should return false if the specific option is not a string or 'total'", async () => {
                wrapper = createWrapper();
                wrapper.vm.selectedReferenceData = {type: "region", value: "refRegion"};
                wrapper.setData({specificOption: undefined});
                expect(wrapper.vm.differenceWithSpecific).to.be.false;
                wrapper.setData({specificOption: "total"});
                expect(wrapper.vm.differenceWithSpecific).to.be.false;
            });

            it("should return true if the difference mode is on with non-'total' string's specific option ", () => {
                wrapper = createWrapper();
                wrapper.vm.selectedReferenceData = {type: "region", value: "refRegion"};
                wrapper.setData({specificOption: "gender"});

                expect(wrapper.vm.differenceWithSpecific).to.be.true;
            });
        });
        describe("tableModalSubtitle", () => {
            it("should return an empty string if no specific option is chosen", async () => {
                wrapper = createWrapper();

                await wrapper.setData({specificOption: "total"});
                expect(wrapper.vm.tableModalSubtitle).to.equal("");

                await wrapper.setData({specificOption: ""});
                expect(wrapper.vm.tableModalSubtitle).to.equal("");

                await wrapper.setData({specificOption: undefined});
                expect(wrapper.vm.tableModalSubtitle).to.equal("");
            });
            it("should return the subtitle for the chosen specific option", async () => {
                wrapper = createWrapper();

                await wrapper.setData({specificOption: "Geschlecht"});
                expect(wrapper.vm.tableModalSubtitle).to.equal("common:modules.statisticDashboard.tableModalSubtitle");
            });
        });
        describe("statisticForStepValues", () => {
            it("should return expected statistic data", () => {
                wrapper = createWrapper();
                wrapper.setData({statisticsData: {statName: {regionName: {}}}});
                wrapper.vm.chosenStatisticName = "statName";

                expect(wrapper.vm.statisticForStepValues).to.deep.equal({regionName: {}});
            });
            it("should filter out reference region", () => {
                wrapper = createWrapper();
                wrapper.setData({statisticsData: {statName: {"refRegion": {}, "otherRegion": {}}}});
                wrapper.vm.chosenStatisticName = "statName";
                wrapper.vm.selectedReferenceData = {type: "region", value: "refRegion"};

                expect(wrapper.vm.statisticForStepValues).to.deep.equal({"otherRegion": {}});
            });
            it("should return the data of the specific statistic selected for the map", async () => {
                dashboardStore.chosenStatisticName = "statName";
                wrapper = createWrapper();
                await wrapper.setData({
                    statisticsData: {statName: {regionName: {"2020": 10}}, specificName: {regionName: {"2020": 4}}},
                    selectedMapStatisticName: "specificName"
                });

                expect(wrapper.vm.statisticForStepValues).to.deep.equal({regionName: {"2020": 4}});
            });
        });

        describe("mapStatisticName", () => {
            it("should return the specific statistic selected for the map", async () => {
                wrapper = createWrapper();
                await wrapper.setData({selectedMapStatisticName: "Female"});

                expect(wrapper.vm.mapStatisticName).to.equal("Female");
            });
            it("should return the chosen statistic if no specific statistic is selected for the map", () => {
                dashboardStore.chosenStatisticName = "Population";
                wrapper = createWrapper();

                expect(wrapper.vm.mapStatisticName).to.equal("Population");
            });
        });

        describe("defaultMapStatisticName", () => {
            const context = {
                chosenStatisticName: "Population",
                isSpecificsRegionGrid: true,
                specificsChartNames: ["Female", "Male"],
                statisticsData: {Female: {}, Male: {}}
            };

            it("should return the first specific statistic in the grid by region", () => {
                expect(StatisticDashboard.computed.defaultMapStatisticName.call(context)).to.equal("Female");
            });
            it("should skip specific statistics without data", () => {
                expect(StatisticDashboard.computed.defaultMapStatisticName.call({...context, statisticsData: {Male: {}}})).to.equal("Male");
            });
            it("should return the chosen statistic if there is no data or no grid by region", () => {
                expect(StatisticDashboard.computed.defaultMapStatisticName.call({...context, statisticsData: undefined})).to.equal("Population");
                expect(StatisticDashboard.computed.defaultMapStatisticName.call({...context, isSpecificsRegionGrid: false})).to.equal("Population");
            });
        });

        describe("isGroupedSpecificsTable", () => {
            it("should return true for the specifics table in the grid by region", () => {
                expect(StatisticDashboard.computed.isGroupedSpecificsTable.call({isSpecificsTable: true, isSpecificsRegionGrid: true})).to.be.true;
            });
            it("should return false otherwise", () => {
                expect(StatisticDashboard.computed.isGroupedSpecificsTable.call({isSpecificsTable: true, isSpecificsRegionGrid: false})).to.be.false;
                expect(StatisticDashboard.computed.isGroupedSpecificsTable.call({isSpecificsTable: false, isSpecificsRegionGrid: true})).to.be.false;
            });
        });

        describe("groupedSpecificsTitleColumn", () => {
            it("should return the translated column name with the specific option", () => {
                const $t = sinon.stub().returns("Gebiet/Geschlecht");

                expect(StatisticDashboard.computed.groupedSpecificsTitleColumn.call({$t, specificOption: "Geschlecht"})).to.equal("Gebiet/Geschlecht");
                expect($t.calledOnceWith("common:modules.statisticDashboard.regionBySpecific", {specific: "Geschlecht"})).to.be.true;
            });
        });

        describe("groupedTableSelection", () => {
            it("should mark the statistic shown on the map in the grouped table", () => {
                const result = StatisticDashboard.computed.groupedTableSelection.call({
                    isGroupedSpecificsTable: true,
                    mapStatisticName: "Female",
                    $t: key => key
                });

                expect(result).to.deep.equal({
                    selectedRowHeader: "Female",
                    selectionIcon: {icon: "bi-map", label: "common:modules.statisticDashboard.shownOnMap"}
                });
            });
            it("should return an empty object for tables which are not grouped", () => {
                expect(StatisticDashboard.computed.groupedTableSelection.call({isGroupedSpecificsTable: false})).to.deep.equal({});
            });
        });

        describe("selectedStatisticsNames", () => {
            it("should return an empty array", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.selectedStatisticsNames).to.be.an("array").that.is.empty;
            });
            it("should return the correct statistic names", () => {
                setStatisticsLevel();
                wrapper = createWrapper();

                expect(wrapper.vm.selectedStatisticsNames).to.deep.equal(["Bevölkerung maennlich", "Bevölkerung weiblich"]);
            });
        });
        describe("specificsChartNames", () => {
            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM", "popF", "popX"]}},
                    popM: {name: "Male", category: "Pop"},
                    popF: {name: "Female", category: "Pop"},
                    popX: {name: "Unselected", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM", "popF"];
                dashboardStore.chosenStatisticName = "Population";
            });

            it("should return the names of the selected specific statistics for the chosen option", () => {
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.deep.equal(["Male", "Female"]);
            });
            it("should return an empty array for the total option", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.specificsChartNames).to.be.an("array").that.is.empty;
            });
            it("should return an empty array if the chosen statistic has no such option", () => {
                wrapper = createWrapper();
                wrapper.vm.specificOption = "age";

                expect(wrapper.vm.specificsChartNames).to.be.an("array").that.is.empty;
            });
            it("should return an empty array if no statistic is chosen", () => {
                dashboardStore.chosenStatisticName = "";
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.be.an("array").that.is.empty;
            });
        });

        describe("defaultSpecificOption", () => {
            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"], age: ["popOld"]}},
                    popM: {name: "Male", category: "Pop"},
                    popOld: {name: "Old", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM", "popOld"];
                dashboardStore.chosenStatisticName = "Population";
            });

            it("should return the first active tag in the order of the specifics", () => {
                dashboardStore.selectedSpecificsTags = {popTotal: ["age", "gender"]};
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOption).to.equal("gender");
            });
            it("should return total if no tag is active", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOption).to.equal("total");
            });
            it("should return total if only tags of other statistics are active", () => {
                dashboardStore.selectedSpecificsTags = {other: ["age"]};
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOption).to.equal("total");
            });
            it("should return total if no statistic is chosen", () => {
                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                dashboardStore.chosenStatisticName = "";
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOption).to.equal("total");
            });
        });

        describe("defaultSpecificOptionOfStatistic", () => {
            it("should return the chosen statistic name with its default specific option", () => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"]}},
                    popM: {name: "Male", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM"];
                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                dashboardStore.chosenStatisticName = "Population";
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOptionOfStatistic).to.deep.equal({statisticName: "Population", option: "gender"});
            });
            it("should return total as option if no statistic is chosen", () => {
                dashboardStore.chosenStatisticName = "";
                wrapper = createWrapper();

                expect(wrapper.vm.defaultSpecificOptionOfStatistic).to.deep.equal({statisticName: "", option: "total"});
            });
        });

        describe("specificsTableData and groupedSpecificsTableData", () => {
            const statisticsData = {
                Population: {"Hamburg": {"2020": 30, "2021": 31}},
                Male: {"Hamburg": {"2020": 10, "2021": 12}, "Bremen": {"2020": 11, "2021": 13}},
                Female: {"Hamburg": {"2020": 20, "2021": 22}, "Bremen": {"2020": 21, "2021": 23}}
            };

            beforeEach(() => {
                setSpecificsGridSelections();
            });

            it("should return the specifics grouped by region for multiple dates and regions", () => {
                wrapper = createWrapper();
                wrapper.vm.statisticsData = statisticsData;
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsTableData).to.deep.equal([{
                    headers: [
                        {name: "common:modules.statisticDashboard.regionBySpecific", index: 0},
                        {name: "2021", index: 1},
                        {name: "2020", index: 2}
                    ],
                    items: [
                        {"id": "Hamburg", "Gebiet": "Hamburg", "common:modules.statisticDashboard.regionBySpecific": "Male", "2021": 12, "2020": 10},
                        {"id": "Hamburg", "Gebiet": "Hamburg", "common:modules.statisticDashboard.regionBySpecific": "Female", "2021": 22, "2020": 20},
                        {"id": "Bremen", "Gebiet": "Bremen", "common:modules.statisticDashboard.regionBySpecific": "Male", "2021": 13, "2020": 11},
                        {"id": "Bremen", "Gebiet": "Bremen", "common:modules.statisticDashboard.regionBySpecific": "Female", "2021": 23, "2020": 21}
                    ]
                }]);
                expect(wrapper.vm.specificsTableData).to.equal(wrapper.vm.groupedSpecificsTableData);
            });
            it("should return the ungrouped specifics table for a single date", () => {
                dashboardStore.selectedDates = [{title: "2020", value: "2020"}];
                wrapper = createWrapper();
                wrapper.vm.statisticsData = statisticsData;
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsTableData).to.deep.equal(wrapper.vm.getSpecificsTableData(statisticsData, ["Male", "Female"]));
                expect(wrapper.vm.specificsTableData).to.not.equal(wrapper.vm.groupedSpecificsTableData);
            });
            it("should return an empty array for the total option", () => {
                wrapper = createWrapper();
                wrapper.vm.statisticsData = statisticsData;

                expect(wrapper.vm.specificsTableData).to.be.an("array").that.is.empty;
            });
            it("should return an empty array if there is no statistics data", () => {
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsTableData).to.be.an("array").that.is.empty;
                expect(wrapper.vm.groupedSpecificsTableData).to.be.an("array").that.is.empty;
            });
        });

        describe("specificsChartNames with relative statistics", () => {
            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["pop_m", "pop_f", "pop_m_prozent_aller", "pop_f_prozent_aller"]}},
                    pop_m: {name: "Male", category: "Pop"},
                    pop_f: {name: "Female", category: "Pop"},
                    pop_m_prozent_aller: {name: "Male (%)", category: "Pop", isRelative: true},
                    pop_f_prozent_aller: {name: "Female (%)", category: "Pop", isRelative: true}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "pop_m", "pop_f", "pop_m_prozent_aller", "pop_f_prozent_aller"];
                dashboardStore.chosenStatisticName = "Population";
            });

            it("should only return the absolute statistics if the absolute values are shown", () => {
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.deep.equal(["Male", "Female"]);
            });
            it("should only return the relative statistics if the relative values are shown", () => {
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.deep.equal(["Male (%)", "Female (%)"]);
            });
            it("should return an empty array if the relative values are shown but no relative statistic is selected", () => {
                dashboardStore.selectedStatisticsKeys = ["popTotal", "pop_m", "pop_f"];
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.be.an("array").that.is.empty;
            });
            it("should not return a relative statistic that is not selected", () => {
                dashboardStore.selectedStatisticsKeys = ["popTotal", "pop_m", "pop_f", "pop_m_prozent_aller"];
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.specificsChartNames).to.deep.equal(["Male (%)"]);
            });
            it("should return an empty array for the total option, whatever is shown", () => {
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper();

                expect(wrapper.vm.specificsChartNames).to.be.an("array").that.is.empty;
            });
        });

        describe("isLineChart", () => {
            it("should be false for less than two selected dates", () => {
                dashboardStore.selectedDates = [{title: "date1", value: "date1"}];
                wrapper = createWrapper();

                expect(wrapper.vm.isLineChart).to.be.false;
            });
            it("should be true for two selected dates", () => {
                dashboardStore.selectedDates = [{title: "date1", value: "date1"}, {title: "date2", value: "date2"}];
                wrapper = createWrapper();

                expect(wrapper.vm.isLineChart).to.be.true;
            });
        });

        describe("differenceChartColors", () => {
            it("should return the configured colors as rgba strings", () => {
                dashboardStore.colorScheme = {differenceCharts: [[0, 0, 255, 0.5], [255, 255, 0, 1]]};
                wrapper = createWrapper();

                expect(wrapper.vm.differenceChartColors).to.deep.equal(["rgba(0, 0, 255, 0.5)", "rgba(255, 255, 0, 1)"]);
            });
            it("should return undefined if the color scheme has no difference colors", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.differenceChartColors).to.be.undefined;
            });
            it("should return an empty array if the configured colors are empty", () => {
                dashboardStore.colorScheme = {differenceCharts: []};
                wrapper = createWrapper();

                expect(wrapper.vm.differenceChartColors).to.deep.equal([]);
            });
        });
        describe("isSpecificsRegionGrid", () => {
            it("should be true when specifics, multiple dates, and multiple regions are selected", () => {
                setSpecificsGridSelections();
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                expect(wrapper.vm.isSpecificsRegionGrid).to.be.true;
            });
            it("should be false if any grid condition is missing", () => {
                setSpecificsGridSelections();
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                dashboardStore.selectedDates = [
                    {title: "2020", value: "2020"}
                ];
                expect(wrapper.vm.isSpecificsRegionGrid).to.be.false;

                dashboardStore.selectedDates = [
                    {title: "2020", value: "2020"},
                    {title: "2021", value: "2021"}
                ];
                dashboardStore.selectedRegions = [
                    {title: "Hamburg", value: "Hamburg"}
                ];
                expect(wrapper.vm.isSpecificsRegionGrid).to.be.false;

                dashboardStore.selectedRegions = [
                    {title: "Hamburg", value: "Hamburg"},
                    {title: "Bremen", value: "Bremen"}
                ];
                wrapper.vm.specificOption = "total";
                expect(wrapper.vm.isSpecificsRegionGrid).to.be.false;
            });
        });
        describe("activeTableData", () => {
            const specificsTableData = [{headers: [], items: ["specifics"]}],
                chosenTableData = [{headers: [], items: ["chosen"]}];

            it("should return the specifics table data if the specifics table is shown", async () => {
                wrapper = createWrapper({isSpecificsTable: () => true, specificsTableData: () => specificsTableData});
                await wrapper.setData({chosenTableData});

                expect(wrapper.vm.activeTableData).to.deep.equal(specificsTableData);
            });
            it("should return the chosen table data if the specifics table is not shown", async () => {
                wrapper = createWrapper({isSpecificsTable: () => false, specificsTableData: () => specificsTableData});
                await wrapper.setData({chosenTableData});

                expect(wrapper.vm.activeTableData).to.deep.equal(chosenTableData);
            });
        });
        describe("tableKeyPrefix", () => {
            it("should contain the specific option and the value display for the specifics table", async () => {
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper({isSpecificsTable: () => true});
                await wrapper.setData({specificOption: "gender"});

                expect(wrapper.vm.tableKeyPrefix).to.equal("specifics-gender-relative");
            });
            it("should return the static prefix for the regular table", () => {
                wrapper = createWrapper({isSpecificsTable: () => false});

                expect(wrapper.vm.tableKeyPrefix).to.equal("statistic");
            });
        });
        describe("tableBindings", () => {
            beforeEach(() => {
                dashboardStore.chosenStatisticName = "Population";
                dashboardStore.addTotalCount = true;
                dashboardStore.valueDisplay = "absolute";
            });

            it("should return the props of the specifics table with selectable columns and without export and fixed data", () => {
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => false});
                const result = wrapper.vm.tableBindings;

                expect(result.title).to.equal("Population");
                expect(result.groupBy).to.equal("");
                expect(result.exportData).to.be.false;
                expect(result.totalProp.enabled).to.be.true;
                expect(result.selectMode).to.equal("column");
                expect(result.lazyRows).to.be.true;
                expect(result).to.not.have.any.keys("fixedColumnWithOrder", "fixedRow", "fixedBottomData");
            });
            it("should group the specifics table by region for multiple dates and regions", () => {
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => true});

                expect(wrapper.vm.tableBindings.groupBy).to.equal("Gebiet");
            });
            it("should bind the selected date for regular and grouped specifics tables", async () => {
                wrapper = createWrapper({isSpecificsTable: () => false});
                await wrapper.setData({selectedColumn: "2021", selectedMapStatisticName: "Female"});

                expect(wrapper.vm.tableBindings.selectedColumn).to.equal("2021");

                wrapper.unmount();
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => true});
                await wrapper.setData({selectedColumn: "2021", selectedMapStatisticName: "Female"});

                expect(wrapper.vm.tableBindings.selectedColumn).to.equal("2021");
            });
            it("should bind the selected statistic instead of the date for ungrouped specifics tables", async () => {
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => false});
                await wrapper.setData({selectedColumn: "2021", selectedMapStatisticName: "Female"});

                expect(wrapper.vm.tableBindings.selectedColumn).to.equal("Female");
            });
            it("should disable the total row of the specifics table for relative values", () => {
                dashboardStore.valueDisplay = "relative";
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => false});

                expect(wrapper.vm.tableBindings.totalProp.enabled).to.be.false;
            });
            it("should return the props of the regular table", () => {
                const fixedData = {items: ["fixed"]};

                wrapper = createWrapper({isSpecificsTable: () => false});
                wrapper.vm.tableData = [{}];
                wrapper.vm.exportTableData = [["foo"]];
                wrapper.vm.fixedColumn = "fixedColumn";
                wrapper.vm.fixedRow = "fixedRow";
                wrapper.vm.testFixedData = fixedData;
                const result = wrapper.vm.tableBindings;

                expect(result.title).to.equal("Population");
                expect(result.exportData).to.deep.equal([["foo"]]);
                expect(result.fixedColumnWithOrder).to.equal("fixedColumn");
                expect(result.fixedRow).to.equal("fixedRow");
                expect(result.fixedBottomData).to.deep.equal(fixedData);
                expect(result.totalProp.enabled).to.be.true;
                expect(result.selectMode).to.equal("column");
            });
            it("should return an empty title for the regular table if a reference subtitle is set", async () => {
                wrapper = createWrapper({isSpecificsTable: () => false});
                await wrapper.setData({tableData: [{}], referenceSubTitle: "reference"});

                expect(wrapper.vm.tableBindings.title).to.equal("");
            });
        });
        describe("statisticsForChartUpdate", () => {
            const context = {
                selectedStatisticsNames: ["Population", "Employment"],
                statisticNameOfChart: ["Population"],
                showGrid: true
            };

            it("should return all selected statistics in the statistics grid", () => {
                const result = StatisticDashboard.computed.statisticsForChartUpdate.call({
                    ...context,
                    isSpecificsRegionGrid: false
                });

                expect(result).to.deep.equal(context.selectedStatisticsNames);
            });

            it("should return the current statistic in the region grid", () => {
                const result = StatisticDashboard.computed.statisticsForChartUpdate.call({
                    ...context,
                    isSpecificsRegionGrid: true
                });

                expect(result).to.deep.equal(context.statisticNameOfChart);
            });
        });
    });
    describe("watchers", () => {
        describe("map statistic", () => {
            it("should update the map if another statistic with data is shown on it", async () => {
                wrapper = createWrapper();
                wrapper.vm.layer = {};
                await wrapper.setData({statisticsData: {Female: {}}});
                const updateMapStatistic = sinon.stub(wrapper.vm, "updateMapStatistic");

                await wrapper.setData({selectedMapStatisticName: "Female"});

                expect(updateMapStatistic.calledOnce).to.be.true;
            });
            it("should not update the map if there is no layer", () => {
                const updateMapStatistic = sinon.spy();

                StatisticDashboard.watch.mapStatisticName.call({layer: undefined, statisticsData: {Female: {}}, updateMapStatistic}, "Female");

                expect(updateMapStatistic.notCalled).to.be.true;
            });
            it("should only update the style of the map if there is no data of the statistic", async () => {
                wrapper = createWrapper();
                wrapper.vm.layer = {};
                const updateMapStatistic = sinon.stub(wrapper.vm, "updateMapStatistic"),
                    updateFeatureStyle = sinon.stub(wrapper.vm, "updateFeatureStyle");

                await wrapper.setData({selectedMapStatisticName: "Female"});

                expect(updateMapStatistic.notCalled).to.be.true;
                expect(updateFeatureStyle.calledOnce).to.be.true;
            });
            it("should update the style of the map if the overview of all statistics is shown", () => {
                const updateMapStatistic = sinon.spy(),
                    updateFeatureStyle = sinon.spy();

                StatisticDashboard.watch.mapStatisticName.call({layer: {}, statisticsData: {Female: {}}, selectedColumn: "2023", selectedReferenceData: undefined, updateMapStatistic, updateFeatureStyle}, "all");

                expect(updateMapStatistic.notCalled).to.be.true;
                expect(updateFeatureStyle.calledOnceWith("2023", undefined)).to.be.true;
            });
            it("should show the default statistic on the map again if the grid by region is switched", async () => {
                wrapper = createWrapper({
                    specificsChartNames: () => [],
                    isSpecificsRegionGrid () {
                        return this.specificOption !== "total";
                    }
                });
                const resetMapStatistic = sinon.stub(wrapper.vm, "resetMapStatistic");

                await wrapper.setData({specificOption: "age"});

                expect(resetMapStatistic.calledOnce).to.be.true;
            });
            it("should show the default statistic on the map again if the shown specific statistics change", async () => {
                wrapper = createWrapper({
                    specificsChartNames () {
                        return this.specificOption === "total" ? [] : ["Female"];
                    },
                    isSpecificsRegionGrid: () => false
                });
                const resetMapStatistic = sinon.stub(wrapper.vm, "resetMapStatistic");

                await wrapper.setData({specificOption: "age"});

                expect(resetMapStatistic.calledOnce).to.be.true;
            });
            it("should reset the specific statistic of the map if chosenStatisticName is changed", async () => {
                wrapper = createWrapper();
                sinon.stub(wrapper.vm, "getTableData");
                sinon.stub(wrapper.vm, "handleChartData");

                await wrapper.setData({statisticsData: {foo: {}}, selectedMapStatisticName: "Female"});
                dashboardStore.chosenStatisticName = "foo";
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.selectedMapStatisticName).to.be.undefined;
            });
        });

        it("should reset the specific option to total if chosenStatisticName is changed", async () => {
            wrapper = createWrapper();
            sinon.stub(wrapper.vm, "getTableData");
            sinon.stub(wrapper.vm, "handleChartData");

            await wrapper.setData({statisticsData: {foo: {}}, specificOption: "gender"});
            dashboardStore.chosenStatisticName = "foo";
            await wrapper.vm.$nextTick();

            expect(wrapper.vm.specificOption).to.equal("total");
        });

        it("should set the first active specifics tag if chosenStatisticName is changed", async () => {
            setLevel({mappingFilter: {statisticsAttributes: {
                popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"], age: ["popOld"]}},
                popM: {name: "Male", category: "Pop"},
                popOld: {name: "Old", category: "Pop"}
            }}});
            dashboardStore.selectedStatisticsKeys = ["popTotal", "popM", "popOld"];
            dashboardStore.selectedSpecificsTags = {popTotal: ["age", "gender"]};
            wrapper = createWrapper();
            sinon.stub(wrapper.vm, "getTableData");
            sinon.stub(wrapper.vm, "handleChartData");

            dashboardStore.chosenStatisticName = "Population";
            await wrapper.vm.$nextTick();

            expect(wrapper.vm.specificOption).to.equal("gender");
        });

        describe("chosenStatisticName from the overview", () => {
            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"]}},
                    popM: {name: "Male", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM"];
                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                dashboardStore.chosenStatisticName = "all";
                wrapper = createWrapper();
                sinon.stub(wrapper.vm, "getTableData");
                sinon.stub(wrapper.vm, "handleChartData");
            });

            it("should set the specific option to total if the statistic is chosen by clicking its chart", async () => {
                wrapper.vm.handleSelectStatisticChart();
                dashboardStore.chosenStatisticName = "Population";
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.specificOption).to.equal("total");
                expect(wrapper.vm.showTotalOfChosenStatistic).to.be.false;
            });

            it("should set the first active specifics tag if the statistic is chosen without clicking its chart", async () => {
                dashboardStore.chosenStatisticName = "Population";
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.specificOption).to.equal("gender");
            });
        });

        it("should set the first active specifics tag if a tag is activated", async () => {
            setLevel({mappingFilter: {statisticsAttributes: {
                popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"]}},
                popM: {name: "Male", category: "Pop"}
            }}});
            dashboardStore.selectedStatisticsKeys = ["popTotal", "popM"];
            dashboardStore.chosenStatisticName = "Population";
            wrapper = createWrapper();
            sinon.stub(wrapper.vm, "checkFilterSettings");

            expect(wrapper.vm.specificOption).to.equal("total");

            dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
            await wrapper.vm.$nextTick();

            expect(wrapper.vm.specificOption).to.equal("gender");
        });

        describe("activeSpecificTags watcher", () => {
            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM"], age: ["popOld"]}},
                    popM: {name: "Male", category: "Pop"},
                    popOld: {name: "Old", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM", "popOld"];
                dashboardStore.selectedSpecificsTags = {popTotal: ["gender", "age"]};
                dashboardStore.chosenStatisticName = "Population";
            });

            it("should switch to the first remaining tag if the tag of the chosen option is deactivated", async () => {
                const component = createWrapper();

                wrapper = component;
                sinon.stub(component.vm, "checkFilterSettings");
                await component.setData({specificOption: "age"});

                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                await component.vm.$nextTick();

                expect(component.vm.specificOption).to.equal("gender");
            });
            it("should switch to total if the last tag is deactivated", async () => {
                const component = createWrapper();

                wrapper = component;
                sinon.stub(component.vm, "checkFilterSettings");
                await component.setData({specificOption: "age"});

                dashboardStore.selectedSpecificsTags = {};
                await component.vm.$nextTick();

                expect(component.vm.specificOption).to.equal("total");
            });
            it("should keep the chosen option if another tag is deactivated", async () => {
                const component = createWrapper();

                wrapper = component;
                sinon.stub(component.vm, "checkFilterSettings");
                await component.setData({specificOption: "gender"});

                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                await component.vm.$nextTick();

                expect(component.vm.specificOption).to.equal("gender");
            });
            it("should keep the total option if a tag is deactivated", async () => {
                const component = createWrapper();

                wrapper = component;
                sinon.stub(component.vm, "checkFilterSettings");
                await component.setData({specificOption: "total"});

                dashboardStore.selectedSpecificsTags = {popTotal: ["gender"]};
                await component.vm.$nextTick();

                expect(component.vm.specificOption).to.equal("total");
            });
        });

        it("should not change the specific option if chosenStatisticName is not changed", async () => {
            wrapper = createWrapper();

            await wrapper.setData({specificOption: "gender"});
            await wrapper.vm.$nextTick();

            expect(wrapper.vm.specificOption).to.equal("gender");
        });
        it("should not call 'checkFilterSettings' if selectedReferenceData is changed", async () => {
            wrapper = createWrapper();
            const spyCheckFilterSettings = sinon.stub(wrapper.vm, "checkFilterSettings");

            dashboardStore.selectedReferenceData = "foo";
            await wrapper.vm.$nextTick();

            expect(spyCheckFilterSettings.calledOnce).to.be.false;
        });

        it("should call 'checkFilterSettings' if selectedReferenceData is changed", async () => {
            wrapper = createWrapper();

            wrapper.vm.flattenedRegions = [{
                values: ["foo", "bar"]
            }];
            wrapper.vm.selectedDates = [{value: "too"}];
            wrapper.vm.selectedRegions = [{value: "too"}];
            await wrapper.vm.$nextTick();

            const spyCheckFilterSettings = sinon.stub(wrapper.vm, "checkFilterSettings");

            wrapper.vm.selectedReferenceData = "too";
            await wrapper.vm.$nextTick();

            expect(spyCheckFilterSettings.calledOnce).to.be.true;
        });

        it("should call 'handleChartData' if chosenStatisticName is changed", async () => {
            wrapper = createWrapper();
            sinon.stub(wrapper.vm, "getTableData");
            const spyHandleChartData = sinon.stub(wrapper.vm, "handleChartData");

            await wrapper.setData({statisticsData: {foo: {}}});
            dashboardStore.chosenStatisticName = "foo";
            await wrapper.vm.$nextTick();
            await wrapper.vm.$nextTick();

            expect(spyHandleChartData.calledOnce).to.be.true;
        });

        it("should not render charts from the showGrid watcher when entering the grid", async () => {
            wrapper = createWrapper();
            const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

            await wrapper.setData({showGrid: true});
            await wrapper.vm.$nextTick();

            expect(handleChartDataStub.notCalled).to.be.true;
        });

        it("should redraw the chart if valueDisplay is changed", async () => {
            wrapper = createWrapper();
            const redrawChartStub = sinon.stub(wrapper.vm, "redrawChart");

            dashboardStore.valueDisplay = "relative";
            await wrapper.vm.$nextTick();

            expect(redrawChartStub.calledOnce).to.be.true;
        });

        it("should not redraw the chart if another chart setting is changed", async () => {
            wrapper = createWrapper();
            const redrawChartStub = sinon.stub(wrapper.vm, "redrawChart");

            await wrapper.setData({valueRangeMinimum: 5});
            await wrapper.vm.$nextTick();

            expect(redrawChartStub.called).to.be.false;
        });
    });


    describe("methods", () => {
        describe("prepareLayer", () => {
            it("add the correct number of features", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });

                await wrapper.vm.$nextTick();
                setLevel({layerId: ["33162"], mappingFilter: {}, geometryAttribute: ["geom"]});

                sinon.stub(wrapper.vm, "getSelectedLevelRegionNameAttributeInDepth").returns({attrName: ["ort"]});
                getOAFFeatureStreamStub.callsFake(async function* () {
                    yield {id: 1, properties: {name: "Feature 1"}};
                    yield {id: 2, properties: {name: "Feature 2"}};
                    yield {id: 3, properties: {name: "Feature 3"}};
                });

                wrapper.vm.layer = {
                    getSource: () => sourceStub,
                    setStyle: sinon.stub()
                };

                await wrapper.vm.prepareLayer();

                expect(sourceStub.addFeatures.calledOnce).to.be.true;
                expect(sourceStub.addFeatures.firstCall.args[0]).to.have.lengthOf(3);
            });
        });
        describe("downloadData", () => {
            it("should call onsuccess without params", () => {
                wrapper = createWrapper();
                const onsuccess = sinon.stub(),
                    statisticsData = wrapper.vm.statisticsData;

                wrapper.vm.downloadData(onsuccess);
                wrapper.vm.statisticsData = null;

                expect(onsuccess.calledWith(null)).to.be.true;
                wrapper.vm.statisticsData = statisticsData;
            });
            it("should call onsuccess with expected params", () => {
                wrapper = createWrapper();
                const statisticsTmp = {
                        "Arbeitslose": {
                            "Herzogtum Lauenburg": {
                                "2020": 5785,
                                "2021": 5603
                            },
                            "Harburg": {
                                "2020": 6166,
                                "2021": 6186
                            }
                        },
                        "Arbeitslose 15 bis unter 25 Jahre": {
                            "Herzogtum Lauenburg": {
                                "2020": 643,
                                "2021": 597
                            },
                            "Harburg": {
                                "2020": 670,
                                "2021": 591
                            }
                        }
                    },
                    onsuccess = sinon.stub(),
                    statisticsData = wrapper.vm.statisticsData,
                    expected = [
                        ["", "Arbeitslose", "Arbeitslose", "Arbeitslose 15 bis unter 25 Jahre", "Arbeitslose 15 bis unter 25 Jahre"],
                        ["Gebiet", "2021", "2020", "2021", "2020"],
                        ["Herzogtum Lauenburg", 5603, 5785, 597, 643],
                        ["Harburg", 6186, 6166, 591, 670]
                    ];

                wrapper.vm.statisticsData = statisticsTmp;
                wrapper.vm.downloadData(onsuccess);

                expect(onsuccess.getCall(0).args[0]).to.deep.equal(expected);
                wrapper.vm.statisticsData = statisticsData;
            });
            it("should only export the chosen statistic", () => {
                dashboardStore.chosenStatisticName = "Arbeitslose";
                wrapper = createWrapper();
                const onsuccess = sinon.stub();

                wrapper.vm.statisticsData = {
                    "Arbeitslose": {
                        "Harburg": {"2020": 6166, "2021": 6186}
                    },
                    "Arbeitslose 15 bis unter 25 Jahre": {
                        "Harburg": {"2020": 670, "2021": 591}
                    }
                };
                wrapper.vm.downloadData(onsuccess);

                expect(onsuccess.firstCall.args[0]).to.deep.equal([
                    ["", "Arbeitslose", "Arbeitslose"],
                    ["Gebiet", "2021", "2020"],
                    ["Harburg", 6186, 6166]
                ]);
            });
            it("should export all statistics if all statistics are chosen", () => {
                dashboardStore.chosenStatisticName = "all";
                wrapper = createWrapper();
                const onsuccess = sinon.stub();

                wrapper.vm.statisticsData = {
                    "Arbeitslose": {
                        "Harburg": {"2020": 6166, "2021": 6186}
                    },
                    "Arbeitslose 15 bis unter 25 Jahre": {
                        "Harburg": {"2020": 670, "2021": 591}
                    }
                };
                wrapper.vm.downloadData(onsuccess);

                expect(onsuccess.firstCall.args[0]).to.deep.equal([
                    ["", "Arbeitslose", "Arbeitslose", "Arbeitslose 15 bis unter 25 Jahre", "Arbeitslose 15 bis unter 25 Jahre"],
                    ["Gebiet", "2021", "2020", "2021", "2020"],
                    ["Harburg", 6186, 6166, 591, 670]
                ]);
            });
        });
        describe("specificsExportData", () => {
            it("should return false if the specifics are not shown grouped by region", () => {
                expect(StatisticDashboard.computed.specificsExportData.call({isSpecificsRegionGrid: false})).to.be.false;
            });
            it("should return the export data of the specific statistics if they are grouped by region", () => {
                const getSpecificsChartData = sinon.stub().returns({specific: true}),
                    getSpecificsExportData = sinon.stub().returns([["header"]]);

                expect(StatisticDashboard.computed.specificsExportData.call({
                    isSpecificsRegionGrid: true,
                    statisticsData: {data: true},
                    specificsChartNames: ["Female", "Male"],
                    getSpecificsChartData,
                    getSpecificsExportData
                })).to.deep.equal([["header"]]);
                expect(getSpecificsChartData.calledOnceWith({data: true}, ["Female", "Male"])).to.be.true;
                expect(getSpecificsExportData.calledOnceWith({specific: true})).to.be.true;
            });
        });
        describe("getSpecificsExportData", () => {
            it("should return an empty array if there is no data", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getSpecificsExportData(null)).to.deep.equal([]);
                expect(wrapper.vm.getSpecificsExportData({})).to.deep.equal([]);
            });
            it("should return one row per region and specific statistic with the dates as columns", () => {
                wrapper = createWrapper();
                const data = {
                    "Einwohner weiblich": {
                        Cuxhaven: {"2015": 100, "2016": 101},
                        Hamburg: {"2015": 200, "2016": 201}
                    },
                    "Einwohner männlich": {
                        Cuxhaven: {"2015": 110, "2016": 111},
                        Hamburg: {"2015": 210, "2016": undefined}
                    }
                };

                expect(wrapper.vm.getSpecificsExportData(data)).to.deep.equal([
                    [wrapper.vm.$t("common:modules.statisticDashboard.label.area"), wrapper.vm.$t("common:modules.statisticDashboard.label.statistic_one"), "2015", "2016"],
                    ["Cuxhaven", "Einwohner weiblich", 100, 101],
                    ["Cuxhaven", "Einwohner männlich", 110, 111],
                    ["Hamburg", "Einwohner weiblich", 200, 201],
                    ["Hamburg", "Einwohner männlich", 210, ""]
                ]);
            });
        });
        describe("getUniqueValuesForLevel", () => {
            it("should return an empty object if first parm is not an object", async () => {
                wrapper = createWrapper();

                expect(await wrapper.vm.getUniqueValuesForLevel(undefined)).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel([])).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel(null)).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel(true)).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel(false)).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel(1234)).to.be.an("object").that.is.empty;
                expect(await wrapper.vm.getUniqueValuesForLevel("1234")).to.be.an("object").that.is.empty;
            });
            it("should return an empty object if first param has no child object called mappingFilter", async () => {
                wrapper = createWrapper();

                expect(await wrapper.vm.getUniqueValuesForLevel({})).to.be.an("object").that.is.empty;
            });
            it("should return an empty object if first param has a child object but not expected structure", async () => {
                wrapper = createWrapper();

                expect(await wrapper.vm.getUniqueValuesForLevel({
                    mappingFilter: {}
                })).to.be.an("object").that.is.empty;
            });
            it("should fetch and merge unique values for every layer", async () => {
                wrapper = createWrapper();
                const layerIds = ["1234", "5678"],
                    attrNamesFirstLayer = [
                        "fooBAR",
                        "fowWaw"
                    ],
                    attrNamesSecondLayer = [
                        "fooBAR",
                        "otherRegion"
                    ];

                sinon.stub(fetchData, "getUniqueValues")
                    .onCall(0).resolves({fooBAR: {"2024": true}, fowWaw: {"Hamburg": true}})
                    .onCall(1).resolves({fooBAR: {"2025": true}, otherRegion: {"Bremen": true}});
                const uniqueValues = await wrapper.vm.getUniqueValuesForLevel({
                    layerId: layerIds,
                    mappingFilter: {
                        timeAttribute: {
                            attrName: "fooBAR"
                        },
                        regionNameAttribute: {
                            attrName: ["fowWaw", "otherRegion"]
                        }
                    }
                });

                expect(fetchData.getUniqueValues.calledTwice).to.be.true;
                expect(fetchData.getUniqueValues.firstCall.calledWith(layerIds[0], attrNamesFirstLayer, undefined, undefined)).to.be.true;
                expect(fetchData.getUniqueValues.secondCall.calledWith(layerIds[1], attrNamesSecondLayer, undefined, undefined)).to.be.true;
                expect(uniqueValues).to.deep.equal({
                    fooBAR: {"2024": true, "2025": true},
                    fowWaw: {Hamburg: true},
                    otherRegion: {Bremen: true}
                });
            });
        });
        describe("loadStatisticDescriptions", () => {
            it("should store the loaded descriptions if the level is still selected", async () => {
                wrapper = createWrapper();
                const stub = sinon.stub(fetchData, "getStatisticDescriptions").resolves({einwohner: "Anzahl der Einwohner"});

                await wrapper.vm.loadStatisticDescriptions({levelName: "test", layerId: ["1"]});

                expect(stub.calledOnceWith(["1"])).to.be.true;
                expect(dashboardStore.statisticDescriptions).to.deep.equal({einwohner: "Anzahl der Einwohner"});
            });
            it("should reset the descriptions and not store the loaded ones if another level is selected", async () => {
                dashboardStore.statisticDescriptions = {old: "Old description"};
                wrapper = createWrapper();
                sinon.stub(fetchData, "getStatisticDescriptions").resolves({einwohner: "Anzahl der Einwohner"});

                await wrapper.vm.loadStatisticDescriptions({levelName: "other", layerId: ["1"]});

                expect(dashboardStore.statisticDescriptions).to.deep.equal({});
            });
        });
        describe("getAllRegions", () => {
            it("should return an empty array if there are no regions found", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getAllRegions(undefined)).to.deep.equal([]);
                expect(wrapper.vm.getAllRegions("")).to.deep.equal([]);
                expect(wrapper.vm.getAllRegions(true)).to.deep.equal([]);
                expect(wrapper.vm.getAllRegions({})).to.deep.equal([]);
                expect(wrapper.vm.getAllRegions(true)).to.deep.equal([]);
                expect(wrapper.vm.getAllRegions(0)).to.deep.equal([]);
            });

            it("should return an array with all option", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getAllRegions(["test", "test2"])).to.deep.equal([
                    {value: ["test", "test2"], title: "Alle Gebiete"},
                    {value: "test", title: "test"},
                    {value: "test2", title: "test2"}
                ]);
            });
        });
        describe("getFilter", () => {
            it("should return undefined if given params has the same length as the data variables", () => {
                wrapper = createWrapper();
                const regions = ["foo", "bar"],
                    dates = ["01.01.1999", "01.01.2000"];

                wrapper.vm.regions = regions;
                wrapper.vm.dates = dates;
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["bar"]
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [{
                    values: ["foo", "bar"]
                }];

                expect(wrapper.vm.getFilter(regions, dates)).to.be.undefined;
            });
            it("should call getFilterForList with expected params if regions is the same length as the data variable", () => {
                wrapper = createWrapper();
                const regions = ["foo", "bar"],
                    dates = ["01.01.1999", "01.01.2000"],
                    getFilterForListSpy = sinon.spy(wrapper.vm, "getFilterForList");

                wrapper.vm.dates = ["01.01.1999"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["bar"]
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [{
                    values: ["foo", "bar"]
                }];
                wrapper.vm.getFilter(regions, dates);

                expect(getFilterForListSpy.calledWith(dates, undefined)).to.be.true;
            });
            it("should call getFilterForList with expected params if dates is the same length as the data variable", () => {
                wrapper = createWrapper();
                const regions = ["foo", "bar"],
                    dates = ["01.01.1999", "01.01.2000"],
                    getFilterForListSpy = sinon.spy(wrapper.vm, "getFilterForList");

                wrapper.vm.dates = dates;
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["bar"]
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [{
                    values: ["foo"]
                }];
                wrapper.vm.getFilter(regions, dates, "bar");

                expect(getFilterForListSpy.calledWith(regions, "bar")).to.be.true;
            });
            it("should return an and filter if given regions and dates have values but not the same length as the data values", () => {
                wrapper = createWrapper();
                const regions = ["foo"],
                    dates = ["01.01.1999"],
                    eq1 = equalToFilter("bar", "foo"),
                    eq2 = equalToFilter("bow", "01.01.1999"),
                    expected = andFilter(eq2, eq1);

                wrapper.vm.dates = [...dates, "01.01.2001"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        timeAttribute: {
                            attrName: "bow"
                        },
                        regionNameAttribute: {
                            attrName: ["bar"]
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [{
                    values: ["foo", "faw"]
                }];

                expect(wrapper.vm.getFilter(regions, dates, "bar")).to.deep.equal(expected);
            });
            it("should call andFilter if given regions are all regions and more than one region level is defined and not parent regions have all selected", () => {
                wrapper = createWrapper();
                const regions = ["bar", "baz"],
                    dates = ["01.01.1999", "01.01.2000"],
                    getFilterForListSpy = sinon.spy(wrapper.vm, "getFilterForList");

                wrapper.vm.dates = ["01.01.1999"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["bar"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [
                    {attrName: ["foo"], selectedValues: ["foo"], values: ["foo"], child: "foo"},
                    {attrName: ["bar"], selectedValues: [{label: "bar"}], values: ["bar", "baz"], child: "foo"},
                    {attrName: ["baz"], selectedValues: ["bar", "baz"], values: ["bar", "baz"]}
                ];
                wrapper.vm.getFilter(regions, dates);

                expect(getFilterForListSpy.getCall(0).args).to.deep.equal([dates, "date"]);
            });
            it("should return only the date filter if all values of all region levels are selected", () => {
                wrapper = createWrapper();
                const parentValues = [{title: "foo", value: "foo"}, {title: "fow", value: "fow"}],
                    childValues = [{title: "bar", value: "bar"}, {title: "baz", value: "baz"}];

                wrapper.vm.dates = ["01.01.1999", "01.01.2000"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["child"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [
                    {attrName: ["parent"], selectedValues: parentValues, values: parentValues, child: {}},
                    {attrName: ["child"], selectedValues: childValues, values: childValues}
                ];

                expect(wrapper.vm.getFilter(["bar", "baz"], ["01.01.1999"], "child")).to.deep.equal(equalToFilter("date", "01.01.1999"));
            });
            it("should filter by the deepest partly selected parent region if all values of the last region level are selected", () => {
                wrapper = createWrapper();
                const parentValues = [{title: "foo", value: "foo"}, {title: "fow", value: "fow"}],
                    childValues = [{title: "bar", value: "bar"}, {title: "baz", value: "baz"}];

                wrapper.vm.dates = ["01.01.1999", "01.01.2000"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["child"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [
                    {attrName: ["parent"], selectedValues: [parentValues[0]], values: parentValues, child: {}},
                    {attrName: ["child"], selectedValues: childValues, values: childValues}
                ];

                expect(wrapper.vm.getFilter(["bar", "baz"], ["01.01.1999"], "child")).to.deep.equal(andFilter(equalToFilter("date", "01.01.1999"), equalToFilter("parent", "foo")));
            });
            it("should not filter by the selected values of the last region level if the given regions contain an unselected reference region", () => {
                wrapper = createWrapper();
                const parentValues = [{title: "foo", value: "foo"}, {title: "fow", value: "fow"}],
                    childValues = [{title: "bar", value: "bar"}, {title: "baz", value: "baz"}];

                wrapper.vm.dates = ["01.01.1999", "01.01.2000"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["child"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [
                    {attrName: ["parent"], selectedValues: parentValues, values: parentValues, child: {}},
                    {attrName: ["child"], selectedValues: [childValues[0]], values: childValues}
                ];

                expect(wrapper.vm.getFilter(["bar", "baz"], ["01.01.1999"], "child")).to.deep.equal(equalToFilter("date", "01.01.1999"));
            });
            it("should filter by the given regions if they have the length of all regions but contain a region of another parent", () => {
                wrapper = createWrapper();
                const parentValues = [{title: "foo", value: "foo"}, {title: "fow", value: "fow"}],
                    childValues = [{title: "bar", value: "bar"}, {title: "baz", value: "baz"}];

                wrapper.vm.dates = ["01.01.1999", "01.01.2000"];
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["child"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
                wrapper.vm.flattenedRegions = [
                    {attrName: ["parent"], selectedValues: [parentValues[0]], values: parentValues, child: {}},
                    {attrName: ["child"], selectedValues: [childValues[0]], values: childValues}
                ];

                expect(wrapper.vm.getFilter(["bar", "qux"], ["01.01.1999"], "child")).to.deep.equal(
                    andFilter(equalToFilter("date", "01.01.1999"), orFilter(equalToFilter("child", "bar"), equalToFilter("child", "qux")))
                );
            });
        });
        describe("destroyChartsByPrefix", () => {
            it("should destroy and remove all charts with the given prefix", () => {
                wrapper = createWrapper();
                const destroyRegion = sinon.spy(),
                    destroyOther = sinon.spy();

                wrapper.vm.currentChart = {
                    "specifics-region-Hamburg": {chart: {destroy: destroyRegion}},
                    "Einwohner": {chart: {destroy: destroyOther}}
                };
                wrapper.vm.destroyChartsByPrefix("specifics-region-");

                expect(destroyRegion.calledOnce).to.be.true;
                expect(destroyOther.called).to.be.false;
                expect(Object.keys(wrapper.vm.currentChart)).to.deep.equal(["Einwohner"]);
            });
            it("should not remove any chart if the prefix is not a non-empty string", () => {
                wrapper = createWrapper();
                const destroy = sinon.spy();

                wrapper.vm.currentChart = {"specifics-region-Hamburg": {chart: {destroy}}};
                wrapper.vm.destroyChartsByPrefix("");
                wrapper.vm.destroyChartsByPrefix(undefined);

                expect(destroy.called).to.be.false;
                expect(Object.keys(wrapper.vm.currentChart)).to.deep.equal(["specifics-region-Hamburg"]);
            });
        });
        describe("prepareGridCharts", () => {
            it("should set chartCounts to the number of statistics after switching from the specifics region grid", () => {
                wrapper = createWrapper();
                wrapper.vm.chartCounts = 5;

                wrapper.vm.prepareGridCharts(["Einwohner", "Haushalte", "Fläche"], {}, "vertical", false);

                expect(wrapper.vm.chartCounts).to.equal(3);
            });
        });
        describe("getRegionChunks", () => {
            it("should return an empty array if given params are invalid", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getRegionChunks(undefined, "foo", 100)).to.deep.equal([]);
                expect(wrapper.vm.getRegionChunks(null, "foo", 100)).to.deep.equal([]);
                expect(wrapper.vm.getRegionChunks({}, "foo", 100)).to.deep.equal([]);
                expect(wrapper.vm.getRegionChunks("", "foo", 100)).to.deep.equal([]);
                expect(wrapper.vm.getRegionChunks(["foo"], undefined, 100)).to.deep.equal([]);
                expect(wrapper.vm.getRegionChunks(["foo"], "foo", undefined)).to.deep.equal([]);
            });
            it("should return an empty array if given regions are empty", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getRegionChunks([], "foo", 100)).to.deep.equal([]);
            });
            it("should return one chunk if the regions fit into the given length", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getRegionChunks(["a", "b"], "foo", 1000)).to.deep.equal([["a", "b"]]);
            });
            it("should split the regions by their url encoded length", () => {
                wrapper = createWrapper();
                const regionLength = encodeURIComponent("foo = 'ü' OR ").length;

                expect(wrapper.vm.getRegionChunks(["ü", "ü", "ü"], "foo", regionLength * 2)).to.deep.equal([["ü", "ü"], ["ü"]]);
            });
            it("should keep a region in its own chunk if it exceeds the given length", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getRegionChunks(["a", "b"], "foo", 1)).to.deep.equal([["a"], ["b"]]);
            });
        });
        describe("getOAFFilters", () => {
            const regions = Array.from({length: 300}, (value, index) => `region${index}`);

            beforeEach(() => {
                wrapper = createWrapper();
                setLevel({
                    "layerId": ["33162"],
                    "geometryAttribute": ["geom"],
                    mappingFilter: {
                        regionNameAttribute: {
                            attrName: ["gemeinde"]
                        },
                        timeAttribute: {
                            attrName: "date"
                        }
                    }
                });
            });

            it("should return an empty filter if no filter is given", () => {
                expect(wrapper.vm.getOAFFilters(undefined, [], [], "gemeinde")).to.deep.equal([""]);
            });
            it("should return the parsed filter if it is short enough", () => {
                expect(wrapper.vm.getOAFFilters(equalToFilter("gemeinde", "foo"), ["foo"], [], "gemeinde")).to.deep.equal(["gemeinde = 'foo'"]);
            });
            it("should split a too long filter and keep the date filter in each filter", () => {
                wrapper.vm.dates = ["2021", "2022"];
                const filter = andFilter(equalToFilter("date", "2022"), wrapper.vm.getFilterForList(regions, "gemeinde")),
                    result = wrapper.vm.getOAFFilters(filter, regions, ["2022"], "gemeinde");

                expect(result.length).to.be.above(1);
                result.forEach(oafFilter => {
                    expect(oafFilter.startsWith("date = DATE('2022') AND (gemeinde = 'region")).to.be.true;
                    expect(encodeURIComponent(oafFilter).length).to.be.below(4100);
                });
                regions.forEach(region => {
                    expect(result.filter(oafFilter => oafFilter.includes(`'${region}'`)).length).to.equal(1);
                });
            });
            it("should split a too long filter without a date filter if all dates are selected", () => {
                wrapper.vm.dates = ["2022"];
                const result = wrapper.vm.getOAFFilters(wrapper.vm.getFilterForList(regions, "gemeinde"), regions, ["2022"], "gemeinde");

                expect(result.length).to.be.above(1);
                result.forEach(oafFilter => {
                    expect(oafFilter.startsWith("gemeinde = 'region")).to.be.true;
                });
            });
        });
        describe("fetchOAFFeatures", () => {
            const layer = {url: "url", collection: "collection"};

            it("should not request anything if no filters are given", async () => {
                wrapper = createWrapper();
                const getOAFFeatureGetStub = sinon.stub(getOAFFeature, "getOAFFeatureGet");

                expect(await wrapper.vm.fetchOAFFeatures(layer, [], [])).to.deep.equal([]);
                expect(getOAFFeatureGetStub.called).to.be.false;
            });
            it("should send one request for each filter and merge the features", async () => {
                wrapper = createWrapper();
                const getOAFFeatureGetStub = sinon.stub(getOAFFeature, "getOAFFeatureGet");

                getOAFFeatureGetStub.onFirstCall().resolves([{id: 1}]);
                getOAFFeatureGetStub.onSecondCall().resolves([{id: 2}, {id: 3}]);
                wrapper.vm.abortController = new AbortController();
                setLevel({oafRequestCRS: "crs", "layerId": ["33162"], "geometryAttribute": ["geom"], mappingFilter: {}});

                expect(await wrapper.vm.fetchOAFFeatures(layer, ["a", "b"], ["foo"])).to.deep.equal([{id: 1}, {id: 2}, {id: 3}]);
                expect(getOAFFeatureGetStub.firstCall.args[2].filter).to.equal("a");
                expect(getOAFFeatureGetStub.secondCall.args[2].filter).to.equal("b");
                expect(getOAFFeatureGetStub.firstCall.args[2].propertyNames).to.deep.equal(["foo"]);
            });
            it("should reject if one request fails", async () => {
                wrapper = createWrapper();
                const error = new Error("failed");

                sinon.stub(getOAFFeature, "getOAFFeatureGet").rejects(error);
                wrapper.vm.abortController = new AbortController();
                setLevel({oafRequestCRS: "crs", "layerId": ["33162"], "geometryAttribute": ["geom"], mappingFilter: {}});

                try {
                    await wrapper.vm.fetchOAFFeatures(layer, ["a"], []);
                    expect.fail("should have been rejected");
                }
                catch (caughtError) {
                    expect(caughtError).to.equal(error);
                }
            });
        });
        describe("getFilterForList", () => {
            it("should return undefined if given list is not an array", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getFilterForList(undefined)).to.be.undefined;
                expect(wrapper.vm.getFilterForList({})).to.be.undefined;
                expect(wrapper.vm.getFilterForList(null)).to.be.undefined;
                expect(wrapper.vm.getFilterForList(true)).to.be.undefined;
                expect(wrapper.vm.getFilterForList(false)).to.be.undefined;
                expect(wrapper.vm.getFilterForList("1234")).to.be.undefined;
                expect(wrapper.vm.getFilterForList(1234)).to.be.undefined;
            });
            it("should return an equalTo filter", () => {
                wrapper = createWrapper();
                const result = wrapper.vm.getFilterForList(["foo"], "bar");

                expect(result.tagName_).to.be.equal("PropertyIsEqualTo");
            });
            it("should return an equalTo filter", () => {
                wrapper = createWrapper();
                const result = wrapper.vm.getFilterForList(["foo", "fow"], "bar");

                expect(result.tagName_).to.be.equal("Or");
            });
        });
        describe("updateReferenceTag", () => {
            beforeEach(() => {
                dashboardStore.selectedReferenceValueTag = "unchanged";
                wrapper = createWrapper();
            });

            it("does not change the reference tag without a date", () => {
                wrapper.vm.updateReferenceTag(undefined);

                expect(dashboardStore.selectedReferenceValueTag).to.equal("unchanged");
            });

            it("does not change the reference tag without a level", () => {
                wrapper.vm.updateReferenceTag("2001", undefined);

                expect(dashboardStore.selectedReferenceValueTag).to.equal("unchanged");
            });

            it("does not change the reference tag without reference features", () => {
                const selectedLevel = {mappingFilter: {timeAttribute: {outputFormat: "YYYY"}}};

                wrapper.vm.updateReferenceTag("2001", selectedLevel, undefined);

                expect(dashboardStore.selectedReferenceValueTag).to.equal("unchanged");
            });

            it("does not change the reference tag when no reference date matches", () => {
                const selectedLevel = {mappingFilter: {timeAttribute: {outputFormat: "YYYY"}}};

                wrapper.vm.updateReferenceTag("2001", selectedLevel, {"2022-12-31": 70885});

                expect(dashboardStore.selectedReferenceValueTag).to.equal("unchanged");
            });

            it("updates the reference tag for the matching formatted date", () => {
                const selectedLevel = {mappingFilter: {timeAttribute: {outputFormat: "YYYY"}}},
                    referenceFeatures = {"2022-12-31": 70885, "2021-12-31": 69010},
                    spyGetSelectedLevelDateAttribute = sinon.spy(wrapper.vm, "getSelectedLevelDateAttribute");

                wrapper.vm.updateReferenceTag("2021", selectedLevel, referenceFeatures);

                expect(spyGetSelectedLevelDateAttribute.calledOnceWith(selectedLevel)).to.be.true;
                expect(dashboardStore.selectedReferenceValueTag).to.equal(69010);
            });
        });
        describe("getSelectedColumnOfDates", () => {
            const context = {
                timeStepsFilter: [
                    {value: "2016-12-31", title: "2016"},
                    {value: "2017-12-31", title: "2017"}
                ]
            };

            it("should keep the selected column if it is one of the dates", () => {
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, "2017", ["2016-12-31", "2017-12-31"])).to.equal("2017");
            });
            it("should return the first date if the selected column is not one of the dates anymore", () => {
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, "2016", ["2017-12-31"])).to.equal("2017");
            });
            it("should return the first date if no column is selected", () => {
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, undefined, ["2016-12-31", "2017-12-31"])).to.equal("2016");
            });
            it("should return undefined for invalid or unknown dates", () => {
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, "2016", undefined)).to.be.undefined;
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, "2016", [])).to.be.undefined;
                expect(StatisticDashboard.methods.getSelectedColumnOfDates.call(context, "2016", ["2030-12-31"])).to.be.undefined;
            });
        });
        describe("setSelectedColumn", () => {
            it("should call 'getStepValue' with the correct arguments", async () => {
                dashboardStore.selectedReferenceData = undefined;
                wrapper = createWrapper();
                const stubGetStepValue = sinon.stub(FeatureHandler, "getStepValue");

                await wrapper.setData({statisticsData: {}});
                wrapper.vm.setSelectedColumn("2022");

                expect(stubGetStepValue.calledWith({}, 5, "2022")).to.be.true;
            });
            it("should set the selected column and update the classification of the map", () => {
                wrapper = createWrapper();
                const updateMapClassification = sinon.stub(wrapper.vm, "updateMapClassification");

                wrapper.vm.setSelectedColumn("2021");

                expect(wrapper.vm.selectedColumn).to.equal("2021");
                expect(updateMapClassification.calledOnce).to.be.true;
            });
        });
        describe("onColumnSelected", () => {
            it("should select the specific statistic for the map in the table of the specific statistics", () => {
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => false});
                const setSelectedMapStatistic = sinon.stub(wrapper.vm, "setSelectedMapStatistic"),
                    setSelectedColumn = sinon.stub(wrapper.vm, "setSelectedColumn");

                wrapper.vm.onColumnSelected("Female");

                expect(setSelectedMapStatistic.calledOnceWith("Female")).to.be.true;
                expect(setSelectedColumn.notCalled).to.be.true;
            });
            it("should select the date in the table of the specific statistics grouped by region", () => {
                wrapper = createWrapper({isSpecificsTable: () => true, isSpecificsRegionGrid: () => true});
                const setSelectedMapStatistic = sinon.stub(wrapper.vm, "setSelectedMapStatistic"),
                    setSelectedColumn = sinon.stub(wrapper.vm, "setSelectedColumn");

                wrapper.vm.onColumnSelected("2020");

                expect(setSelectedColumn.calledOnceWith("2020")).to.be.true;
                expect(setSelectedMapStatistic.notCalled).to.be.true;
            });
            it("should select the date in the regular table", () => {
                wrapper = createWrapper({isSpecificsTable: () => false, isSpecificsRegionGrid: () => false});
                const setSelectedMapStatistic = sinon.stub(wrapper.vm, "setSelectedMapStatistic"),
                    setSelectedColumn = sinon.stub(wrapper.vm, "setSelectedColumn");

                wrapper.vm.onColumnSelected("2020");

                expect(setSelectedColumn.calledOnceWith("2020")).to.be.true;
                expect(setSelectedMapStatistic.notCalled).to.be.true;
            });
        });
        describe("setSelectedMapStatistic", () => {
            it("should show the given specific statistic on the map", () => {
                wrapper = createWrapper();

                wrapper.vm.setSelectedMapStatistic("Female");

                expect(wrapper.vm.selectedMapStatisticName).to.equal("Female");
            });
        });
        describe("selectMapStatisticOfRow", () => {
            /**
             * Creates a wrapper showing the specific statistics Female and Male.
             * @param {Boolean} isGrouped true if the table is grouped by region.
             * @returns {Wrapper} The Vue Test Utils wrapper for the component.
             */
            function createSpecificsWrapper (isGrouped = true) {
                return createWrapper({
                    isGroupedSpecificsTable: () => isGrouped,
                    specificsChartNames: () => ["Female", "Male"],
                    groupedSpecificsTitleColumn: () => "title",
                    defaultMapStatisticName: () => "Female"
                });
            }

            it("should show the statistic of the row on the map", () => {
                wrapper = createSpecificsWrapper();

                expect(wrapper.vm.selectMapStatisticOfRow({id: "Altona", title: "Male"})).to.be.true;
                expect(wrapper.vm.mapStatisticName).to.equal("Male");
            });
            it("should return false if the statistic is already shown on the map", () => {
                wrapper = createSpecificsWrapper();

                expect(wrapper.vm.selectMapStatisticOfRow({id: "Altona", title: "Female"})).to.be.false;
            });
            it("should return false for tables which are not grouped", () => {
                wrapper = createSpecificsWrapper(false);

                expect(wrapper.vm.selectMapStatisticOfRow({id: "Altona", title: "Male"})).to.be.false;
                expect(wrapper.vm.selectedMapStatisticName).to.be.undefined;
            });
            it("should return false for invalid rows and unknown statistics", () => {
                wrapper = createSpecificsWrapper();

                [undefined, null, {}, {title: ""}, {title: "Unknown"}].forEach(row => {
                    expect(wrapper.vm.selectMapStatisticOfRow(row)).to.be.false;
                });
                expect(wrapper.vm.selectedMapStatisticName).to.be.undefined;
            });
        });
        describe("onRowSelected", () => {
            let setHighlightedRegionFromTable, selectMapStatisticOfRow;

            beforeEach(() => {
                wrapper = createWrapper();
                setHighlightedRegionFromTable = sinon.stub(wrapper.vm, "setHighlightedRegionFromTable");
                selectMapStatisticOfRow = sinon.stub(wrapper.vm, "selectMapStatisticOfRow").returns(true);
                wrapper.vm.layer = {changed: sinon.spy()};
                wrapper.vm.highlightedRegion = "Altona";
            });

            it("should keep the highlighted region if only the statistic is changed", () => {
                wrapper.vm.onRowSelected({id: "Altona"});

                expect(setHighlightedRegionFromTable.notCalled).to.be.true;
            });
            it("should highlight the region if the statistic and the region are changed", () => {
                wrapper.vm.onRowSelected({id: "Harburg"});

                expect(setHighlightedRegionFromTable.calledOnceWith({id: "Harburg"})).to.be.true;
            });
            it("should toggle the region if the statistic is not changed", () => {
                selectMapStatisticOfRow.returns(false);
                wrapper.vm.onRowSelected({id: "Altona"});

                expect(setHighlightedRegionFromTable.calledOnceWith({id: "Altona"})).to.be.true;
            });
            it("should pass on invalid rows", () => {
                selectMapStatisticOfRow.returns(false);
                wrapper.vm.onRowSelected(null);

                expect(setHighlightedRegionFromTable.calledOnceWith(null)).to.be.true;
            });
        });
        describe("resetMapStatistic", () => {
            it("should show the default statistic on the map again", async () => {
                wrapper = createWrapper();
                await wrapper.setData({selectedMapStatisticName: "Female"});

                wrapper.vm.resetMapStatistic();

                expect(wrapper.vm.selectedMapStatisticName).to.be.undefined;
            });
            it("should keep the default statistic if no specific statistic is selected", () => {
                dashboardStore.chosenStatisticName = "Population";
                wrapper = createWrapper();

                wrapper.vm.resetMapStatistic();

                expect(wrapper.vm.mapStatisticName).to.equal("Population");
            });
        });
        describe("scheduleStyleIdUpdate", () => {
            it("should combine several calls to one update of the features", async () => {
                wrapper = createWrapper();
                await flushPromises();
                const features = [{set: sinon.spy()}, {set: sinon.spy()}],
                    styleFunction = sinon.stub();

                styleFunction.withArgs(features[0]).returns({});
                styleFunction.withArgs(features[1]).returns(null);
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => features}), getStyleFunction: () => styleFunction};

                wrapper.vm.scheduleStyleIdUpdate();
                wrapper.vm.scheduleStyleIdUpdate();
                await wrapper.vm.$nextTick();

                expect(features[0].set.args).to.deep.equal([["masterportal_attributes", {styleId: 1}]]);
                expect(features[1].set.notCalled).to.be.true;

                wrapper.vm.scheduleStyleIdUpdate();
                await wrapper.vm.$nextTick();
                expect(features[0].set.calledTwice).to.be.true;
            });
            it("should not fail without a layer", async () => {
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = undefined;

                wrapper.vm.scheduleStyleIdUpdate();
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.isStyleIdUpdateScheduled).to.be.false;
            });
        });
        describe("lazy charts of the specifics grid", () => {
            const specificsData = {Female: {Hamburg: {2020: 1}, Bremen: {2020: 2}}, Male: {Hamburg: {2020: 3}}};
            let originalObserver, observer, showElements, createLineChart;

            beforeEach(() => {
                originalObserver = globalThis.IntersectionObserver;
                observer = {observe: sinon.spy(), unobserve: sinon.spy(), disconnect: sinon.spy()};
                globalThis.IntersectionObserver = function IntersectionObserver (callback) {
                    showElements = elements => callback(elements.map(target => ({target, isIntersecting: true})));
                    return observer;
                };
                createLineChart = sinon.stub(ChartProcessor, "createLineChart").returns({destroy: sinon.spy()});
            });
            afterEach(() => {
                createLineChart.restore();
                globalThis.IntersectionObserver = originalObserver;
            });

            it("should only render the charts of visible containers", () => {
                const containers = [document.createElement("div"), document.createElement("div")],
                    context = {
                        $nextTick: handler => handler(),
                        $refs: {chart1: containers[0], chart2: containers[1]},
                        colorScheme: {},
                        createValueRangePlugin: sinon.stub(),
                        currentChart: {},
                        destroySpecificsGridCharts: sinon.spy(),
                        renderSpecificsGridChart: StatisticDashboard.methods.renderSpecificsGridChart
                    };

                StatisticDashboard.methods.prepareSpecificsGridCharts.call(context, specificsData, ["Hamburg", "Bremen", "Without container"]);

                expect(context.chartCounts).to.equal(3);
                expect(context.destroySpecificsGridCharts.calledOnce).to.be.true;
                expect(observer.observe.args).to.deep.equal([[containers[0]], [containers[1]]]);
                expect(createLineChart.notCalled).to.be.true;

                showElements([containers[1]]);

                expect(createLineChart.calledOnce).to.be.true;
                expect(createLineChart.firstCall.args[0]).to.equal("Bremen");
                expect(createLineChart.firstCall.args[1]).to.deep.equal({Female: {2020: 2}});
                expect(Object.keys(context.currentChart)).to.deep.equal(["specifics-region-Bremen"]);
                expect(containers[1].children).to.have.lengthOf(1);
                expect(containers[0].children).to.have.lengthOf(0);
            });
            it("should destroy the grid charts and stop observing when charts are handled again", () => {
                wrapper = createWrapper();
                const destroy = sinon.spy();

                wrapper.vm.gridChartObserver = observer;
                wrapper.vm.currentChart = {"specifics-region-Hamburg": {chart: {destroy}}, topic: {chart: {destroy: sinon.spy()}}};

                wrapper.vm.handleChartData([], [], [], {}, false, []);

                expect(observer.disconnect.calledOnce).to.be.true;
                expect(destroy.calledOnce).to.be.true;
                expect(Object.keys(wrapper.vm.currentChart)).to.deep.equal(["topic"]);
            });
            it("should not fail if there are no grid charts", () => {
                wrapper = createWrapper();
                wrapper.vm.currentChart = {};

                expect(() => wrapper.vm.destroySpecificsGridCharts()).to.not.throw();
            });
        });
        describe("updateMapStatistic", () => {
            it("should update the classification and the style of the map", async () => {
                wrapper = createWrapper();
                await wrapper.setData({selectedColumn: "2020"});
                const updateMapClassification = sinon.stub(wrapper.vm, "updateMapClassification"),
                    updateFeatureStyle = sinon.stub(wrapper.vm, "updateFeatureStyle");

                wrapper.vm.updateMapStatistic();

                expect(updateMapClassification.calledOnce).to.be.true;
                expect(updateFeatureStyle.calledOnceWith("2020", wrapper.vm.selectedReferenceData)).to.be.true;
            });
        });
        describe("prepareStatisticsData", () => {
            it("should return an object representing the statistics from the features", () => {
                setStatisticsLevel();
                dashboardStore.selectedReferenceData = {};
                wrapper = createWrapper();
                const statistics = {
                    "Bevölkerung maennlich": {
                        Hamburg: {
                            "1890": 13,
                            "1990": 113
                        }
                    },
                    "Bevölkerung weiblich": {
                        Hamburg: {
                            "1890": 12,
                            "1990": 112
                        }
                    }
                };

                wrapper.vm.statisticsByCategory = [{
                    "bev_maennlich": {
                        "name": "Bevölkerung maennlich"
                    },
                    "bev_weiblich": {
                        "name": "Bevölkerung weiblich"
                    }
                }];

                expect(wrapper.vm.prepareStatisticsData(featureList, ["bev_maennlich", "bev_weiblich"], ["Hamburg"], ["1890", "1990"], {outputFormat: "YYYY", attrName: "jahr"}, "ort")).to.deep.equal(statistics);
            });
        });
        describe("addHoverInteraction", () => {
            const addOverlaySpy = sinon.spy(),
                addInteractionSpy = sinon.spy(),
                mockMap = {
                    addOverlay: addOverlaySpy,
                    addInteraction: addInteractionSpy,
                    removeOverlay: sinon.spy(),
                    removeInteraction: sinon.spy(),
                    on: sinon.stub(),
                    getTargetElement: () => document.createElement("div")
                };

            let getMapStub;

            beforeEach(() => {
                getMapStub = sinon.stub(mapCollection, "getMap").returns(mockMap);
            });

            afterEach(() => {
                getMapStub.restore();
            });
            it("should initialize overlay and interaction", async () => {
                wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });
                await flushPromises();
                mapsActions.addInteraction.resetHistory();
                addOverlaySpy.resetHistory();
                wrapper.vm.layer = {};
                wrapper.vm.overlay = null;

                wrapper.vm.addHoverInteraction();

                expect(wrapper.vm.overlay).to.be.instanceOf(Overlay);
                expect(wrapper.vm.hoverInteraction).to.be.instanceOf(Select);
                expect(addOverlaySpy.calledOnceWith(wrapper.vm.overlay)).to.be.true;
                expect(mapsActions.addInteraction.calledOnce).to.be.true;
                expect(toRaw(mapsActions.addInteraction.firstCall.args[1])).to.equal(toRaw(wrapper.vm.hoverInteraction));
            });
            it("should reuse an existing overlay instead of adding a new one", async () => {
                wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });
                await flushPromises();
                wrapper.vm.layer = {};
                wrapper.vm.addHoverInteraction();

                const overlay = wrapper.vm.overlay;

                addOverlaySpy.resetHistory();
                wrapper.vm.hoverInteraction = null;
                wrapper.vm.addHoverInteraction();

                expect(wrapper.vm.overlay).to.equal(overlay);
                expect(addOverlaySpy.notCalled).to.be.true;
                expect(wrapper.vm.hoverInteraction).to.be.instanceOf(Select);
            });
            it("should not add overlay and interaction if there is no map", async () => {
                wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });
                await flushPromises();
                mapsActions.addInteraction.resetHistory();
                getMapStub.returns(undefined);
                wrapper.vm.overlay = null;
                wrapper.vm.hoverInteraction = null;

                wrapper.vm.addHoverInteraction();

                expect(wrapper.vm.overlay).to.be.null;
                expect(wrapper.vm.hoverInteraction).to.be.null;
                expect(mapsActions.addInteraction.notCalled).to.be.true;
            });
            it("should update the cursor and the tooltip on hover", () => {
                const feature = new Feature(),
                    updateMapCursorSpy = sinon.spy(StatisticDashboard.methods, "updateMapCursor");

                wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });
                wrapper.vm.layer = {};
                wrapper.vm.addHoverInteraction();
                sinon.spy(wrapper.vm.overlay, "setPosition");

                wrapper.vm.hoverInteraction.dispatchEvent({type: "select", selected: [feature], deselected: [], mapBrowserEvent: {coordinate: [1, 2]}});

                expect(updateMapCursorSpy.calledOnceWith(feature)).to.be.true;
                expect(wrapper.vm.overlay.setPosition.calledOnceWith([1, 2])).to.be.true;
                updateMapCursorSpy.restore();
            });
            it("should update the cursor but not the tooltip on hover if tooltips are off", async () => {
                const feature = new Feature(),
                    updateMapCursorSpy = sinon.spy(StatisticDashboard.methods, "updateMapCursor");

                wrapper = shallowMount(StatisticDashboard, {
                    global: {
                        plugins: [store, pinia]
                    }
                });
                wrapper.vm.layer = {};
                await wrapper.setData({showMapTooltips: false});
                wrapper.vm.addHoverInteraction();
                sinon.spy(wrapper.vm.overlay, "setPosition");

                wrapper.vm.hoverInteraction.dispatchEvent({type: "select", selected: [feature], deselected: [], mapBrowserEvent: {coordinate: [1, 2]}});

                expect(updateMapCursorSpy.calledOnceWith(feature)).to.be.true;
                expect(wrapper.vm.overlay.setPosition.notCalled).to.be.true;
                updateMapCursorSpy.restore();
            });
        });
        describe("addClickInteraction", () => {
            beforeEach(async () => {
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
                mapsActions.addInteraction.resetHistory();
                mapsActions.registerListener.resetHistory();
            });
            it("should add an active click interaction to the map", () => {
                wrapper.vm.addClickInteraction();

                expect(wrapper.vm.clickInteraction).to.be.instanceOf(Select);
                expect(wrapper.vm.clickInteraction.getActive()).to.be.true;
                expect(mapsActions.addInteraction.calledOnce).to.be.true;
                expect(mapsActions.addInteraction.firstCall.args[1]).to.equal(wrapper.vm.clickInteraction);
            });
            it("should clear the selection of the interaction before setting the clicked region", () => {
                setLevel({mappingFilter: {regionNameAttribute: {attrName: ["bezirk"]}}});
                const feature = new Feature({bezirk: "Altona"}),
                    setRegionSpy = sinon.spy(wrapper.vm, "setHighlightedRegionFromMap");

                wrapper.vm.addClickInteraction();
                wrapper.vm.clickInteraction.getFeatures().push(feature);
                wrapper.vm.clickInteraction.dispatchEvent({type: "select", selected: [feature], deselected: []});

                expect(setRegionSpy.calledOnceWith(feature)).to.be.true;
                expect(wrapper.vm.highlightedRegion).to.equal("Altona");
                expect(wrapper.vm.clickInteraction.getFeatures().getLength()).to.equal(0);
            });
            it("should add an inactive click interaction if highlighting is off", async () => {
                await wrapper.setData({highlightRegions: false});

                wrapper.vm.addClickInteraction();

                expect(wrapper.vm.clickInteraction.getActive()).to.be.false;
            });
        });
        describe("removeClickInteraction", () => {
            beforeEach(async () => {
                wrapper = createWrapper();
                await flushPromises();
                mapsActions.removeInteraction.resetHistory();
            });
            it("should remove the click interaction from the map", () => {
                const clickInteraction = {};

                wrapper.vm.clickInteraction = clickInteraction;
                wrapper.vm.removeClickInteraction();

                expect(mapsActions.removeInteraction.calledOnce).to.be.true;
                expect(toRaw(mapsActions.removeInteraction.firstCall.args[1])).to.equal(clickInteraction);
                expect(wrapper.vm.clickInteraction).to.be.null;
            });
            it("should keep the click interaction null if there is none", () => {
                wrapper.vm.clickInteraction = null;
                wrapper.vm.removeClickInteraction();

                expect(wrapper.vm.clickInteraction).to.be.null;
            });
        });
        describe("highlightRegions watcher", () => {
            it("should deactivate the click interaction and reset the region if highlighting is switched off", async () => {
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
                wrapper.vm.clickInteraction = {setActive: sinon.spy()};
                await wrapper.setData({highlightedRegion: "Altona"});
                await wrapper.setData({highlightRegions: false});

                expect(wrapper.vm.clickInteraction.setActive.calledOnceWith(false)).to.be.true;
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should activate the click interaction if highlighting is switched on", async () => {
                const component = createWrapper();

                wrapper = component;
                await flushPromises();
                await component.setData({highlightRegions: false});
                component.vm.clickInteraction = {setActive: sinon.spy()};
                await component.setData({highlightRegions: true});

                expect(component.vm.clickInteraction.setActive.calledOnceWith(true)).to.be.true;
            });
        });
        describe("selectedTableRowIds", () => {
            it("should return an empty array if no region is highlighted or highlighting is off", async () => {
                wrapper = createWrapper();
                expect(wrapper.vm.selectedTableRowIds).to.deep.equal([]);

                await wrapper.setData({highlightRegions: false, highlightedRegion: "Altona"});
                expect(wrapper.vm.selectedTableRowIds).to.deep.equal([]);
            });
            it("should return the highlighted region as id of the selected row", async () => {
                wrapper = createWrapper();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
                await wrapper.setData({highlightedRegion: "Altona"});

                expect(wrapper.vm.selectedTableRowIds).to.deep.equal(["Altona"]);
            });
        });
        describe("setHighlightedRegionFromMap", () => {
            beforeEach(async () => {
                setLevel({mappingFilter: {regionNameAttribute: {attrName: ["bezirk"]}}});
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
            });
            it("should set the region of the clicked feature", () => {
                wrapper.vm.setHighlightedRegionFromMap(new Feature({bezirk: "Altona"}));
                expect(wrapper.vm.highlightedRegion).to.equal("Altona");
            });
            it("should reset the region if no feature was clicked", () => {
                wrapper.vm.highlightedRegion = "Altona";
                wrapper.vm.setHighlightedRegionFromMap(undefined);
                expect(wrapper.vm.highlightedRegion).to.be.null;

                wrapper.vm.setHighlightedRegionFromMap(null);
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should not set the region if highlighting is off", async () => {
                await wrapper.setData({highlightRegions: false});
                wrapper.vm.setHighlightedRegionFromMap(new Feature({bezirk: "Altona"}));
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should reset the region if the highlighted region is clicked again", () => {
                wrapper.vm.setHighlightedRegionFromMap(new Feature({bezirk: "Altona"}));
                wrapper.vm.setHighlightedRegionFromMap(new Feature({bezirk: "Altona"}));
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
        });
        describe("toggleHighlightedRegion", () => {
            beforeEach(() => {
                wrapper = createWrapper();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
            });
            it("should highlight a new region and reset it on the second call", () => {
                wrapper.vm.toggleHighlightedRegion("Altona");
                expect(wrapper.vm.highlightedRegion).to.equal("Altona");

                wrapper.vm.toggleHighlightedRegion("Eimsbüttel");
                expect(wrapper.vm.highlightedRegion).to.equal("Eimsbüttel");

                wrapper.vm.toggleHighlightedRegion("Eimsbüttel");
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should reset the region for invalid values", () => {
                [undefined, null, 1, {}, []].forEach(value => {
                    wrapper.vm.highlightedRegion = "Altona";
                    wrapper.vm.toggleHighlightedRegion(value);
                    expect(wrapper.vm.highlightedRegion).to.be.null;
                });
            });
        });
        describe("updateMapCursor", () => {
            let getMapStub, target;

            beforeEach(() => {
                target = document.createElement("div");
                getMapStub = sinon.stub(mapCollection, "getMap").returns({addOverlay: sinon.spy(), addInteraction: sinon.spy(), removeOverlay: sinon.spy(), removeInteraction: sinon.spy(), on: sinon.stub(), getTargetElement: () => target});
                wrapper = createWrapper();
                wrapper.vm.layer = {};
            });
            afterEach(() => {
                getMapStub.restore();
            });
            it("should set a pointer cursor over a region and reset it outside", () => {
                wrapper.vm.updateMapCursor(new Feature());
                expect(target.style.cursor).to.equal("pointer");

                wrapper.vm.updateMapCursor(undefined);
                expect(target.style.cursor).to.equal("");
            });
            it("should not set a pointer cursor if highlighting is off", async () => {
                await wrapper.setData({highlightRegions: false});
                wrapper.vm.updateMapCursor(new Feature());

                expect(target.style.cursor).to.equal("");
            });
        });
        describe("checkFilterSettings", () => {
            beforeEach(() => {
                wrapper = createWrapper({areAllFilterSettingsSet: () => true});
                sinon.stub(wrapper.vm, "handleFilterSettings");
            });
            it("should clear the reference region without request if it is selected in the data selection", () => {
                dashboardStore.selectedReferenceData = {type: "region", value: "Altona"};

                wrapper.vm.checkFilterSettings(["Altona"], ["2020"], dashboardStore.selectedReferenceData);

                expect(dashboardStore.selectedReferenceData).to.be.undefined;
                expect(wrapper.vm.handleFilterSettings.called).to.be.false;
            });
            it("should clear the reference date without request if it is selected in the data selection", () => {
                dashboardStore.selectedReferenceData = {type: "date", value: {title: "2020", value: "2020"}};

                wrapper.vm.checkFilterSettings(["Altona"], ["2020"], dashboardStore.selectedReferenceData);

                expect(dashboardStore.selectedReferenceData).to.be.undefined;
                expect(wrapper.vm.handleFilterSettings.called).to.be.false;
            });
            it("should request with the reference region if it is not selected in the data selection", () => {
                const referenceData = {type: "region", value: "Harburg"};

                wrapper.vm.checkFilterSettings(["Altona"], ["2020"], referenceData);

                expect(wrapper.vm.handleFilterSettings.calledOnceWith(["Altona", "Harburg"], ["2020"], "region")).to.be.true;
            });
            it("should request with the reference date if it is not selected in the data selection", () => {
                const referenceData = {type: "date", value: {title: "2019", value: "2019"}};

                wrapper.vm.checkFilterSettings(["Altona"], ["2020"], referenceData);

                expect(wrapper.vm.handleFilterSettings.calledOnceWith(["Altona"], ["2020", "2019"], "date")).to.be.true;
            });
        });
        describe("selectedRegionsValues watcher", () => {
            it("should reset the highlighted region if it is no longer selected", async () => {
                wrapper = createWrapper();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
                sinon.stub(wrapper.vm, "checkFilterSettings");
                dashboardStore.selectedRegions = [{title: "Altona", value: "Altona"}];
                await wrapper.setData({highlightedRegion: "Altona"});

                dashboardStore.selectedRegions = [{title: "Altona", value: "Altona"}, {title: "Harburg", value: "Harburg"}];
                await wrapper.vm.$nextTick();
                expect(wrapper.vm.highlightedRegion).to.equal("Altona");

                dashboardStore.selectedRegions = [{title: "Harburg", value: "Harburg"}];
                await wrapper.vm.$nextTick();
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
        });
        describe("setHighlightedRegionFromTable", () => {
            let centerStub;

            beforeEach(() => {
                wrapper = createWrapper();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
                centerStub = sinon.stub(wrapper.vm, "centerMapOnRegion");
            });
            it("should reset the region for invalid rows", () => {
                wrapper.vm.highlightedRegion = "Altona";
                wrapper.vm.setHighlightedRegionFromTable(null);
                expect(wrapper.vm.highlightedRegion).to.be.null;

                wrapper.vm.setHighlightedRegionFromTable({});
                expect(wrapper.vm.highlightedRegion).to.be.null;

                wrapper.vm.setHighlightedRegionFromTable(undefined);
                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should set the region from the row and center the map on it", () => {
                wrapper.vm.setHighlightedRegionFromTable({id: "Altona"});
                expect(wrapper.vm.highlightedRegion).to.equal("Altona");
                expect(centerStub.calledOnceWith("Altona")).to.be.true;
            });
            it("should reset the region if the highlighted row is clicked again", () => {
                wrapper.vm.setHighlightedRegionFromTable({id: "Altona"});
                wrapper.vm.setHighlightedRegionFromTable({id: "Altona"});

                expect(wrapper.vm.highlightedRegion).to.be.null;
            });
            it("should neither set the region nor center the map if highlighting is off", async () => {
                await wrapper.setData({highlightRegions: false});
                wrapper.vm.setHighlightedRegionFromTable({id: "Altona"});
                expect(wrapper.vm.highlightedRegion).to.be.null;
                expect(centerStub.notCalled).to.be.true;
            });
        });
        describe("centerMapOnRegion", () => {
            let getMapViewStub;

            beforeEach(async () => {
                getMapViewStub = sinon.stub(mapCollection, "getMapView").returns({getZoom: () => 7});
                wrapper = createWrapper();
                await flushPromises();
                mapsActions.zoomToExtent.resetHistory();
            });
            afterEach(() => {
                getMapViewStub.restore();
            });
            it("should zoom to the extent of the region without zooming in", () => {
                sinon.stub(wrapper.vm, "getFeatureOfRegion").returns({getGeometry: () => ({getExtent: () => [0, 0, 10, 20]})});
                wrapper.vm.centerMapOnRegion("Altona");

                expect(mapsActions.zoomToExtent.calledOnce).to.be.true;
                expect(mapsActions.zoomToExtent.firstCall.args[1]).to.deep.equal({extent: [0, 0, 10, 20], options: {maxZoom: 7}});
            });
            it("should not zoom if the region has no feature", () => {
                sinon.stub(wrapper.vm, "getFeatureOfRegion").returns(undefined);
                wrapper.vm.centerMapOnRegion("Bergedorf");
                wrapper.vm.centerMapOnRegion(null);

                expect(mapsActions.zoomToExtent.notCalled).to.be.true;
            });
        });
        describe("getFeatureOfRegion", () => {
            let altona;

            beforeEach(async () => {
                setLevel({mappingFilter: {regionNameAttribute: {attrName: ["bezirk"]}}});
                altona = new Feature({bezirk: "Altona"});
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => [altona]})};
            });
            it("should return the feature of the region", () => {
                expect(wrapper.vm.getFeatureOfRegion("Altona")).to.equal(altona);
            });
            it("should return undefined for an unknown or invalid region", () => {
                expect(wrapper.vm.getFeatureOfRegion("Bergedorf")).to.be.undefined;
                expect(wrapper.vm.getFeatureOfRegion(null)).to.be.undefined;
                expect(wrapper.vm.getFeatureOfRegion(undefined)).to.be.undefined;
                expect(wrapper.vm.getFeatureOfRegion("")).to.be.undefined;
            });
        });
        describe("getStyleFunctionWithHighlight", () => {
            const style = new Style({stroke: new Stroke({color: "red", width: 1})});

            beforeEach(() => {
                wrapper = createWrapper();
                wrapper.vm.layer = {getSource: () => ({getFeatures: () => []}), changed: sinon.spy()};
            });
            it("should return the highlight style only for the feature of the highlighted region", async () => {
                const styleFunction = wrapper.vm.getStyleFunctionWithHighlight(() => style, ["bezirk"]);

                await wrapper.setData({highlightedRegion: "Altona"});

                expect(styleFunction(new Feature({bezirk: "Altona"})).getStroke().getWidth()).to.equal(4);
                expect(styleFunction(new Feature({bezirk: "Eimsbüttel"}))).to.equal(style);
            });
            it("should return the original style if no region is highlighted", () => {
                const styleFunction = wrapper.vm.getStyleFunctionWithHighlight(() => style, ["bezirk"]);

                expect(styleFunction(new Feature({bezirk: "Altona"}))).to.equal(style);
                expect(styleFunction(new Feature({}))).to.equal(style);
            });
            it("should pass the resolution and keep features without style hidden", async () => {
                const baseStyleFunction = sinon.stub().returns(null),
                    styleFunction = wrapper.vm.getStyleFunctionWithHighlight(baseStyleFunction, ["bezirk"]);

                await wrapper.setData({highlightedRegion: "Altona"});

                expect(styleFunction(new Feature({bezirk: "Altona"}), 10)).to.be.null;
                expect(baseStyleFunction.firstCall.args[1]).to.equal(10);
            });
        });
        describe("refreshHighlightOnMap", () => {
            it("should rerender the statistic layer", async () => {
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {changed: sinon.spy()};
                wrapper.vm.refreshHighlightOnMap();

                expect(wrapper.vm.layer.changed.calledOnce).to.be.true;
            });
            it("should not throw if there is no layer", () => {
                wrapper = createWrapper();
                wrapper.vm.layer = undefined;

                expect(() => wrapper.vm.refreshHighlightOnMap()).not.to.throw();
            });
            it("should be called if the highlighted region changes", async () => {
                wrapper = createWrapper();
                await flushPromises();
                wrapper.vm.layer = {changed: sinon.spy()};
                await wrapper.setData({highlightedRegion: "Altona"});

                expect(wrapper.vm.layer.changed.calledOnce).to.be.true;
            });
        });
        describe("removeHoverInteraction", () => {
            let getMapStub;

            beforeEach(async () => {
                getMapStub = sinon.stub(mapCollection, "getMap").returns(undefined);
                wrapper = createWrapper();
                await flushPromises();
                mapsActions.removeInteraction.resetHistory();
            });
            afterEach(() => {
                getMapStub.restore();
            });

            it("should remove the interaction via the store and hide the overlay without removing it", () => {
                const overlayMap = {removeOverlay: sinon.spy()},
                    overlay = {getMap: () => overlayMap, setPosition: sinon.spy()},
                    hoverInteraction = {},
                    clearHoverInfoStub = sinon.stub(wrapper.vm, "clearHoverInfo");

                wrapper.vm.overlay = overlay;
                wrapper.vm.hoverInteraction = hoverInteraction;

                wrapper.vm.removeHoverInteraction();

                expect(overlayMap.removeOverlay.notCalled).to.be.true;
                expect(overlay.setPosition.calledOnceWith(undefined)).to.be.true;
                expect(clearHoverInfoStub.calledOnce).to.be.true;
                expect(mapsActions.removeInteraction.calledOnce).to.be.true;
                expect(toRaw(mapsActions.removeInteraction.firstCall.args[1])).to.equal(hoverInteraction);
                expect(toRaw(wrapper.vm.overlay)).to.equal(overlay);
                expect(wrapper.vm.hoverInteraction).to.be.null;
            });
            it("should reset the map cursor", () => {
                const target = document.createElement("div");

                target.style.cursor = "pointer";
                getMapStub.returns({getTargetElement: () => target});

                wrapper.vm.removeHoverInteraction();

                expect(target.style.cursor).to.equal("");
            });
            it("should do nothing if there is nothing to remove", () => {
                wrapper.vm.overlay = null;
                wrapper.vm.hoverInteraction = null;

                wrapper.vm.removeHoverInteraction();

                expect(mapsActions.removeInteraction.notCalled).to.be.true;
            });
        });
        describe("removeHoverOverlay", () => {
            beforeEach(async () => {
                wrapper = createWrapper();
                await flushPromises();
            });

            it("should remove the overlay from its map", () => {
                const overlayMap = {removeOverlay: sinon.spy()},
                    overlay = {getMap: () => overlayMap};

                wrapper.vm.overlay = overlay;

                wrapper.vm.removeHoverOverlay();

                expect(overlayMap.removeOverlay.calledOnce).to.be.true;
                expect(toRaw(overlayMap.removeOverlay.firstCall.args[0])).to.equal(overlay);
                expect(wrapper.vm.overlay).to.be.null;
            });
            it("should reset the overlay if it is not added to a map", () => {
                wrapper.vm.overlay = {getMap: () => null};

                expect(() => wrapper.vm.removeHoverOverlay()).not.to.throw();
                expect(wrapper.vm.overlay).to.be.null;
            });
            it("should do nothing if there is no overlay", () => {
                wrapper.vm.overlay = null;

                expect(() => wrapper.vm.removeHoverOverlay()).not.to.throw();
            });
        });
        describe("getChartDataOutOfDifference", () => {
            it("should return an object representing the statistics from the features", () => {
                dashboardStore.selectedReferenceData = {};
            });

            it("should return an object representing the statistics from the features without the reference date", async () => {
                setStatisticsLevel();
                wrapper = createWrapper();
                const statistics = {
                    "Bevölkerung maennlich": {
                        Hamburg: {
                            "1890": 13,
                            "1990": 113
                        }
                    },
                    "Bevölkerung weiblich": {
                        Hamburg: {
                            "1890": 12,
                            "1990": 112
                        }
                    }
                };

                wrapper.vm.statisticsByCategory = [{
                    "bev_maennlich": {
                        "name": "Bevölkerung maennlich"
                    },
                    "bev_weiblich": {
                        "name": "Bevölkerung weiblich"
                    }
                }];

                expect(wrapper.vm.getChartDataOutOfDifference(featureList, ["bev_maennlich", "bev_weiblich"], ["Hamburg"], ["1890", "1990"], {outputFormat: "YYYY", attrName: "jahr"}, "ort")).to.deep.equal(statistics);
            });
        });
        describe("getTableData", () => {
            it("should return an empty array if there are no statistic data", () => {
                wrapper = createWrapper();
                const result = wrapper.vm.getTableData({}, "");

                expect(result).to.deep.equal([]);
            });

            it("should return the data for the table(s) from the statistics object according the chosen statistic name", () => {
                wrapper = createWrapper();
                const preparedData = {
                        "Bevölkerung maennlich": {
                            Hamburg: {
                                "1890": "13",
                                "1990": "113"
                            }
                        },
                        "Bevölkerung weiblich": {
                            Hamburg: {
                                "1890": "12",
                                "1990": "112"
                            }
                        }
                    },
                    expectedValue = [{
                        headers: [
                            {name: "Gebiet", index: 0},
                            {name: "1990", index: 1},
                            {name: "1890", index: 2}
                        ],
                        items: [{
                            "1890": "12",
                            "1990": "112",
                            "Gebiet": "Hamburg",
                            "id": "Hamburg"
                        }]
                    }],
                    result = wrapper.vm.getTableData(preparedData, "Bevölkerung weiblich");

                expect(result).to.deep.equal(expectedValue);
            });
        });
        describe("getSpecificsTableData", () => {
            const preparedData = {
                "Female": {
                    Hamburg: {"2018": "12", "2019": "13"},
                    Stormarn: {"2018": "22", "2019": "23"}
                },
                "Male": {
                    Hamburg: {"2018": "10", "2019": "11"},
                    Stormarn: {"2018": "20", "2019": undefined}
                }
            };

            /**
             * Gets the translated label of the area column.
             * @returns {String} The label.
             */
            function area () {
                return i18next.t("common:modules.statisticDashboard.label.area");
            }
            /**
             * Gets the translated label of the year column.
             * @returns {String} The label.
             */
            function year () {
                return i18next.t("common:modules.statisticDashboard.label.year");
            }

            it("should return an empty array for invalid input", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getSpecificsTableData(undefined, ["Female"])).to.deep.equal([]);
                expect(wrapper.vm.getSpecificsTableData(preparedData, undefined)).to.deep.equal([]);
            });
            it("should return an empty array if none of the specifics has data", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getSpecificsTableData(preparedData, ["Unknown"])).to.deep.equal([]);
            });
            it("should return rows per region and year with the specifics as columns", () => {
                wrapper = createWrapper();
                const data = {
                    Female: {Hamburg: {"2018": "12"}, Stormarn: {"2018": "22"}},
                    Male: {Hamburg: {"2018": "10"}, Stormarn: {"2018": "20"}}
                };

                expect(wrapper.vm.getSpecificsTableData(data, ["Female", "Male"])).to.deep.equal([{
                    headers: [
                        {name: area(), index: 0},
                        {name: "Female", index: 1},
                        {name: "Male", index: 2}
                    ],
                    items: [
                        {id: "Hamburg", [area()]: "Hamburg (2018)", Female: "12", Male: "10"},
                        {id: "Stormarn", [area()]: "Stormarn (2018)", Female: "22", Male: "20"}
                    ]
                }]);
            });
            it("should return rows per year for a single region and multiple years", () => {
                wrapper = createWrapper();
                const data = {
                    Female: {Hamburg: {"2018": "12", "2019": "13"}},
                    Male: {Hamburg: {"2018": "10", "2019": "11"}}
                };

                expect(wrapper.vm.getSpecificsTableData(data, ["Female", "Male"])).to.deep.equal([{
                    headers: [
                        {name: year(), index: 0},
                        {name: "Female", index: 1},
                        {name: "Male", index: 2}
                    ],
                    items: [
                        {id: "Hamburg", [year()]: "2018 (Hamburg)", Female: "12", Male: "10"},
                        {id: "Hamburg", [year()]: "2019 (Hamburg)", Female: "13", Male: "11"}
                    ]
                }]);
            });
            it("should return a row per combination for multiple regions and years and mark missing values", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getSpecificsTableData(preparedData, ["Female", "Male"])[0].items).to.deep.equal([
                    {id: "Hamburg", [area()]: "Hamburg (2018)", Female: "12", Male: "10"},
                    {id: "Hamburg", [area()]: "Hamburg (2019)", Female: "13", Male: "11"},
                    {id: "Stormarn", [area()]: "Stormarn (2018)", Female: "22", Male: "20"},
                    {id: "Stormarn", [area()]: "Stormarn (2019)", Female: "23", Male: "-"}
                ]);
            });
            it("should keep the order of the given specifics", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getSpecificsTableData(preparedData, ["Male", "Female"])[0].headers.map(header => header.name))
                    .to.deep.equal([area(), "Male", "Female"]);
            });
        });
        describe("handleSelectStatisticChart", () => {
            it("should mark the next chosen statistic to show its total statistic", () => {
                wrapper = createWrapper();

                wrapper.vm.handleSelectStatisticChart();

                expect(wrapper.vm.showTotalOfChosenStatistic).to.be.true;
            });
            it("should not show the total statistic before a chart is clicked", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.showTotalOfChosenStatistic).to.be.false;
            });
        });
        describe("handleChartData", () => {
            it("should call prepareGridCharts with expected params", () => {
                wrapper = createWrapper();
                const prepareGridChartsStub = sinon.stub(wrapper.vm, "prepareGridCharts");

                wrapper.vm.handleChartData(["foo", "bar"], [1], [], undefined, false, []);

                expect(prepareGridChartsStub.calledWith(["foo", "bar"], undefined, "vertical", false)).to.be.true;
            });
            it("should call prepareChartData with expected params for line chart", async () => {
                dashboardStore.selectedDates = [{title: "date1", value: "date1"}, {title: "date2", value: "date2"}];
                wrapper = createWrapper();
                const prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.handleChartData(["foo"], ["region1"], ["date1", "date2"], {foo: "bar"}, undefined, []);
                await wrapper.vm.$nextTick();

                expect(prepareChartDataStub.calledWith("foo", "bar", undefined, "line")).to.be.true;
            });
            it("should call prepareChartData with expected params for bar chart", async () => {
                wrapper = createWrapper();
                const prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.handleChartData(["foo"], ["region1"], ["date1"], {foo: "bar"}, undefined, []);
                await wrapper.vm.$nextTick();
                await wrapper.vm.$nextTick();
                expect(prepareChartDataStub.calledWith("foo", "bar", undefined, "bar", "vertical")).to.be.true;
            });
            it("should call prepareChartData with expected params for bar chart horizontal", async () => {
                wrapper = createWrapper();
                const prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.handleChartData(["foo"], ["region1", "region2", "region3", "region4", "region5"], ["date1"], {foo: "bar"}, false, []);
                await wrapper.vm.$nextTick();
                await wrapper.vm.$nextTick();

                expect(prepareChartDataStub.calledWith("foo", "bar", undefined, "bar", "horizontal")).to.be.true;
            });
            it("should call prepareChartData to render an empty chart if all regions are removed in the limit view", async () => {
                wrapper = createWrapper();
                const prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.showLimitView = true;
                wrapper.vm.handleChartData(["foo"], [], ["date1"], {foo: "bar"}, false, []);
                await wrapper.vm.$nextTick();

                expect(prepareChartDataStub.calledWith("foo", "bar", undefined, "bar")).to.be.true;
            });
            it("should not call prepareChartData without regions if the limit view is hidden", async () => {
                wrapper = createWrapper();
                const prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.handleChartData(["foo"], [], ["date1"], {foo: "bar"}, false, []);
                await wrapper.vm.$nextTick();

                expect(prepareChartDataStub.called).to.be.false;
            });
            it("isLineChart should be true for at least two selected dates and false otherwise", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.isLineChart).to.be.false;
                dashboardStore.selectedDates = [{title: "date1", value: "date1"}];
                expect(wrapper.vm.isLineChart).to.be.false;
                dashboardStore.selectedDates = [{title: "date1", value: "date1"}, {title: "date2", value: "date2"}];
                expect(wrapper.vm.isLineChart).to.be.true;
            });
        });
        describe("specifics chart", () => {
            const preparedData = {
                Population: {Hamburg: {1990: 10}},
                Male: {Hamburg: {1990: 6}},
                Female: {Hamburg: {1990: 4}}
            };

            beforeEach(() => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["popM", "popF"]}},
                    popM: {name: "Male", category: "Pop"},
                    popF: {name: "Female", category: "Pop"}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "popM", "popF"];
                dashboardStore.chosenStatisticName = "Population";
                wrapper = createWrapper();
            });

            it("getSpecificsChartData should return the data of the given specific statistics", () => {
                expect(wrapper.vm.getSpecificsChartData(preparedData, ["Male", "Female"])).to.deep.equal({
                    Male: preparedData.Male,
                    Female: preparedData.Female
                });
            });
            it("getSpecificsChartData should return null if no names are given", () => {
                expect(wrapper.vm.getSpecificsChartData(preparedData, [])).to.be.null;
            });
            it("getSpecificsChartData should return null if no data of the specific statistics exists", () => {
                expect(wrapper.vm.getSpecificsChartData({Population: preparedData.Population}, ["Male", "Female"])).to.be.null;
                expect(wrapper.vm.getSpecificsChartData(undefined, ["Male", "Female"])).to.be.null;
            });
            it("handleChartData should call prepareSpecificsChart instead of prepareChartData for a specific option", async () => {
                const prepareSpecificsChartStub = sinon.stub(wrapper.vm, "prepareSpecificsChart"),
                    prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.specificOption = "gender";
                wrapper.vm.handleChartData(["Population"], ["Hamburg"], ["1990"], preparedData, false, ["Male", "Female"]);
                await wrapper.vm.$nextTick();

                expect(prepareSpecificsChartStub.calledOnceWith({Male: preparedData.Male, Female: preparedData.Female}, "vertical")).to.be.true;
                expect(prepareChartDataStub.notCalled).to.be.true;
            });
            it("handleChartData should call prepareChartData for the total option", async () => {
                const prepareSpecificsChartStub = sinon.stub(wrapper.vm, "prepareSpecificsChart"),
                    prepareChartDataStub = sinon.stub(wrapper.vm, "prepareChartData");

                wrapper.vm.handleChartData(["Population"], ["Hamburg"], ["1990"], preparedData, false, []);
                await wrapper.vm.$nextTick();
                await wrapper.vm.$nextTick();

                expect(prepareChartDataStub.calledOnce).to.be.true;
                expect(prepareSpecificsChartStub.notCalled).to.be.true;
            });

            it("prepareSpecificsChart should create no chart without data", () => {
                const createGroupedBarChartStub = sinon.stub(ChartProcessor, "createGroupedBarChart").returns(null);

                wrapper.vm.prepareSpecificsChart(null, "vertical");

                expect(createGroupedBarChartStub.notCalled).to.be.true;
            });

            it("updateSpecificOption should set the option and recreate the chart", () => {
                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

                wrapper.vm.updateSpecificOption("gender");

                expect(wrapper.vm.specificOption).to.equal("gender");
                expect(handleChartDataStub.calledOnce).to.be.true;
            });

            it("should render a region-specific chart for the selected grid region", async () => {
                wrapper.vm.specificOption = "gender";
                wrapper.vm.chartData = {
                    Male: {
                        Hamburg: {2020: 10, 2021: 12},
                        Bremen: {2020: 8, 2021: 9}
                    },
                    Female: {
                        Hamburg: {2020: 11, 2021: 13},
                        Bremen: {2020: 7, 2021: 10}
                    }
                };
                const prepareSpecificsChartStub = sinon.stub(wrapper.vm, "prepareSpecificsChart");

                wrapper.vm.openSpecificRegionChart("Hamburg");
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.showGrid).to.be.false;
                expect(wrapper.vm.selectedSpecificRegion).to.equal("Hamburg");
                expect(prepareSpecificsChartStub.firstCall.args).to.deep.equal([
                    {
                        Male: {Hamburg: {2020: 10, 2021: 12}},
                        Female: {Hamburg: {2020: 11, 2021: 13}}
                    },
                    "vertical",
                    "Hamburg"
                ]);
            });
            it("should destroy the detail chart and redraw the region grid when returning", async () => {
                setSpecificsGridSelections();
                wrapper = createWrapper();
                wrapper.vm.specificOption = "gender";

                const destroyChartStub = sinon.stub(),
                    handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

                wrapper.vm.selectedSpecificRegion = "Hamburg";
                wrapper.vm.currentChart.Hamburg = {chart: {destroy: destroyChartStub}};

                wrapper.vm.handleGrid(true);
                await wrapper.vm.$nextTick();

                expect(destroyChartStub.calledOnce).to.be.true;
                expect(wrapper.vm.selectedSpecificRegion).to.be.null;
                expect(handleChartDataStub.calledOnce).to.be.true;
                expect(handleChartDataStub.firstCall.args[0]).to.deep.equal(["Population"]);
            });
            it("should draw the charts of all selected statistics when returning to the overview", async () => {
                setStatisticsLevel();
                dashboardStore.chosenStatisticName = "Bevölkerung maennlich";
                wrapper = createWrapper();

                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

                wrapper.vm.handleGrid(true);
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.showGrid).to.be.true;
                expect(handleChartDataStub.firstCall.args[0]).to.deep.equal(["Bevölkerung maennlich", "Bevölkerung weiblich"]);
                expect(dashboardStore.chosenStatisticName).to.equal("Bevölkerung maennlich");
            });
            it("should not draw any chart when leaving the overview", async () => {
                wrapper = createWrapper();

                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

                wrapper.vm.handleGrid(false);
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.showGrid).to.be.false;
                expect(handleChartDataStub.called).to.be.false;
            });
        });
        describe("relative values", () => {
            const preparedData = {
                "Male (%)": {Hamburg: {1990: 60}},
                "Female (%)": {Hamburg: {1990: 40}}
            };

            beforeEach(async () => {
                setLevel({mappingFilter: {statisticsAttributes: {
                    popTotal: {name: "Population", category: "Pop", specifics: {gender: ["pop_m_prozent_aller", "pop_f_prozent_aller"]}},
                    pop_m_prozent_aller: {name: "Male (%)", category: "Pop", isRelative: true},
                    pop_f_prozent_aller: {name: "Female (%)", category: "Pop", isRelative: true}
                }}});
                dashboardStore.selectedStatisticsKeys = ["popTotal", "pop_m_prozent_aller", "pop_f_prozent_aller"];
                dashboardStore.chosenStatisticName = "Population";
                dashboardStore.selectedDates = [{title: "1990", value: "1990"}];
                dashboardStore.selectedRegions = [{title: "Hamburg", value: "Hamburg"}];
                dashboardStore.chartTableToggle = "chart";
                dashboardStore.isFeatureLoaded = true;
                wrapper = createWrapper();
                await wrapper.vm.$nextTick();
            });

            afterEach(() => {
                ChartProcessor.createGroupedBarChart.restore?.();
                ChartProcessor.createLineChart.restore?.();
            });

            it("redrawChart should call handleChartData with the chart data of the chosen statistic", () => {
                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData");

                wrapper.vm.redrawChart();

                expect(handleChartDataStub.calledOnce).to.be.true;
                expect(handleChartDataStub.firstCall.args[0]).to.deep.equal(["Population"]);
            });
            it("handleChartData should show the relative statistics as specifics chart if relative values are shown", async () => {
                const prepareSpecificsChartStub = sinon.stub(wrapper.vm, "prepareSpecificsChart");

                dashboardStore.valueDisplay = "relative";
                wrapper.vm.specificOption = "gender";
                wrapper.vm.handleChartData(["Population"], ["Hamburg"], ["1990"], preparedData, false, ["Bremen"]);
                await wrapper.vm.$nextTick();

                expect(prepareSpecificsChartStub.calledOnceWith(preparedData, "vertical")).to.be.true;
            });
            it("handleChartData should not show a specifics chart if absolute values are shown and only relative statistics are selected", async () => {
                const prepareSpecificsChartStub = sinon.stub(wrapper.vm, "prepareSpecificsChart");

                wrapper.vm.specificOption = "gender";
                wrapper.vm.handleChartData(["Population"], ["Hamburg"], ["1990"], preparedData, false);
                await wrapper.vm.$nextTick();

                expect(prepareSpecificsChartStub.notCalled).to.be.true;
            });
            it("prepareSpecificsChart should pass the value display to the grouped bar chart", () => {
                const createGroupedBarChartStub = sinon.stub(ChartProcessor, "createGroupedBarChart").returns({});

                dashboardStore.valueDisplay = "relative";
                wrapper.vm.prepareSpecificsChart(preparedData, "vertical");

                expect(createGroupedBarChartStub.calledOnce).to.be.true;
                expect(createGroupedBarChartStub.firstCall.args[7]).to.deep.equal({valueDisplay: "relative"});
            });
            it("prepareSpecificsChart should pass absolute as value display by default", () => {
                const createGroupedBarChartStub = sinon.stub(ChartProcessor, "createGroupedBarChart").returns({});

                wrapper.vm.prepareSpecificsChart(preparedData, "vertical");

                expect(createGroupedBarChartStub.firstCall.args[7]).to.deep.equal({valueDisplay: "absolute"});
            });
            it("prepareSpecificsChart should pass the value display to the line chart for several dates", () => {
                const createLineChartStub = sinon.stub(ChartProcessor, "createLineChart").returns({});

                dashboardStore.selectedDates = [{title: "1990", value: "1990"}, {title: "1991", value: "1991"}];
                dashboardStore.valueDisplay = "relative";
                wrapper.vm.prepareSpecificsChart(preparedData, "vertical");

                expect(createLineChartStub.calledOnce).to.be.true;
                expect(createLineChartStub.firstCall.args[6]).to.deep.equal({valueDisplay: "relative", highlightZeroLine: false});
            });
            it("prepareSpecificsChart should set the statistic name of chart", async () => {
                await wrapper.setData({specificOption: "gender"});
                await wrapper.vm.prepareSpecificsChart(preparedData, "vertical", "title");

                expect(wrapper.vm.statisticNameOfChart).to.deep.equal(["Population"]);
            });
        });
        describe("prepareChartData", () => {
            [
                {type: "line", direction: "vertical", valueAxis: "y"},
                {type: "bar", direction: "vertical", valueAxis: "y"},
                {type: "bar", direction: "horizontal", valueAxis: "x"}
            ].forEach(({type, direction, valueAxis}) => {
                it(`should synchronize calculated value range bounds on ${direction} ${type} chart creation and updates`, async () => {
                    const {default: Chart} = await vi.importActual("chart.js/auto"),
                        canvas = document.createElement("canvas"),
                        preparedData = type === "line"
                            ? {Hamburg: {2020: 23500, 2021: 147000}}
                            : {Hamburg: {2020: 23500}, Bremen: {2020: 147000}};

                    wrapper = createWrapper();
                    wrapper.vm.prepareChartData("bounds", preparedData, canvas, type, direction, false);
                    const config = wrapper.vm.currentChart.bounds.chart.config;

                    expect(isReactive(wrapper.vm.currentChart.bounds.chart)).to.be.false;
                    config.options.responsive = false;
                    config.options.animation = false;
                    const chart = new Chart(canvas.getContext("2d"), config);

                    try {
                        expect(wrapper.vm.valueRangeMinimum).to.equal(chart.scales[valueAxis].min);
                        expect(wrapper.vm.valueRangeMaximum).to.equal(chart.scales[valueAxis].max);
                        expect(wrapper.vm.valueRangeMaximum).to.be.at.least(147000);

                        chart.data.datasets[0].data = [-45000, 280000];
                        chart.update("none");

                        expect(wrapper.vm.valueRangeMinimum).to.equal(chart.scales[valueAxis].min);
                        expect(wrapper.vm.valueRangeMaximum).to.equal(chart.scales[valueAxis].max);
                        expect(wrapper.vm.valueRangeMinimum).to.be.at.most(-45000);
                        expect(wrapper.vm.valueRangeMaximum).to.be.at.least(280000);

                        wrapper.vm.manualValueRange = true;
                        wrapper.vm.valueRangeMinimum = -100000;
                        wrapper.vm.valueRangeMaximum = 500000;
                        chart.update("none");

                        expect(chart.scales[valueAxis].min).to.equal(-100000);
                        expect(chart.scales[valueAxis].max).to.equal(500000);

                        wrapper.vm.manualValueRange = false;
                        chart.update("none");

                        expect(chart.options.scales[valueAxis].min).to.equal(undefined);
                        expect(chart.options.scales[valueAxis].max).to.equal(undefined);
                        expect(wrapper.vm.valueRangeMinimum).to.equal(chart.scales[valueAxis].min);
                        expect(wrapper.vm.valueRangeMaximum).to.equal(chart.scales[valueAxis].max);
                    }
                    finally {
                        chart.destroy();
                    }
                });
            });
            [
                {renderSimple: true, renderToModal: false},
                {renderSimple: false, renderToModal: true}
            ].forEach(({renderSimple, renderToModal}) => {
                it(`should not synchronize bounds from a preview or modal (${renderSimple}, ${renderToModal})`, () => {
                    wrapper = createWrapper();
                    wrapper.vm.valueRangeMinimum = -100;
                    wrapper.vm.valueRangeMaximum = 100;
                    wrapper.vm.prepareChartData("preview", {Hamburg: {2020: 147000}}, document.createElement("canvas"), "line", undefined, false, renderSimple, renderToModal);
                    const chart = wrapper.vm.currentChart[renderToModal ? "modal-preview" : "preview"].chart;

                    try {
                        expect(chart.config.plugins).to.deep.equal([]);
                        chart.update("none");

                        expect(wrapper.vm.valueRangeMinimum).to.equal(-100);
                        expect(wrapper.vm.valueRangeMaximum).to.equal(100);
                    }
                    finally {
                        chart.destroy();
                    }
                });
            });
            it("should set canvas and chart to property currentChart", () => {
                sinon.stub(ChartProcessor, "createLineChart").returns(null);
                wrapper = createWrapper();
                const topic = "fooBar",
                    canvas = document.createElement("canvas"),
                    expected = {};

                expected[topic] = {
                    chart: null
                };
                wrapper.vm.prepareChartData(topic, undefined, canvas, "line");

                expect(wrapper.vm.currentChart).to.deep.equal(expected);
            });
            it("should set canvas and chart to property currentChart for bar", () => {
                sinon.stub(ChartProcessor, "createBarChart").returns(null);
                wrapper = createWrapper();
                const topic = "fooBar",
                    canvas = document.createElement("canvas"),
                    expected = {};

                expected[topic] = {
                    chart: null
                };
                wrapper.vm.prepareChartData(topic, undefined, canvas, "bar");

                expect(wrapper.vm.currentChart).to.deep.equal(expected);
            });
            it("should pass the configured difference colors to the bar chart in difference mode", () => {
                const createBarChart = sinon.stub(ChartProcessor, "createBarChart").returns(null);

                dashboardStore.colorScheme = {differenceCharts: [[0, 0, 255, 1], [255, 255, 0, 1]]};
                wrapper = createWrapper();
                wrapper.vm.prepareChartData("fooBar", undefined, document.createElement("canvas"), "bar", undefined, "date");

                expect(createBarChart.firstCall.args[7]).to.deep.equal(["rgba(0, 0, 255, 1)", "rgba(255, 255, 0, 1)"]);
            });
            it("should destroy existing chart and set canvas and chart to property currentChart", async () => {
                sinon.stub(ChartProcessor, "createLineChart").returns(null);
                wrapper = createWrapper();
                const topic = "fooBar",
                    expected = {};

                expected[topic] = {
                    chart: null
                };
                wrapper.vm.currentChart[topic] = {
                    chart: {destroy: () => sinon.stub()}
                };
                await wrapper.vm.$nextTick();
                wrapper.vm.prepareChartData(topic, undefined, undefined, "line");

                expect(wrapper.vm.currentChart).to.deep.equal(expected);
            });
        });
        describe("table modal", () => {
            const activeTableData = [{headers: [], items: [1]}, {headers: [], items: [2]}];

            /**
             * Creates a wrapper rendering the default slot of stubbed components, e.g. the content of the table modal.
             * @returns {Wrapper} The Vue Test Utils wrapper for the component.
             */
            function createModalWrapper () {
                return shallowMount(StatisticDashboard, {
                    computed: {
                        ...StatisticDashboard.computed,
                        isFeatureLoaded: () => true,
                        areAllFilterSettingsSet: () => true,
                        activeTableData: () => activeTableData,
                        tableBindings () {
                            return {title: "Statistic", groupBy: "Gebiet", selectedColumn: this.selectedColumn, selectMode: false};
                        }
                    },
                    global: {
                        plugins: [store, pinia],
                        renderStubDefaultSlot: true
                    }
                });
            }

            it("should render the active table data with the table bindings but without title in the opened modal", async () => {
                wrapper = createModalWrapper();
                await wrapper.setData({showTableModal: true});
                const modalTables = wrapper.findAllComponents({name: "TableComponent"}).filter(table => table.props("modalViewOpened"));

                expect(modalTables.length).to.equal(activeTableData.length);
                modalTables.forEach((table, index) => {
                    expect(table.props("data")).to.deep.equal(activeTableData[index]);
                    expect(table.props("groupBy")).to.equal("Gebiet");
                    expect(table.props("title")).to.be.false;
                });
            });
            it("should synchronize the selected column of both tables while the modal is open", async () => {
                wrapper = createModalWrapper();
                await wrapper.setData({selectedColumn: "2020"});
                await wrapper.setData({showTableModal: true});
                const tables = wrapper.findAllComponents({name: "TableComponent"});

                expect(tables).to.have.lengthOf(2 * activeTableData.length);
                tables.forEach(table => {
                    expect(table.props("selectedColumn")).to.equal("2020");
                });
            });
            it("should not render tables in the modal if it is closed", () => {
                wrapper = createModalWrapper();
                const modalTables = wrapper.findAllComponents({name: "TableComponent"}).filter(table => table.props("modalViewOpened"));

                expect(modalTables.length).to.equal(0);
            });
            it("should handle column updates from both the inline and modal tables", async () => {
                wrapper = createModalWrapper();
                await wrapper.setData({showTableModal: true});
                const setSelectedColumn = sinon.stub(wrapper.vm, "setSelectedColumn"),
                    tables = wrapper.findAllComponents({name: "TableComponent"}),
                    inlineTable = tables.find(table => !table.props("modalViewOpened")),
                    modalTable = tables.find(table => table.props("modalViewOpened"));

                inlineTable.vm.$emit("update:selectedColumn", "2020");
                modalTable.vm.$emit("update:selectedColumn", "2021");

                expect(setSelectedColumn.calledWith("2020")).to.be.true;
                expect(setSelectedColumn.calledWith("2021")).to.be.true;
            });
        });
        describe("value range", () => {
            it("should pass the computed range validity to the controls as raw bounds change", async () => {
                wrapper = createWrapper({isFeatureLoaded: () => true, areAllFilterSettingsSet: () => true});
                const controls = wrapper.findComponent(StatisticDashboardControls);

                expect(controls.props("isValueRangeValid")).to.be.true;
                controls.vm.$emit("update:valueRangeMinimum", "");
                await wrapper.vm.$nextTick();
                expect(controls.props("isValueRangeValid")).to.be.false;

                controls.vm.$emit("update:valueRangeMinimum", -10);
                await wrapper.vm.$nextTick();
                expect(controls.props("isValueRangeValid")).to.be.true;
            });
            [-20.5, 250, "", "invalid", "25", Infinity, NaN, null, undefined].forEach(value => {
                it(`should retain raw emitted bounds "${value}"`, () => {
                    wrapper = createWrapper({isFeatureLoaded: () => true, areAllFilterSettingsSet: () => true});
                    const controls = wrapper.findComponent(StatisticDashboardControls);

                    controls.vm.$emit("update:valueRangeMinimum", value);
                    controls.vm.$emit("update:valueRangeMaximum", value);

                    expect(wrapper.vm.valueRangeMinimum).to.deep.equal(value);
                    expect(wrapper.vm.valueRangeMaximum).to.deep.equal(value);
                });
            });
            [
                {min: -20.5, max: 250, valid: true},
                {min: 0, max: 0.1, valid: true},
                {min: 10, max: 10, valid: false},
                {min: 20, max: 10, valid: false},
                ...["", "invalid", "25", Infinity, -Infinity, NaN, null, undefined].flatMap(value => [
                    {min: value, max: 100, valid: false},
                    {min: 0, max: value, valid: false}
                ])
            ].forEach(({min, max, valid}) => {
                it(`should validate bounds ${min} to ${max} as ${valid} without coercion`, () => {
                    wrapper = createWrapper();
                    wrapper.vm.valueRangeMinimum = min;
                    wrapper.vm.valueRangeMaximum = max;

                    expect(wrapper.vm.isValueRangeValid).to.equal(valid);
                });
            });
            it("getManualValueRangeBound should return the bounds of a valid manual range", () => {
                wrapper = createWrapper();
                wrapper.vm.manualValueRange = true;
                wrapper.vm.valueRangeMinimum = -10;
                wrapper.vm.valueRangeMaximum = 10;

                expect(wrapper.vm.getManualValueRangeBound("min")).to.equal(-10);
                expect(wrapper.vm.getManualValueRangeBound("max")).to.equal(10);
            });
            it("getManualValueRangeBound should return undefined in automatic mode or for an invalid range", () => {
                wrapper = createWrapper();
                wrapper.vm.manualValueRange = false;
                wrapper.vm.valueRangeMinimum = -10;
                wrapper.vm.valueRangeMaximum = 10;

                expect(wrapper.vm.getManualValueRangeBound("min")).to.be.undefined;

                wrapper.vm.manualValueRange = true;
                wrapper.vm.valueRangeMinimum = 10;

                expect(wrapper.vm.getManualValueRangeBound("min")).to.be.undefined;
                expect(wrapper.vm.getManualValueRangeBound("max")).to.be.undefined;
            });
            it("should apply a manual range on chart creation without overwriting it", async () => {
                const {default: Chart} = await vi.importActual("chart.js/auto"),
                    canvas = document.createElement("canvas");

                wrapper = createWrapper();
                wrapper.vm.manualValueRange = true;
                wrapper.vm.valueRangeMinimum = -500;
                wrapper.vm.valueRangeMaximum = 500;
                wrapper.vm.prepareChartData("bounds", {Hamburg: {2020: 100}, Bremen: {2020: 200}}, canvas, "bar", "horizontal", false);
                const config = wrapper.vm.currentChart.bounds.chart.config;

                config.options.responsive = false;
                config.options.animation = false;
                const chart = new Chart(canvas.getContext("2d"), config);

                try {
                    expect(chart.scales.x.min).to.equal(-500);
                    expect(chart.scales.x.max).to.equal(500);
                    expect(wrapper.vm.valueRangeMinimum).to.equal(-500);
                    expect(wrapper.vm.valueRangeMaximum).to.equal(500);
                }
                finally {
                    chart.destroy();
                }
            });
            it("should update the chart when the manual range or the mode changes", async () => {
                const update = sinon.spy(),
                    vm = createWrapper({isFeatureLoaded: () => true, areAllFilterSettingsSet: () => true}).vm,
                    canvas = document.createElement("canvas"),
                    container = vm.$refs.chartContainer;

                container.appendChild(canvas);
                vm.currentChart = {bounds: {chart: {canvas, update, config: {plugins: [vm.createValueRangePlugin()]}}}};
                vm.manualValueRange = true;
                await vm.$nextTick();
                vm.valueRangeMinimum = -1;
                await vm.$nextTick();
                vm.valueRangeMaximum = 1000;
                await vm.$nextTick();

                expect(update.callCount).to.equal(3);
            });
            it("should not update the chart when the range changes in automatic mode", async () => {
                const update = sinon.spy();

                wrapper = createWrapper({isFeatureLoaded: () => true, areAllFilterSettingsSet: () => true});
                const canvas = document.createElement("canvas"),
                    container = wrapper.vm.$refs.chartContainer;

                container.appendChild(canvas);
                wrapper.vm.currentChart = {bounds: {chart: {canvas, update, config: {plugins: [wrapper.vm.createValueRangePlugin()]}}}};
                wrapper.vm.valueRangeMinimum = -1;
                wrapper.vm.valueRangeMaximum = 1000;
                await wrapper.vm.$nextTick();

                expect(update.notCalled).to.be.true;
            });
            ["", "25", NaN, Infinity, 100, 200].forEach(value => {
                it(`should skip invalid manual bounds "${value}" and update when corrected`, async () => {
                    wrapper = createWrapper();
                    const vm = wrapper.vm,
                        update = sinon.stub(vm, "updateValueRangeChart");

                    vm.manualValueRange = true;
                    await vm.$nextTick();
                    update.resetHistory();

                    vm.valueRangeMinimum = value;
                    await vm.$nextTick();
                    expect(update.notCalled).to.be.true;

                    vm.valueRangeMinimum = -10;
                    await vm.$nextTick();
                    expect(update.calledOnce).to.be.true;

                    update.resetHistory();
                    vm.valueRangeMaximum = -20;
                    await vm.$nextTick();
                    expect(update.notCalled).to.be.true;

                    vm.valueRangeMaximum = 20;
                    await vm.$nextTick();
                    expect(update.calledOnce).to.be.true;
                });
            });
            it("should update only the displayed main chart, not stale, preview or modal charts", () => {
                wrapper = createWrapper({isFeatureLoaded: () => true, areAllFilterSettingsSet: () => true});
                const canvas = document.createElement("canvas"),
                    container = wrapper.vm.$refs.chartContainer,
                    update = sinon.spy(),
                    excludedUpdate = sinon.spy(),
                    plugins = [wrapper.vm.createValueRangePlugin()];

                container.appendChild(canvas);
                wrapper.vm.currentChart = {
                    stale: {chart: {canvas: document.createElement("canvas"), config: {plugins}, update: excludedUpdate}},
                    preview: {chart: {canvas, config: {plugins: []}, update: excludedUpdate}},
                    "modal-topic": {chart: {canvas: document.createElement("canvas"), config: {plugins: []}, update: excludedUpdate}},
                    topic: {chart: {canvas, config: {plugins}, update}}
                };

                wrapper.vm.updateValueRangeChart();

                expect(update.calledOnce).to.be.true;
                expect(excludedUpdate.notCalled).to.be.true;
                canvas.remove();
                wrapper.vm.updateValueRangeChart();

                expect(update.calledOnce).to.be.true;
            });
            it("should update all region charts in the specifics grid", () => {
                wrapper = createWrapper({isSpecificsRegionGrid: () => true});
                const regionUpdate = sinon.spy(),
                    otherUpdate = sinon.spy();

                wrapper.vm.showGrid = true;
                wrapper.vm.currentChart = {
                    "specifics-region-Hamburg": {chart: {update: regionUpdate}},
                    "specifics-region-Bremen": {chart: {update: regionUpdate}},
                    topic: {chart: {update: otherUpdate}}
                };

                wrapper.vm.updateValueRangeChart();

                expect(regionUpdate.calledTwice).to.be.true;
                expect(otherUpdate.notCalled).to.be.true;
            });
            it("should not update the region charts outside of the specifics grid", () => {
                wrapper = createWrapper({isSpecificsRegionGrid: () => false});
                const regionUpdate = sinon.spy();

                wrapper.vm.showGrid = true;
                wrapper.vm.currentChart = {
                    "specifics-region-Hamburg": {chart: {update: regionUpdate}}
                };

                wrapper.vm.updateValueRangeChart();

                expect(regionUpdate.notCalled).to.be.true;
            });
        });
        describe("formatFilterExpression", () => {
            it("should return the input if first param is undefined", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.formatFilterExpression(undefined)).to.undefined;
            });
            it("should return the input if second param is not a boolean", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.formatFilterExpression("foo", undefined)).to.be.equal("foo");
                expect(wrapper.vm.formatFilterExpression("foo", null)).to.be.equal("foo");
                expect(wrapper.vm.formatFilterExpression("foo", {})).to.be.equal("foo");
                expect(wrapper.vm.formatFilterExpression("foo", [])).to.be.equal("foo");
                expect(wrapper.vm.formatFilterExpression("foo", 1234)).to.be.equal("foo");
                expect(wrapper.vm.formatFilterExpression("foo", "1234")).to.be.equal("foo");
            });
            it("should return the input as date parsed", () => {
                wrapper = createWrapper();
                const expected = "DATE('01-01-2000')";

                expect(wrapper.vm.formatFilterExpression("01-01-2000", true)).to.be.equal(expected);
            });
            it("should return the input as string parsed", () => {
                wrapper = createWrapper();
                const expected = "'01-01-2000'";

                expect(wrapper.vm.formatFilterExpression("01-01-2000", false)).to.be.equal(expected);
            });
            it("should return the input as string parsed without single quotes", () => {
                wrapper = createWrapper();
                const expected = "10";

                expect(wrapper.vm.formatFilterExpression(10, false)).to.be.equal(expected);
            });
        });
        describe("parseOLFilterToOAF", () => {
            it("should return an empty string if the params are not as expected", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.parseOLFilterToOAF(undefined)).to.be.equal("");
                expect(wrapper.vm.parseOLFilterToOAF({}, undefined)).to.be.equal("");
            });
            it("should return an empty string if the filter has no conditions or is not an filter at all", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.parseOLFilterToOAF({}, {})).to.be.equal("");
            });
            it("should return a string if filter has no conditions but is an filter by itself", () => {
                wrapper = createWrapper();
                const filter = {
                        propertyName: "foo",
                        tagName_: "PropertyIsEqualTo",
                        expression: "bar"
                    },
                    expected = `${filter.propertyName} = ${wrapper.vm.formatFilterExpression(filter.expression, false)}`;

                expect(wrapper.vm.parseOLFilterToOAF(filter, {"PropertyIsEqualTo": "="})).to.be.equal(expected);
            });
            it("should return a string of a nested filter condition", () => {
                wrapper = createWrapper();
                const filter = {
                        tagName_: "And",
                        conditions: [
                            {
                                tagName_: "Or",
                                conditions: [
                                    {
                                        propertyName: "foo",
                                        tagName_: "PropertyIsEqualTo",
                                        expression: "bar"
                                    },
                                    {
                                        propertyName: "foo",
                                        tagName_: "PropertyIsEqualTo",
                                        expression: "baz"
                                    }
                                ]
                            },
                            {
                                tagName_: "Or",
                                conditions: [
                                    {
                                        propertyName: "boo",
                                        tagName_: "PropertyIsEqualTo",
                                        expression: "bar"
                                    },
                                    {
                                        propertyName: "boo",
                                        tagName_: "PropertyIsEqualTo",
                                        expression: "baz"
                                    }
                                ]
                            }
                        ]
                    },
                    expected = "(foo = 'bar' OR foo = 'baz') AND (boo = 'bar' OR boo = 'baz')";

                expect(wrapper.vm.parseOLFilterToOAF(filter, {
                    "Or": "OR",
                    "And": "AND",
                    "PropertyIsEqualTo": "=",
                    "PropertyIsNotEqualTo": "<>",
                    "PropertyIsLessThan": "<",
                    "PropertyIsLessThanOrEqualTo": "<=",
                    "PropertyIsGreaterThan": ">",
                    "PropertyIsGreaterThanOrEqualTo": ">="
                })).to.be.equal(expected);
            });
        });
        describe("getTotalProp", () => {
            it("should return an object", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.getTotalProp(false)).to.deep.equal({
                    enabled: false,
                    rowTitle: true,
                    hintText: "common:modules.statisticDashboard.totalHint"
                });
                expect(wrapper.vm.getTotalProp(true)).to.deep.equal({
                    enabled: true,
                    rowTitle: true,
                    hintText: "common:modules.statisticDashboard.totalHint"
                });
            });
        });
        describe("applyRegionLimit", () => {
            const regionNames = Array.from({length: 12}, (value, index) => `Region${index + 1}`),
                data = Object.fromEntries(regionNames.map((region, index) => [region, {2021: index}]));

            it("should limit the data to the first ten regions, select them and reset the chart size if more regions than the limit are given", () => {
                wrapper = createWrapper();
                wrapper.vm.canvasSize = "500px";

                expect(Object.keys(wrapper.vm.applyRegionLimit(data, 11, 10))).to.deep.equal(regionNames.slice(0, 10));
                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(regionNames.slice(0, 10));
                expect(wrapper.vm.showLimitView).to.be.true;
                expect(wrapper.vm.canvasSize).to.be.undefined;
            });
            it("should limit the data to the selected regions if the limit view is shown", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = true;
                wrapper.vm.selectedFilteredRegions = ["Region12", "Region1"];

                expect(wrapper.vm.applyRegionLimit(data, 11, 10)).to.deep.equal({Region12: {2021: 11}, Region1: {2021: 0}});
            });
            it("should return the data unchanged and hide the limit view if the limit is not exceeded", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = true;

                expect(wrapper.vm.applyRegionLimit(data, 12, 10)).to.equal(data);
                expect(wrapper.vm.showLimitView).to.be.false;
            });
            it("should return the data unchanged if no limit is configured", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.applyRegionLimit(data, null, 10)).to.equal(data);
                expect(wrapper.vm.showLimitView).to.be.false;
            });
            it("should return undefined data unchanged", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.applyRegionLimit(undefined, 11, 10)).to.be.undefined;
                expect(wrapper.vm.showLimitView).to.be.false;
            });
        });
        describe("getChartContainerHeight", () => {
            it("should return the enlarged height for a limited bar chart", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = true;
                wrapper.vm.canvasSize = "490px";

                expect(wrapper.vm.getChartContainerHeight("bar")).to.equal("490px");
            });
            it("should return an empty string for a line chart", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = true;
                wrapper.vm.canvasSize = "490px";

                expect(wrapper.vm.getChartContainerHeight("line")).to.equal("");
            });
            it("should return an empty string if the limit view is hidden", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = false;
                wrapper.vm.canvasSize = "490px";

                expect(wrapper.vm.getChartContainerHeight("bar")).to.equal("");
            });
            it("should return an empty string if the chart is not enlarged", () => {
                wrapper = createWrapper();
                wrapper.vm.showLimitView = true;
                wrapper.vm.canvasSize = undefined;

                expect(wrapper.vm.getChartContainerHeight("bar")).to.equal("");
                expect(wrapper.vm.getChartContainerHeight(undefined)).to.equal("");
            });
        });
        describe("pickRegions", () => {
            const data = {Region1: {2021: 1}, Region2: {2021: 2}, Region3: {2021: 3}};

            it("should return the data of the given regions in the order of the regions", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.pickRegions(data, ["Region3", "Region1"])).to.deep.equal({Region3: {2021: 3}, Region1: {2021: 1}});
            });
            it("should ignore regions that do not exist in the data", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.pickRegions(data, ["Region4", "Region2"])).to.deep.equal({Region2: {2021: 2}});
            });
            it("should return an empty object for no regions or empty data", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.pickRegions(data, [])).to.deep.equal({});
                expect(wrapper.vm.pickRegions({}, ["Region1"])).to.deep.equal({});
            });
        });
        describe("removeDeselectedFilteredRegions", () => {
            it("should remove the regions that are no longer selected in the filter", () => {
                dashboardStore.selectedRegions = [{label: "Region1", value: "Region1"}, {label: "Region3", value: "Region3"}];
                wrapper = createWrapper();
                wrapper.vm.selectedFilteredRegions = ["Region1", "Region2", "Region3"];

                wrapper.vm.removeDeselectedFilteredRegions();

                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(["Region1", "Region3"]);
            });
            it("should remove all regions if no region is selected in the filter", () => {
                dashboardStore.selectedRegions = [];
                wrapper = createWrapper();
                wrapper.vm.selectedFilteredRegions = ["Region1"];

                wrapper.vm.removeDeselectedFilteredRegions();

                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal([]);
            });
        });
        describe("limitSpecificsChartData", () => {
            const regionNames = Array.from({length: 12}, (value, index) => `Region${index + 1}`),
                dataByStatistic = {
                    Male: Object.fromEntries(regionNames.map((region, index) => [region, {2021: index}])),
                    Female: Object.fromEntries(regionNames.map((region, index) => [region, {2021: index + 100}]))
                };

            it("should limit the regions of all specific statistics to the first ten regions if more regions than the bar limit are selected", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 11;

                const result = wrapper.vm.limitSpecificsChartData(dataByStatistic);

                expect(Object.keys(result.Male)).to.deep.equal(regionNames.slice(0, 10));
                expect(Object.keys(result.Female)).to.deep.equal(regionNames.slice(0, 10));
                expect(wrapper.vm.showLimitView).to.be.true;
                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(regionNames.slice(0, 10));
            });
            it("should limit the regions to the configured initial region count", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 11;
                dashboardStore.initialLimitedRegionCount = 3;

                const result = wrapper.vm.limitSpecificsChartData(dataByStatistic);

                expect(Object.keys(result.Male)).to.deep.equal(regionNames.slice(0, 3));
                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(regionNames.slice(0, 3));
            });
            it("should use the selected regions if the limit view is shown", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 11;
                wrapper.vm.showLimitView = true;
                wrapper.vm.selectedFilteredRegions = ["Region3", "Region1"];

                expect(wrapper.vm.limitSpecificsChartData(dataByStatistic)).to.deep.equal({
                    Male: {Region3: {2021: 2}, Region1: {2021: 0}},
                    Female: {Region3: {2021: 102}, Region1: {2021: 100}}
                });
            });
            it("should return the data unchanged and hide the limit view if the bar limit is not exceeded", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 12;
                wrapper.vm.showLimitView = true;

                expect(wrapper.vm.limitSpecificsChartData(dataByStatistic)).to.equal(dataByStatistic);
                expect(wrapper.vm.showLimitView).to.be.false;
            });
            it("should return the data unchanged if no bar limit is configured", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = null;

                expect(wrapper.vm.limitSpecificsChartData(dataByStatistic)).to.equal(dataByStatistic);
                expect(wrapper.vm.showLimitView).to.be.false;
            });
            it("should return the data unchanged for empty data", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 2;

                expect(wrapper.vm.limitSpecificsChartData({})).to.deep.equal({});
                expect(wrapper.vm.showLimitView).to.be.false;
            });
        });
        describe("addSelectedFilteredRegions", () => {
            it("should set the selected regions, resize the bar chart and redraw it", () => {
                wrapper = createWrapper();
                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData"),
                    updateChartSizeStub = sinon.stub(wrapper.vm, "updateChartSize");

                wrapper.vm.diagramType = "bar";
                wrapper.vm.selectedFilteredRegions = ["aaaa", "bbbb"];
                wrapper.vm.addSelectedFilteredRegions(["aaaa", "bbbb", "cccc"]);

                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(["aaaa", "bbbb", "cccc"]);
                expect(updateChartSizeStub.calledOnce).to.be.true;
                expect(handleChartDataStub.calledOnce).to.be.true;
                expect(handleChartDataStub.firstCall.args[1]).to.deep.equal(["aaaa", "bbbb", "cccc"]);
            });
            it("should remove deselected regions without resizing a line chart", () => {
                wrapper = createWrapper();
                const handleChartDataStub = sinon.stub(wrapper.vm, "handleChartData"),
                    updateChartSizeStub = sinon.stub(wrapper.vm, "updateChartSize");

                wrapper.vm.diagramType = "line";
                wrapper.vm.selectedFilteredRegions = ["aaaa", "bbbb"];
                wrapper.vm.addSelectedFilteredRegions(["bbbb"]);

                expect(wrapper.vm.selectedFilteredRegions).to.deep.equal(["bbbb"]);
                expect(updateChartSizeStub.notCalled).to.be.true;
                expect(handleChartDataStub.firstCall.args[1]).to.deep.equal(["bbbb"]);
            });
        });
        describe("updateChartSize", () => {
            it("should enlarge the chart by 45 pixels per selected region exceeding the bar limit", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 2;
                wrapper.vm.selectedFilteredRegions = ["a", "b", "c", "d"];

                wrapper.vm.updateChartSize();

                expect(wrapper.vm.canvasSize).to.equal("490px");
            });
            it("should reset the chart size if the bar limit is not exceeded", () => {
                wrapper = createWrapper();
                dashboardStore.barLimit = 2;
                wrapper.vm.canvasSize = "490px";
                wrapper.vm.selectedFilteredRegions = ["a"];

                wrapper.vm.updateChartSize();

                expect(wrapper.vm.canvasSize).to.be.undefined;
            });
        });
        describe("createColorPalette", () => {
            it("should return expected result", () => {
                wrapper = createWrapper();

                wrapper.vm.selectableColorPalettes = [{key: "YlGn"}];

                expect(wrapper.vm.createColorPalette()).to.deep.equal(
                    [[255, 255, 204], [194, 230, 153], [120, 198, 121], [49, 163, 84], [0, 104, 55]]
                );
            });
        });
        describe("getSelectedLevelRegionNameAttributeInDepth", () => {
            it("should", () => {
                wrapper = createWrapper();
                const obj = {
                        "attrName": ["bundesland"],
                        "name": "Bundesland",
                        "child": {
                            "attrName": ["statistisches_gebiet"],
                            "name": "Kreise und Städte",
                            "child": {
                                "attrName": ["statistisches_gebiet"],
                                "name": "Gemeinden"
                            }
                        }
                    },
                    nameAttribute = wrapper.vm.getSelectedLevelRegionNameAttributeInDepth(obj);

                expect(nameAttribute).to.deep.equal(obj.child.child);
            });
            it("should", () => {
                wrapper = createWrapper();
                const obj = {
                        "attrName": ["bundesland"],
                        "name": "Bundesland"
                    },
                    nameAttribute = wrapper.vm.getSelectedLevelRegionNameAttributeInDepth(obj);

                expect(nameAttribute).to.deep.equal(obj);
            });
        });
        describe("flattenRegionHierarchy", () => {
            it("should flatten the given object", () => {
                wrapper = createWrapper();
                const obj = {
                    "attrName": ["bundesland"],
                    "name": "Bundesland",
                    "child": {
                        "attrName": ["statistisches_gebiet"],
                        "name": "Kreise und Städte"
                    }
                };

                wrapper = createWrapper();
                wrapper.vm.flattenedRegions = [];
                wrapper.vm.flattenRegionHierarchy(obj);

                expect(wrapper.vm.flattenedRegions).to.deep.equal([obj, obj.child]);
            });
        });
        describe("getRegionsOptionsForLastChild", () => {
            it("should return an empty array if flattenedRegions is empty", async () => {
                wrapper = createWrapper();

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.be.an("array").that.is.empty;
            });
            it("should return the values of the last child if they are already present", async () => {
                wrapper = createWrapper();
                wrapper.vm.flattenedRegions = [{attrName: "foo", values: [{title: "foo", value: "foo"}]}];

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.deep.equal(["foo"]);
            });
            it("should return an empty array if no layer is found", async () => {
                wrapper = createWrapper();
                setLevel({layerId: ["1234"]});
                wrapper.vm.flattenedRegions = [{attrName: "foo"}];
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.be.an("array").that.is.empty;
            });
            it("should return an empty array if selectedLevel has no layerId", async () => {
                wrapper = createWrapper();
                setLevel({});
                wrapper.vm.flattenedRegions = [{attrName: "foo"}];

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.be.an("array").that.is.empty;
            });
            it("should return an empty array if no unique object for the last child is given", async () => {
                wrapper = createWrapper();
                setLevel({layerId: ["1234"]});
                wrapper.vm.flattenedRegions = [{attrName: "foo"}];
                sinon.stub(rawLayerList, "getLayerWhere").returns({});
                sinon.stub(getOAFFeature, "getUniqueValuesByScheme").resolves({});

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.be.an("array").that.is.empty;
            });
            it("should return the unique values for the last child", async () => {
                wrapper = createWrapper();
                setLevel({layerId: ["1234"]});
                wrapper.vm.flattenedRegions = [{attrName: "foo"}];
                sinon.stub(rawLayerList, "getLayerWhere").returns({});
                sinon.stub(getOAFFeature, "getUniqueValuesByScheme").resolves({foo: {bar: true, fob: true}});

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.deep.equal(["bar", "fob"]);
            });
            it("should request the unique values for every layer of the selected level", async () => {
                wrapper = createWrapper();
                const getLayerWhereStub = sinon.stub(rawLayerList, "getLayerWhere"),
                    getUniqueValuesStub = sinon.stub(getOAFFeature, "getUniqueValuesByScheme").resolves({foo: {bar: true, fob: true}});

                getLayerWhereStub.withArgs({id: "1234"}).returns({url: "url1", collection: "col1"});
                getLayerWhereStub.withArgs({id: "5678"}).returns({url: "url2", collection: "col2"});
                setLevel({layerId: ["1234", "5678"]});
                wrapper.vm.flattenedRegions = [{attrName: "foo"}];

                expect(await wrapper.vm.getRegionsOptionsForLastChild()).to.deep.equal(["bar", "fob"]);
                expect(getUniqueValuesStub.calledWith("url1", "col1", ["foo"])).to.be.true;
                expect(getUniqueValuesStub.calledWith("url2", "col2", ["foo"])).to.be.true;
            });
        });
        describe("generateDownloadName", () => {
            it("should return a donwload name", async () => {
                wrapper = createWrapper();
                wrapper.vm.chosenStatisticName = "statName";
                await wrapper.vm.$nextTick();

                const date = dayjs().format("YYYY-MM-DD");

                expect(wrapper.vm.generateDownloadName()).to.equal(`statName-${date}.png`);
            });
        });
    });
});
