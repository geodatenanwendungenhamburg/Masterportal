import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {createStore} from "vuex";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import sinon from "sinon";
import StatisticDashboardCarousel from "@modules/statisticDashboard/components/StatisticDashboardCarousel.vue";

describe("src/modules/statiscticDashboard/components/StatisticDashboardCarousel.vue", () => {
    let openStub,
        originalOpen,
        store;

    beforeAll(() => {
        i18next.init({
            lng: "cimode",
            debug: false
        });
    });

    beforeEach(() => {
        originalOpen = global.window.open;
        openStub = sinon.stub();
        global.window.open = openStub;
        store = createStore({
            namespaced: true,
            modules: {
                Modules: {
                    namespaced: true,
                    modules: {
                        StatisticDashboard: {
                            namespaced: true,
                            mutations: {
                                setChosenStatisticName: (state, value) => {
                                    state.chosenStatisticName = value;
                                }
                            },
                            getters: {
                                chosenStatisticName: (state) => state.chosenStatisticName,
                                selectedDatesValues: () => [""],
                                selectedLevel: () => ({layerId: ["layer1", "layer2"]}),
                                selectedReferenceData: () => "",
                                selectedRegionsValues: () => [""],
                                selectedSpecificsTags: (state) => state.selectedSpecificsTags ?? {
                                    "arbeitslose_jahresdurchschnitt": ["key1"]
                                },
                                selectedStatistics: () => {
                                    return {
                                        "arbeitnehmer_inland_tausend": {
                                            "key": "arbeitnehmer_inland_tausend",
                                            "name": "Arbeitnehmer (Inland) in 1.000",
                                            "category": "Beschäftigte",
                                            "selectedOrder": 0
                                        },
                                        "arbeitslose_jahresdurchschnitt": {
                                            "key": "arbeitslose_jahresdurchschnitt",
                                            "name": "Arbeitslose",
                                            "category": "Beschäftigte",
                                            "selectedOrder": 1,
                                            "specifics": {
                                                "key1": "",
                                                "key2": ""
                                            }
                                        }
                                    };
                                }
                            }
                        }
                    }
                }
            }});
    });

    afterEach(() => {
        global.window.open = originalOpen;
        sinon.restore();
    });


    describe("Component DOM", () => {
        it("should exist", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.exists()).to.be.true;
        });

        it("should find IconButton components", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.findComponent({name: "IconButton"}).exists()).to.be.true;
        });

        it("should find a static-name container", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            wrapper.vm.setChosenStatisticName("name");

            expect(wrapper.find(".static-name").exists()).to.be.true;
        });

        it("should open the metadata by clicking the info IconButton", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                    global: {
                        plugins: [store]
                    }
                }),
                infoButton = wrapper.findAllComponents({name: "IconButton"}).find(button => button.props("icon") === "bi bi-info-circle");

            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
            wrapper.vm.setChosenStatisticName("Arbeitslose");
            infoButton.vm.$emit("click");

            expect(openStub.calledOnceWith("https://meta.de/?id=123", "_blank")).to.be.true;
        });

        it("should find a statistic-list element", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.find("#statistic-list").exists()).to.be.true;
        });

        it("should not find a statistic-list element", async () => {
            store = createStore({
                namespaced: true,
                modules: {
                    Modules: {
                        namespaced: true,
                        modules: {
                            StatisticDashboard: {
                                namespaced: true,
                                mutations: {
                                    setChosenStatisticName: (state, value) => {
                                        state.chosenStatisticName = value;
                                    }
                                },
                                getters: {
                                    chosenStatisticName: (state) => state.chosenStatisticName,
                                    selectedDatesValues: () => [""],
                                    selectedReferenceData: () => "",
                                    selectedRegionsValues: () => [""],
                                    selectedSpecificsTags: () => ({
                                        "arbeitslose_jahresdurchschnitt": ["key1"]
                                    }),
                                    selectedStatistics: () => {
                                        return {
                                            "arbeitnehmer_inland_tausend": {
                                                "key": "arbeitnehmer_inland_tausend",
                                                "name": "Arbeitnehmer (Inland) in 1.000",
                                                "category": "Beschäftigte",
                                                "selectedOrder": 0
                                            }
                                        };
                                    }
                                }
                            }
                        }
                    }
                }});

            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.find("#statistic-list").exists()).to.be.false;
        });

        it("should not find a subtitle element", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.find(".subtitle").exists()).to.be.false;
        });

        it("should find a subtitle element", async () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.find(".subtitle").exists()).to.be.true;
        });
    });

    describe("Computed Properties", () => {
        it("should set referenceSubTitle to true", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.referenceSubTitle).to.be.true;
        });

        it("should set totalStatistics to 2", () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.totalStatistics).to.equal(2);
        });

        it("should return the active specifics tags of the current statistic", async () => {
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.vm.specificsTags).to.deep.equal(["key1"]);
        });

        it("should return an empty array if the current statistic has specifics but no active tag", async () => {
            store.state.Modules.StatisticDashboard.selectedSpecificsTags = {"arbeitnehmer_inland_tausend": ["key1"]};
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.vm.specificsTags).to.deep.equal([]);
            expect(wrapper.find(".statistic-name").exists()).to.be.true;
        });

        it("should return the metadata link if show_doc_url and md_id are set", () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});

            const wrapper = shallowMount(StatisticDashboardCarousel, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.metadataLink).to.equal("https://meta.de/?id=123");
        });

        [
            {show_doc_url: "https://meta.de/?id="},
            {show_doc_url: "https://meta.de/?id=", md_id: null},
            {show_doc_url: "https://meta.de/?id=", md_id: ""},
            {md_id: "123"},
            {show_doc_url: null, md_id: "123"},
            {show_doc_url: "", md_id: "123"}
        ].forEach(dataset => {
            it(`should return an empty metadata link for dataset ${JSON.stringify(dataset)}`, () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [dataset]});

                const wrapper = shallowMount(StatisticDashboardCarousel, {
                    global: {
                        plugins: [store]
                    }
                });

                expect(wrapper.vm.metadataLink).to.equal("");
            });
        });
    });

    describe("Methods", () => {
        describe("prevStatistic", () => {
            it("should set the chosenStatisticName to the previous name", async () => {
                const wrapper = shallowMount(StatisticDashboardCarousel, {
                        global: {
                            plugins: [store]
                        }
                    }),
                    statistics = {
                        "arbeitnehmer_inland_tausend": {
                            "key": "arbeitnehmer_inland_tausend",
                            "name": "Arbeitnehmer (Inland) in 1.000",
                            "category": "Beschäftigte",
                            "selectedOrder": 0
                        },
                        "arbeitslose_jahresdurchschnitt": {
                            "key": "arbeitslose_jahresdurchschnitt",
                            "name": "Arbeitslose",
                            "category": "Beschäftigte",
                            "selectedOrder": 1
                        }
                    };

                wrapper.vm.prevStatistic(1, statistics);
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.chosenStatisticName).to.be.equal("Arbeitnehmer (Inland) in 1.000");
            });
        });
        describe("nextStatistic", () => {
            it("should set the chosenStatisticName to the next name", async () => {
                const wrapper = shallowMount(StatisticDashboardCarousel, {
                        global: {
                            plugins: [store]
                        }
                    }),
                    statistics = {
                        "arbeitnehmer_inland_tausend": {
                            "key": "arbeitnehmer_inland_tausend",
                            "name": "Arbeitnehmer (Inland) in 1.000",
                            "category": "Beschäftigte",
                            "selectedOrder": 0
                        },
                        "arbeitslose_jahresdurchschnitt": {
                            "key": "arbeitslose_jahresdurchschnitt",
                            "name": "Arbeitslose",
                            "category": "Beschäftigte",
                            "selectedOrder": 1
                        }
                    };

                wrapper.vm.nextStatistic(0, statistics);
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.chosenStatisticName).to.be.equal("Arbeitslose");
            });
        });

        describe("getLayerOfChosenStatistic", () => {
            it("should return the layer containing the chosen statistic", () => {
                const layer1 = {id: "layer1", gfiAttributes: {foo: "Foo"}},
                    layer2 = {id: "layer2", gfiAttributes: {arbeitslose_jahresdurchschnitt: "Arbeitslose"}},
                    wrapper = shallowMount(StatisticDashboardCarousel, {
                        global: {
                            plugins: [store]
                        }
                    });

                sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => ({layer1, layer2})[id]);
                wrapper.vm.setChosenStatisticName("Arbeitslose");

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.deep.equal(layer2);
            });

            it("should return the first layer if no layer contains the chosen statistic", () => {
                const layer1 = {id: "layer1"},
                    wrapper = shallowMount(StatisticDashboardCarousel, {
                        global: {
                            plugins: [store]
                        }
                    });

                sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => id === "layer1" ? layer1 : undefined);
                wrapper.vm.setChosenStatisticName("Arbeitslose");

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.deep.equal(layer1);
            });

            it("should return undefined if no layer was found", () => {
                const wrapper = shallowMount(StatisticDashboardCarousel, {
                    global: {
                        plugins: [store]
                    }
                });

                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.be.undefined;
            });
        });

        describe("openMetadata", () => {
            it("should open the metadata link of the chosen statistic", () => {
                const wrapper = shallowMount(StatisticDashboardCarousel, {
                    global: {
                        plugins: [store]
                    }
                });

                sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
                wrapper.vm.setChosenStatisticName("Arbeitslose");
                wrapper.vm.openMetadata();

                expect(openStub.calledOnceWith("https://meta.de/?id=123", "_blank")).to.be.true;
            });

            it("should not open anything if no metadata was found", () => {
                const wrapper = shallowMount(StatisticDashboardCarousel, {
                    global: {
                        plugins: [store]
                    }
                });

                sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: []});
                wrapper.vm.openMetadata();

                expect(openStub.notCalled).to.be.true;
            });
        });
    });
});
