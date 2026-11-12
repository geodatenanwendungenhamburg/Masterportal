import {shallowMount, mount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import StatisticDashboardLegend from "@modules/statisticDashboard/components/StatisticDashboardLegend.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";


describe("src/modules/statiscticDashboard/components/StatisticDashboardLegend.vue", () => {
    let pinia,
        statisticDashboardStore;

    beforeEach(() => {
        ({pinia} = initTestPinia());
        statisticDashboardStore = useStatisticDashboardStore();
        statisticDashboardStore.$patch({
            classificationMode: "quantiles",
            allowPositiveNegativeClasses: false,
            minNumberOfClasses: 2,
            maxNumberOfClasses: 5,
            numberOfClasses: 2,
            selectableColorPalettes: [{label: "Schwarz", key: "Greys"}],
            selectedColorPaletteIndex: 0,
            opacity: 0.9,
            stepValues: [0, 100],
            colorPalette: [[0, 0, 0], [255, 255, 255]]
        });
    });


    describe("Component DOM", () => {
        it("should render title", () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.get(".legend-subheadline").text()).to.include("common:modules.statisticDashboard.legend.editLegend");
        });
        it("should render classification input", () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#classification").exists()).to.be.true;
        });
        it("should render class-range", () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#class-range").exists()).to.be.true;
        });
        it("should render color palette input", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#custom-color-palette").exists()).to.be.true;
        });
        it("should render value ranges if classification is 'custom'", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.classificationMode = "custom";
            wrapper.vm.numberOfClasses = 1;
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#value-ranges").exists()).to.be.true;
        });
        it("should render opacity input", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#opacity").exists()).to.be.true;
        });
        it("should render 5 value ranges if numberOfClasses is 5", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.classificationMode = "custom";
            wrapper.vm.numberOfClasses = 5;
            await wrapper.vm.$nextTick();

            expect(wrapper.findAll("#value-ranges").length).to.equal(5);
        });

        it("should not render a reset button if classification mode is not 'custom'", () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find("#reset-legend").exists()).to.be.false;
        });

        it("should render a reset button if classification mode is 'custom'", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.classificationMode = "custom";
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#reset-legend").exists()).to.be.true;
        });
    });
    describe("Number of classes", () => {
        it("should show correct default status according to store", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.numberOfClasses = 4;
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#class-range").element.value).to.equal("4");
        });
        it("should change value in store correctly when changed", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.numberOfClasses = 4;

            await wrapper.find("#class-range").setValue("3");
            await wrapper.find("#class-range").trigger("change");

            expect(wrapper.vm.numberOfClasses).to.equal(3);
        });
    });
    describe("Allow positive negative checkbox", () => {
        it("should show correct default status according to store", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.allowPositiveNegativeClasses = true;
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#allowPosNegMix").element.checked).to.equal(true);

            wrapper.vm.allowPositiveNegativeClasses = false;
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#allowPosNegMix").element.checked).to.equal(false);
        });
        it("should change value in store correctly when clicked", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.allowPositiveNegativeClasses = false;

            await wrapper.find("#allowPosNegMix").setValue(true);
            await wrapper.find("#allowPosNegMix").trigger("change");

            expect(wrapper.vm.allowPositiveNegativeClasses).to.equal(true);
        });
    });
    describe("Color settings", () => {
        it("should show correct color settings according to store", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.selectedColorPaletteIndex = 0;
            wrapper.vm.opacity = 0.6;
            await wrapper.vm.$nextTick();

            expect(wrapper.find("#custom-color-palette").element.value).to.equal("0");
            expect(wrapper.find("#opacity").element.value).to.equal("0.6");
        });
        it("should change value in store correctly when changed", async () => {
            const wrapper = shallowMount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            await wrapper.find("#custom-color-palette").setValue(0);
            await wrapper.find("#custom-color-palette").trigger("change");

            expect(wrapper.vm.selectedColorPaletteIndex).to.equal(0);

            await wrapper.find("#opacity").setValue("0.6");
            await wrapper.find("#opacity").trigger("change");

            expect(wrapper.vm.opacity).to.equal(0.6);
        });
    });
    describe("Custom classification", () => {
        it("should show correct step values according to store", async () => {
            const wrapper = mount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.numberOfClasses = 2;
            wrapper.vm.stepValues = [0, 10];
            wrapper.vm.classificationMode = "custom";
            await wrapper.vm.$nextTick();


            expect(wrapper.find("input#value-range1").element.value).to.equal("0");
            expect(wrapper.find("input#value-range21").element.value).to.equal("10");
            expect(wrapper.find("input#value-range2").element.value).to.equal("10");

        });
        it("should change value in store correctly when changed", async () => {
            const wrapper = mount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.setStepValuesDebounced = (value) => {
                wrapper.vm.stepValues = value;
            };
            wrapper.vm.numberOfClasses = 2;
            wrapper.vm.stepValues = [0, 10];
            wrapper.vm.classificationMode = "custom";
            await wrapper.vm.$nextTick();

            await wrapper.find("#value-range1").setValue(3);
            await wrapper.find("#value-range1").trigger("change");

            expect(wrapper.vm.stepValues).to.deep.equal([3, 10]);
        });
        it("should show correct color value according to store", async () => {
            const wrapper = mount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.numberOfClasses = 2;
            wrapper.vm.stepValues = [0, 10];
            wrapper.vm.classificationMode = "custom";
            wrapper.vm.colorPalette = [[255, 0, 0], [0, 255, 0]];
            await wrapper.vm.$nextTick();

            expect(wrapper.find("input#color-range1").element.value).to.equal("#ff0000");
            expect(wrapper.find("input#color-range2").element.value).to.equal("#00ff00");
        });
        it("should change value in store correctly when changed", async () => {
            const wrapper = mount(StatisticDashboardLegend, {
                global: {
                    plugins: [pinia]
                }
            });

            wrapper.vm.setColorPaletteDebounced = (value) => {
                wrapper.vm.colorPalette = value;
            };
            wrapper.vm.numberOfClasses = 2;
            wrapper.vm.stepValues = [0, 10];
            wrapper.vm.classificationMode = "custom";
            wrapper.vm.colorPalette = [[0, 0, 0], [0, 0, 0]];
            await wrapper.vm.$nextTick();

            await wrapper.find("#color-range1").setValue("#ff0000");
            await wrapper.find("#color-range1").trigger("input");
            await wrapper.find("#color-range2").setValue("#00ff00");
            await wrapper.find("#color-range2").trigger("input");

            expect(wrapper.vm.colorPalette).to.deep.equal([[255, 0, 0], [0, 255, 0]]);
        });
    });
});
