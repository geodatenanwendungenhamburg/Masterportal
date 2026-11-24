import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import sinon from "sinon";
import StatisticDashboardCarousel from "@modules/statisticDashboard/components/StatisticDashboardCarousel.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";

describe("src/modules/statiscticDashboard/components/StatisticDashboardCarousel.vue", () => {
    let openStub,
        originalOpen,
        pinia,
        statisticDashboardStore;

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
        ({pinia} = initTestPinia());
        statisticDashboardStore = useStatisticDashboardStore();
        statisticDashboardStore.$patch({
            chosenStatisticName: "",
            selectedDates: [{value: "2024"}],
            selectedReferenceData: "",
            selectedRegions: [{value: "Region", title: "Region"}],
            selectedSpecificsTags: {arbeitslose_jahresdurchschnitt: ["key1"]},
            data: [{
                levelName: "test",
                layerId: ["layer1", "layer2"],
                mappingFilter: {
                    statisticsAttributes: {
                        arbeitnehmer_inland_tausend: {
                            key: "arbeitnehmer_inland_tausend",
                            name: "Arbeitnehmer (Inland) in 1.000",
                            category: "Beschäftigte"
                        },
                        arbeitslose_jahresdurchschnitt: {
                            key: "arbeitslose_jahresdurchschnitt",
                            name: "Arbeitslose",
                            category: "Beschäftigte",
                            specifics: {key1: [], key2: []}
                        }
                    }
                }
            }],
            selectedLevelName: "test",
            selectedStatisticsKeys: ["arbeitnehmer_inland_tausend", "arbeitslose_jahresdurchschnitt"],
            flattenedRegions: [{
                values: [{value: "Region", title: "Region"}]
            }]
        });
    });

    afterEach(() => {
        global.window.open = originalOpen;
        sinon.restore();
    });

    /**
     * Mounts the component with the test store.
     * @param {Object} [props] The props of the component.
     * @returns {Object} The wrapper.
     */
    function createWrapper (props = {}) {
        return shallowMount(StatisticDashboardCarousel, {
            props,
            global: {
                plugins: [pinia]
            }
        });
    }

    describe("Component DOM", () => {
        it("should exist", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.exists()).to.be.true;
        });

        it("should find IconButton components", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.findComponent({name: "IconButton"}).exists()).to.be.true;
        });

        it("should find a static-name container", () => {
            const wrapper = createWrapper({showAll: true});

            wrapper.vm.chosenStatisticName = "name";

            expect(wrapper.find(".static-name").exists()).to.be.true;
        });

        it("should open the description popover by clicking the info IconButton", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia],
                    stubs: {IconButton: false, FlatButton: false}
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";
            await wrapper.vm.$nextTick();
            wrapper.findAllComponents({name: "IconButton"}).find(button => button.props("icon") === "bi bi-info-circle").vm.$emit("click");
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.true;
            expect(openStub.notCalled).to.be.true;
            wrapper.unmount();
        });

        it("should open the metadata by clicking the metadata link in the description popover", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia],
                    stubs: {IconButton: false, FlatButton: false}
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";
            await wrapper.vm.$nextTick();
            wrapper.findAllComponents({name: "IconButton"}).find(button => button.props("icon") === "bi bi-info-circle").vm.$emit("click");
            await wrapper.vm.$nextTick();
            await wrapper.find("#statistic-description-metadata").trigger("click");

            expect(openStub.calledOnceWith("https://meta.de/?id=123", "_blank")).to.be.true;
            wrapper.unmount();
        });

        it("should find a statistic-list element", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.find("#statistic-list").exists()).to.be.true;
            expect(wrapper.find("#statistic-list").findAll("option")).to.have.lengthOf(3);
        });

        it("should not find a statistic-list element", async () => {
            statisticDashboardStore.selectedStatisticsKeys = ["arbeitnehmer_inland_tausend"];

            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#statistic-list").exists()).to.be.false;
        });

        it("should not find a subtitle element", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.find(".subtitle").exists()).to.be.false;
        });

        it("should find a subtitle element", async () => {
            const wrapper = createWrapper({showAll: true});

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.find(".subtitle").exists()).to.be.true;
        });
    });

    describe("Computed Properties", () => {
        it("should set referenceSubTitle to true", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.vm.referenceSubTitle).to.be.true;
        });

        it("should set totalStatistics to 2", () => {
            const wrapper = createWrapper({showAll: true});

            expect(wrapper.vm.totalStatistics).to.equal(2);
        });

        it("should return the active specifics tags of the current statistic", async () => {
            const wrapper = createWrapper({showAll: true});

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.vm.specificsTags).to.deep.equal(["key1"]);
        });

        it("should return an empty array if the current statistic has specifics but no active tag", async () => {
            statisticDashboardStore.selectedSpecificsTags = {"arbeitnehmer_inland_tausend": ["key1"]};
            const wrapper = createWrapper({showAll: true});

            await wrapper.setData({indexSelectedStatistics: 1});

            expect(wrapper.vm.specificsTags).to.deep.equal([]);
            expect(wrapper.find(".statistic-name").exists()).to.be.true;
        });

        it("should return the metadata link if show_doc_url and md_id are set", () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});

            const wrapper = createWrapper({showAll: true});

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

                const wrapper = createWrapper({showAll: true});

                expect(wrapper.vm.metadataLink).to.equal("");
            });
        });
    });

    describe("description", () => {
        it("should return the description of the chosen statistic", () => {
            statisticDashboardStore.statisticDescriptions = {arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"};
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";

            expect(wrapper.vm.description).to.equal("Anzahl der Arbeitslosen");
        });
        it("should return an empty string if the chosen statistic has no description", () => {
            statisticDashboardStore.statisticDescriptions = {arbeitnehmer_inland_tausend: "Anzahl der Arbeitnehmer"};
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";

            expect(wrapper.vm.description).to.equal("");
        });
        it("should return an empty string if no statistic is chosen", () => {
            statisticDashboardStore.statisticDescriptions = {arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"};
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.vm.description).to.equal("");
        });
    });

    describe("description popover", () => {
        /**
         * Mounts the component with the real IconButton and opens the description popover of the statistic "Arbeitslose".
         * @param {Object} [descriptions={}] The descriptions of the statistics.
         * @returns {Promise<Object>} The wrapper.
         */
        async function openPopover (descriptions = {}) {
            statisticDashboardStore.statisticDescriptions = descriptions;
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia],
                    stubs: {IconButton: false, FlatButton: false}
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";
            await wrapper.vm.$nextTick();
            await wrapper.find("#statistic-description-button").trigger("click");

            return wrapper;
        }

        it("should not show the info button if there is neither a description nor a metadata link", () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = shallowMount(StatisticDashboardCarousel, {
                props: {showAll: true},
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.chosenStatisticName = "Arbeitslose";

            expect(wrapper.vm.hasInfo).to.be.false;
            expect(wrapper.find(".description-wrapper").exists()).to.be.false;
        });
        it("should show the description and no metadata link if there is no metadata", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            expect(wrapper.find(".description-text").text()).to.equal("Anzahl der Arbeitslosen");
            expect(wrapper.find("#statistic-description-metadata").exists()).to.be.false;
            wrapper.unmount();
        });
        it("should show only the metadata link if there is no description", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
            const wrapper = await openPopover();

            expect(wrapper.find(".description-text").exists()).to.be.false;
            expect(wrapper.find("#statistic-description-metadata").exists()).to.be.true;
            wrapper.unmount();
        });
        it("should close the popover by clicking the close button", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            await wrapper.find(".description-close button").trigger("click");

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.false;
            wrapper.unmount();
        });
        it("should close the popover on escape", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.false;
            wrapper.unmount();
        });
        it("should not close the popover on another key", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            document.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter"}));
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.true;
            wrapper.unmount();
        });
        it("should close the popover by clicking outside of it", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            document.body.click();
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.false;
            wrapper.unmount();
        });
        it("should not register the document listeners while the popover is closed", () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const addSpy = sinon.spy(document, "addEventListener"),
                wrapper = shallowMount(StatisticDashboardCarousel, {
                    props: {showAll: true},
                    global: {
                        plugins: [pinia]
                    }
                });

            expect(addSpy.calledWith("click", wrapper.vm.handleOutsideClick)).to.be.false;
            expect(addSpy.calledWith("keydown", wrapper.vm.handleEscape)).to.be.false;
            wrapper.unmount();
        });
        it("should register the document listeners while the popover is open and remove them after closing", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const addSpy = sinon.spy(document, "addEventListener"),
                removeSpy = sinon.spy(document, "removeEventListener"),
                wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            expect(addSpy.calledWith("click", wrapper.vm.handleOutsideClick)).to.be.true;
            expect(addSpy.calledWith("keydown", wrapper.vm.handleEscape)).to.be.true;

            await wrapper.find(".description-close button").trigger("click");

            expect(removeSpy.calledWith("click", wrapper.vm.handleOutsideClick)).to.be.true;
            expect(removeSpy.calledWith("keydown", wrapper.vm.handleEscape)).to.be.true;
            wrapper.unmount();
        });
        it("should remove the document listeners if the component is unmounted with an open popover", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const removeSpy = sinon.spy(document, "removeEventListener"),
                wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"}),
                {handleOutsideClick, handleEscape} = wrapper.vm;

            wrapper.unmount();

            expect(removeSpy.calledWith("click", handleOutsideClick)).to.be.true;
            expect(removeSpy.calledWith("keydown", handleEscape)).to.be.true;
        });
        it("should label the metadata link with its text for screen readers", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
            const wrapper = await openPopover();

            expect(wrapper.find("#statistic-description-metadata").attributes("aria-label")).to.include("showMetadata");
            wrapper.unmount();
        });
        it("should toggle the popover by clicking the info button twice", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
            const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

            await wrapper.find("#statistic-description-button").trigger("click");

            expect(wrapper.find("#statistic-description-popover").exists()).to.be.false;
            wrapper.unmount();
        });

        describe("shortened description", () => {
            const longDescription = "Anzahl der Arbeitslosen im Jahresdurchschnitt";

            /**
             * Opens the popover with a long description and a maximum description length of 20 characters.
             * @returns {Promise<Object>} The wrapper.
             */
            async function openPopoverWithLongDescription () {
                const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: longDescription});

                await wrapper.setData({maxDescriptionLength: 20});

                return wrapper;
            }

            it("should show a short description completely and without toggle button", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Anzahl der Arbeitslosen"});

                expect(wrapper.vm.isDescriptionTruncated).to.be.false;
                expect(wrapper.find(".description-text").text()).to.equal("Anzahl der Arbeitslosen");
                expect(wrapper.find("#statistic-description-toggle").exists()).to.be.false;
                wrapper.unmount();
            });
            it("should shorten a long description at a word boundary and add an ellipsis", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopoverWithLongDescription(),
                    toggle = wrapper.find("#statistic-description-toggle");

                expect(wrapper.vm.isDescriptionTruncated).to.be.true;
                expect(wrapper.find(".description-text").text()).to.equal("Anzahl der…");
                expect(toggle.exists()).to.be.true;
                expect(toggle.attributes("aria-expanded")).to.equal("false");
                expect(toggle.text()).to.include("showMore");
                wrapper.unmount();
            });
            it("should cut a long description without spaces at the maximum length", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopover({arbeitslose_jahresdurchschnitt: "Arbeitslosenquotenberechnungsgrundlage"});

                await wrapper.setData({maxDescriptionLength: 10});

                expect(wrapper.find(".description-text").text()).to.equal("Arbeitslos…");
                wrapper.unmount();
            });
            it("should expand and collapse the description by clicking the toggle button", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopoverWithLongDescription();

                await wrapper.find("#statistic-description-toggle").trigger("click");

                expect(wrapper.find(".description-text").text()).to.equal(longDescription);
                expect(wrapper.find("#statistic-description-toggle").attributes("aria-expanded")).to.equal("true");
                expect(wrapper.find("#statistic-description-toggle").text()).to.include("showLess");

                await wrapper.find("#statistic-description-toggle").trigger("click");

                expect(wrapper.find(".description-text").text()).to.equal("Anzahl der…");
                wrapper.unmount();
            });
            it("should keep the popover open when clicking the toggle button", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopoverWithLongDescription();

                await wrapper.find("#statistic-description-toggle").trigger("click");

                expect(wrapper.find("#statistic-description-popover").exists()).to.be.true;
                wrapper.unmount();
            });
            it("should collapse the description again after closing the popover", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopoverWithLongDescription();

                await wrapper.find("#statistic-description-toggle").trigger("click");
                await wrapper.find(".description-close button").trigger("click");
                await wrapper.find("#statistic-description-button").trigger("click");

                expect(wrapper.vm.descriptionExpanded).to.be.false;
                expect(wrapper.find(".description-text").text()).to.equal("Anzahl der…");
                wrapper.unmount();
            });
            it("should collapse the description again if another statistic is chosen", async () => {
                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);
                const wrapper = await openPopoverWithLongDescription();

                await wrapper.find("#statistic-description-toggle").trigger("click");
                wrapper.vm.chosenStatisticName = "Arbeitnehmer (Inland) in 1.000";
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.descriptionExpanded).to.be.false;
                wrapper.unmount();
            });
        });
    });

    describe("Methods", () => {
        describe("prevStatistic", () => {
            it("should set the chosenStatisticName to the previous name", async () => {
                const wrapper = createWrapper({showAll: true}),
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
                const wrapper = createWrapper({showAll: true}),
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
                    wrapper = createWrapper({showAll: true});

                sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => ({layer1, layer2})[id]);
                wrapper.vm.chosenStatisticName = "Arbeitslose";

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.deep.equal(layer2);
            });

            it("should return the first layer if no layer contains the chosen statistic", () => {
                const layer1 = {id: "layer1"},
                    wrapper = createWrapper({showAll: true});

                sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => id === "layer1" ? layer1 : undefined);
                wrapper.vm.chosenStatisticName = "Arbeitslose";

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.deep.equal(layer1);
            });

            it("should return undefined if no layer was found", () => {
                const wrapper = createWrapper({showAll: true});

                sinon.stub(rawLayerList, "getLayerWhere").returns(undefined);

                expect(wrapper.vm.getLayerOfChosenStatistic()).to.be.undefined;
            });
        });

        describe("openMetadata", () => {
            it("should open the metadata link of the chosen statistic", () => {
                const wrapper = createWrapper({showAll: true});

                sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: [{show_doc_url: "https://meta.de/?id=", md_id: "123"}]});
                wrapper.vm.chosenStatisticName = "Arbeitslose";
                wrapper.vm.openMetadata();

                expect(openStub.calledOnceWith("https://meta.de/?id=123", "_blank")).to.be.true;
            });

            it("should not open anything if no metadata was found", () => {
                const wrapper = createWrapper({showAll: true});

                sinon.stub(rawLayerList, "getLayerWhere").returns({datasets: []});
                wrapper.vm.openMetadata();

                expect(openStub.notCalled).to.be.true;
            });
        });
    });
});
