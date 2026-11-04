import {createStore} from "vuex";
import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import sinon from "sinon";

import LayerSliderPlayerComponent from "@modules/layerSlider/components/LayerSliderPlayer.vue";
import LayerSlider from "@modules/layerSlider/store/indexLayerSlider.js";


describe("src/modules/layerSlider/components/LayerSliderPlayer.vue", () => {
    let store,
        wrapper;

    beforeEach(() => {
        store = createStore({
            modules: {
                namespaced: true,
                Modules: {
                    namespaced: true,
                    modules: {
                        LayerSlider
                    }
                }
            },
            actions: {
                replaceByIdInLayerConfig: sinon.stub()
            }
        });
    });


    it("renders the layerSliderPlayer elements", () => {
        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        expect(wrapper.find("#module-layer-slider-player").exists()).to.be.true;
        expect(wrapper.find("#module-layer-slider-player > div.progress").exists()).to.be.true;
        expect(wrapper.find("#module-layer-slider-player > div.input-group").exists()).to.be.true;
    });

    it("renders the progress-bar", () => {
        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        expect(wrapper.find("#module-layer-slider-player > div.progress").exists()).to.be.true;
        expect(wrapper.find("#module-layer-slider-player > div.progress > div.progress-bar").exists()).to.be.true;
        expect(wrapper.find("#module-layer-slider-player > div.progress > div.progress-bar > span.visually-hidden").exists()).to.be.true;
        expect(wrapper.find("#module-layer-slider-player > div.progress > div.progress-bar > span.visually-hidden").text()).equals("common:modules.layerSlider.displayLayers");
    });

    it("renders the input-group with buttons", () => {
        const buttonIds = ["play", "stop", "backward", "forward"];

        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        expect(wrapper.find("#module-layer-slider-player > div.input-group").exists()).to.be.true;
        expect(wrapper.findAll("#module-layer-slider-player > div.input-group > button").length).equals(4);

        wrapper.findAll("#module-layer-slider-player > div.input-group > button").forEach((button, index) => {
            expect(button.attributes("id")).equals(buttonIds[index]);
        });

        expect(wrapper.find("#module-layer-slider-player > div.input-group > label[for='title']").exists()).to.be.false;
        expect(wrapper.findComponent({name: "InputText"}).exists()).to.be.true;
        expect(wrapper.findComponent({name: "InputText"}).props("label")).equals("common:modules.layerSlider.title");
    });

    it("renders the input-group button pause if play is clicked", async () => {
        await store.commit("Modules/LayerSlider/setLayerIds", [
            {
                layerId: 0,
                index: 0
            },
            {
                layerid: 1,
                index: 1
            }
        ]);

        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        await wrapper.find("#module-layer-slider-player > div.input-group > button#play").trigger("click");

        expect(wrapper.find("#module-layer-slider-player > div.input-group > button#play").exists()).to.be.false;
        expect(wrapper.find("#module-layer-slider-player > div.input-group > button#pause").exists()).to.be.true;
    });

    it("skip to next layer with forward button", async () => {
        await store.commit("Modules/LayerSlider/setLayerIds", [
            {
                layerId: 0,
                index: 0
            },
            {
                layerid: 1,
                index: 1
            },
            {
                layerid: 2,
                index: 2
            }
        ]);
        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(0);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#forward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(1);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#forward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(2);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#forward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(0);
    });

    it("skip to previous layer with backward button", async () => {
        await store.commit("Modules/LayerSlider/setLayerIds", [
            {
                layerId: 0,
                index: 0
            },
            {
                layerid: 1,
                index: 1
            },
            {
                layerid: 2,
                index: 2
            }
        ]);
        wrapper = shallowMount(LayerSliderPlayerComponent, {
            global: {
                plugins: [store]
            }
        });

        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(0);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#backward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(2);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#backward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(1);

        await wrapper.find("#module-layer-slider-player > div.input-group > button#backward").trigger("click");
        expect(store.getters["Modules/LayerSlider/activeLayer"].index).equals(0);
    });

    describe("accessibility", () => {
        beforeEach(() => {
            store.commit("Modules/LayerSlider/setWindowsInterval", null);
            store.commit("Modules/LayerSlider/resetActiveLayer");
            store.commit("Modules/LayerSlider/setLayerIds", [
                {
                    layerId: 0,
                    index: 0
                },
                {
                    layerId: 1,
                    index: 1
                },
                {
                    layerId: 2,
                    index: 2
                }
            ]);
        });

        afterEach(() => {
            store.commit("Modules/LayerSlider/setWindowsInterval", null);
        });

        it("renders an aria-label for each button", async () => {
            const buttonLabels = {
                play: "common:modules.layerSlider.play",
                stop: "common:modules.layerSlider.stop",
                backward: "common:modules.layerSlider.backward",
                forward: "common:modules.layerSlider.forward"
            };

            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            Object.entries(buttonLabels).forEach(([id, label]) => {
                expect(wrapper.find(`#module-layer-slider-player > div.input-group > button#${id}`).attributes("aria-label")).equals(label);
            });

            await wrapper.find("#module-layer-slider-player > div.input-group > button#play").trigger("click");

            expect(wrapper.find("#module-layer-slider-player > div.input-group > button#pause").attributes("aria-label")).equals("common:modules.layerSlider.pause");
        });

        it("renders an aria-label and the value range at the progress-bar", () => {
            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            const progressBar = wrapper.find("#module-layer-slider-player > div.progress > div.progress-bar");

            expect(progressBar.attributes("aria-label")).equals("common:modules.layerSlider.progressBar");
            expect(progressBar.attributes("aria-valuemin")).equals("0");
            expect(progressBar.attributes("aria-valuemax")).equals("3");
            expect(progressBar.attributes("aria-valuenow")).equals("0");
        });

        it("aria-valuenow of the progress-bar follows the active layer", async () => {
            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            const progressBarSelector = "#module-layer-slider-player > div.progress > div.progress-bar";

            await wrapper.find("#module-layer-slider-player > div.input-group > button#forward").trigger("click");
            expect(wrapper.find(progressBarSelector).attributes("aria-valuenow")).equals("1");

            await wrapper.find("#module-layer-slider-player > div.input-group > button#forward").trigger("click");
            expect(wrapper.find(progressBarSelector).attributes("aria-valuenow")).equals("2");

            await wrapper.find("#module-layer-slider-player > div.input-group > button#backward").trigger("click");
            expect(wrapper.find(progressBarSelector).attributes("aria-valuenow")).equals("1");

            await wrapper.find("#module-layer-slider-player > div.input-group > button#stop").trigger("click");
            expect(wrapper.find(progressBarSelector).attributes("aria-valuenow")).equals("0");
        });
    });

    describe("progressBarValue", () => {
        afterEach(() => {
            store.commit("Modules/LayerSlider/resetActiveLayer");
        });

        it("returns 0 if no layer is active", () => {
            store.commit("Modules/LayerSlider/resetActiveLayer");
            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.progressBarValue).equals(0);
        });

        it("returns the position of the active layer starting with 1", () => {
            store.commit("Modules/LayerSlider/setActiveLayer", {layerId: 2, index: 2});
            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.progressBarValue).equals(3);
        });

        it("returns 0 if the active layer has no index", () => {
            store.commit("Modules/LayerSlider/setActiveLayer", {layerId: ""});
            wrapper = shallowMount(LayerSliderPlayerComponent, {
                global: {
                    plugins: [store]
                }
            });

            expect(wrapper.vm.progressBarValue).equals(0);
        });
    });
});
