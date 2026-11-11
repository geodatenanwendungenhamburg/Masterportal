import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import {createStore} from "vuex";
import StatisticDashboardFilterRegions from "@modules/statisticDashboard/components/StatisticDashboardFilterRegions.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";
import {Multiselect} from "vue-multiselect";
import sinon from "sinon";


describe("src/modules/statiscticDashboard/components/StatisticDashboardFilterRegions.vue", () => {
    const factory = {
        createVuexStore: () => {
            return createStore({
                modules: {
                    Maps: {
                        namespaced: true,
                        getters: {
                            projection: () => {
                                return {
                                    id: "http://www.opengis.net/gml/srs/epsg.xml#25832",
                                    name: "EPSG:25832",
                                    projName: "utm",
                                    getCode: () => "EPSG:25832"
                                };
                            }
                        }
                    }
                }
            });
        }
    };

    let pinia;

    beforeEach(() => {
        ({pinia} = initTestPinia());
    });

    describe.skip("Component DOM", () => {
        it("should exist", () => {
            const store = factory.createVuexStore(),
                wrapper = shallowMount(StatisticDashboardFilterRegions, {
                    propsData: {
                        regions: []
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });

            expect(wrapper.exists()).to.be.true;
        });

        it("should find one vue multiselect component and no buttos for top level regions", () => {
            const store = factory.createVuexStore(),
                wrapper = shallowMount(StatisticDashboardFilterRegions, {
                    propsData: {
                        regions: [{
                            attrName: "atlantis",
                            name: "Atlantis",
                            values: [],
                            selectedValues: []
                        }]
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });

            expect(wrapper.findAllComponents(Multiselect)).to.be.an("array").with.lengthOf(1);
            expect(wrapper.find("button").exists()).to.be.false;
        });

        it("should find two vue multiselect components and no buttos for top level regions", () => {
            const store = factory.createVuexStore(),
                wrapper = shallowMount(StatisticDashboardFilterRegions, {
                    propsData: {
                        regions: [
                            {
                                attrName: "atlantis",
                                name: "Atlantis",
                                values: [],
                                selectedValues: []
                            },
                            {
                                attrName: "auenland",
                                name: "Auenland",
                                values: [],
                                selectedValues: []
                            }
                        ]
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });

            expect(wrapper.findAllComponents(Multiselect)).to.be.an("array").with.lengthOf(2);
            expect(wrapper.find("button").exists()).to.be.false;
        });

        it("should find one vue multiselect components and buttos for top level regions", () => {
            const store = factory.createVuexStore(),
                wrapper = shallowMount(StatisticDashboardFilterRegions, {
                    propsData: {
                        regions: [
                            {
                                attrName: "atlantis",
                                name: "Atlantis",
                                values: [{label: "Hamen"}, {label: "Bremburg"}],
                                selectedValues: [],
                                child: {}
                            },
                            {
                                attrName: "auenland",
                                name: "Auenland",
                                values: [],
                                selectedValues: []
                            }
                        ]
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });

            expect(wrapper.findAllComponents(Multiselect)).to.be.an("array").with.lengthOf(1);
            expect(wrapper.findAll("button")).to.be.an("array").with.lengthOf(3);
            expect(wrapper.findAll("button").at(1).text()).to.be.equal("Hamen");
            expect(wrapper.findAll("button").at(2).text()).to.be.equal("Bremburg");
        });
    });
    describe("methods", () => {
        describe("hasRegionChild", () => {
            it("should return true if given object has the key child", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.hasRegionChild({child: true})).to.be.true;
            });
            it("should return false if given object has no key child", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.hasRegionChild({})).to.be.false;
            });
        });
        describe("isAllSelected", () => {
            const values = [
                {value: "Schwerin", title: "Schwerin"},
                {value: "Anklam", title: "Anklam"}
            ];
            let wrapper;

            beforeEach(() => {
                wrapper = shallowMount(StatisticDashboardFilterRegions, {
                    global: {
                        plugins: [factory.createVuexStore(), pinia]
                    }
                });
            });

            it("should return false for invalid regions", () => {
                [undefined, null, "", [], {}].forEach(value => {
                    expect(wrapper.vm.isAllSelected(value)).to.be.false;
                });
            });

            it("should return false if the region has no values", () => {
                expect(wrapper.vm.isAllSelected({values: [], selectedValues: []})).to.be.false;
            });

            it("should return false if not all values are selected", () => {
                expect(wrapper.vm.isAllSelected({values, selectedValues: [values[0]]})).to.be.false;
            });

            it("should return true if all values are selected", () => {
                expect(wrapper.vm.isAllSelected({values, selectedValues: [...values]})).to.be.true;
            });
        });
        describe("setSelectedValuesToRegion", () => {
            it("updates and clears the selected regions for a leaf region", async () => {
                const store = factory.createVuexStore(),
                    dashboardStore = useStatisticDashboardStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    selectedValues = [{value: "Hamburg", title: "Hamburg"}];

                await wrapper.vm.setSelectedValuesToRegion(selectedValues, {});
                expect(dashboardStore.selectedRegions).to.deep.equal(selectedValues);

                await wrapper.vm.setSelectedValuesToRegion([], {});
                expect(dashboardStore.selectedRegions).to.deep.equal([]);
            });

            it("clears child and selected regions when the parent selection is cleared", async () => {
                const store = factory.createVuexStore(),
                    dashboardStore = useStatisticDashboardStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    region = {
                        child: {
                            values: [{value: "Hamburg"}],
                            selectedValues: [{value: "Hamburg"}]
                        }
                    };

                dashboardStore.selectedRegions = [{value: "Hamburg"}];
                await wrapper.vm.setSelectedValuesToRegion([], region);

                expect(region.child.values).to.deep.equal([]);
                expect(region.child.selectedValues).to.deep.equal([]);
                expect(dashboardStore.selectedRegions).to.deep.equal([]);
            });

            it("loads child values when the parent selection is not empty", async () => {
                const store = factory.createVuexStore(),
                    dashboardStore = useStatisticDashboardStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    region = {child: {attrName: "child", values: [], selectedValues: []}},
                    stubGetValuesFromLayer = sinon.stub(wrapper.vm, "getValuesFromLayer").resolves({child: {Hamburg: true}});

                dashboardStore.data = [{levelName: "test", layerId: "layer", mappingFilter: {statisticsAttributes: {}}}];
                dashboardStore.selectedLevelName = "test";
                dashboardStore.selectedRegions = [{value: "existing"}];
                await wrapper.vm.setSelectedValuesToRegion(["value"], region);

                expect(stubGetValuesFromLayer.calledOnceWith("layer", region, false)).to.be.true;
                expect(region.child.values).to.deep.equal([{title: "Hamburg", value: "Hamburg"}]);
                expect(dashboardStore.selectedRegions).to.deep.equal([{value: "existing"}]);
            });
        });
        describe("updatesRegionSelectedValues", () => {
            it("should remove the correct value", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    selectedValues = [{title: "Mordor"}, {title: "Manhatten"}],
                    values = [{title: "Mordor"}],
                    newSelectedValues = wrapper.vm.updatesRegionSelectedValues(selectedValues, values);

                expect(newSelectedValues).to.deep.equal([{title: "Mordor"}]);

            });

            it("should neither remove or add any value", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    selectedValues = [{title: "Mordor"}, {title: "Manhatten"}],
                    values = [{title: "Mordor"}, {title: "Manhatten"}, {title: "Wilhelmsburg"}],
                    newSelectedValues = wrapper.vm.updatesRegionSelectedValues(selectedValues, values);

                expect(newSelectedValues).to.deep.equal([{title: "Mordor"}, {title: "Manhatten"}]);
            });

            it("should remove all selected values", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    selectedValues = [{label: "Mordor"}, {label: "Manhatten"}],
                    values = [],
                    newSelectedValues = wrapper.vm.updatesRegionSelectedValues(selectedValues, values);

                expect(newSelectedValues).to.deep.equal([]);
            });
        });
        describe("updatesTopLevelRegionSelectedValues", () => {
            it("should call 'setSelectedValuesToRegion' with the correct params", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    stubSetSelectedValuesToRegion = sinon.stub(wrapper.vm, "setSelectedValuesToRegion"),
                    region = {
                        selectedValues: [{value: "Mordor"}, {value: "Manhatten"}]
                    };

                wrapper.vm.updatesTopLevelRegionSelectedValues({value: "Mordor"}, region);

                expect(stubSetSelectedValuesToRegion.calledWith([{value: "Manhatten"}], region)).to.be.true;
            });

            it("should call 'setSelectedValuesToRegion' with the correct params", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    stubSetSelectedValuesToRegion = sinon.stub(wrapper.vm, "setSelectedValuesToRegion"),
                    region = {
                        selectedValues: [{value: "Mordor"}, {value: "Manhatten"}]
                    };

                wrapper.vm.updatesTopLevelRegionSelectedValues({value: "Wilhelmsburg"}, region);

                expect(stubSetSelectedValuesToRegion.calledWith([{value: "Mordor"}, {value: "Manhatten"}, {value: "Wilhelmsburg"}], region)).to.be.true;
            });
        });
        describe("toggleButtonActive", () => {
            it("should get the string 'active-button'", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    classString = wrapper.vm.toggleButtonActive({value: "Mordor"}, [{value: "Mordor"}, {value: "Manhatten"}]);

                expect(classString).to.be.equal("active-button");
            });

            it("should get an empty string", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    classString = wrapper.vm.toggleButtonActive({value: "Mordor"}, [{value: "Manhatten"}]);

                expect(classString).to.be.equal("");
            });
        });
        describe("selectAll", () => {
            it("should call 'setSelectedValuesToRegion' with the correct parameter", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    }),
                    stubSetSelectedValuesToRegion = sinon.stub(wrapper.vm, "setSelectedValuesToRegion"),
                    region = {
                        values: [{value: "test1"}, {value: "test2"}],
                        selectedValues: [{value: "Mordor"}]
                    };

                wrapper.vm.selectAll(region);

                expect(stubSetSelectedValuesToRegion.calledWith([{value: "Mordor"}, {value: "test1"}, {value: "test2"}], region)).to.be.true;
            });
        });
        describe.skip("requestScheme", () => {
            it("should return false if the first param is not an object", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.requestScheme([])).to.be.false;
                expect(wrapper.vm.requestScheme(null)).to.be.false;
                expect(wrapper.vm.requestScheme(true)).to.be.false;
                expect(wrapper.vm.requestScheme(false)).to.be.false;
                expect(wrapper.vm.requestScheme("1234")).to.be.false;
                expect(wrapper.vm.requestScheme(1234)).to.be.false;
                expect(wrapper.vm.requestScheme(undefined)).to.be.false;
            });
            it("should return false if the second param is false", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.requestScheme({}, false)).to.be.false;
            });
            it("should return true if given region has all selected and parent snippets aswell", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: []
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.requestScheme({
                    attrName: "auenland",
                    name: "Auenland",
                    values: ["foo"],
                    selectedValues: ["foo"]
                }, true)).to.be.true;
            });
            it("should return true if given region has all selected and parent snippets aswell", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: [
                                {
                                    attrName: "atlantis",
                                    name: "Atlantis",
                                    values: ["foo"],
                                    selectedValues: ["foo"]
                                },
                                {
                                    attrName: "auenland",
                                    name: "Auenland",
                                    values: ["foo"],
                                    selectedValues: ["foo"]
                                }
                            ]
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.requestScheme({
                    attrName: "auenland",
                    name: "Auenland",
                    values: ["foo"],
                    selectedValues: ["foo"]
                }, true)).to.be.true;
            });
            it("should return false if given region has all selected and one parent snippet doesnt", () => {
                const store = factory.createVuexStore(),
                    wrapper = shallowMount(StatisticDashboardFilterRegions, {
                        propsData: {
                            regions: [
                                {
                                    attrName: "atlantis",
                                    name: "Atlantis",
                                    values: ["foo", "bar"],
                                    selectedValues: ["foo"]
                                },
                                {
                                    attrName: "auenland",
                                    name: "Auenland",
                                    values: ["foo"],
                                    selectedValues: ["foo"]
                                }
                            ]
                        },
                        global: {
                            plugins: [store, pinia]
                        }
                    });

                expect(wrapper.vm.requestScheme({
                    attrName: "auenland",
                    name: "Auenland",
                    values: ["foo"],
                    selectedValues: ["foo"]
                }, true)).to.be.false;
            });
        });
    });
});
