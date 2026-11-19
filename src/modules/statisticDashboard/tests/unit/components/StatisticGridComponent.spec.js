import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";
import StatisticGridComponent from "@modules/statisticDashboard/components/StatisticGridComponent.vue";
import {useStatisticDashboardStore} from "@modules/statisticDashboard/store/statisticDashboardStore.js";


describe("src/modules/statiscticDashboard/components/StatisticGridComponent.vue", () => {

    const propsData = {
        dates: [
            {
                headers: ["Raumeinheit", "2023", "2022"],
                items: [
                    ["Harburg", 1234, 1234],
                    ["Ludwigslust Parchim", 23456, 1234],
                    ["Lübeck", 23475, 1234],
                    ["Niedersachsen", 34844, 1234]
                ]
            },
            {
                headers: ["Raumeinheit", "2023", "2022"],
                items: [
                    ["Harburg", 1234, 1234],
                    ["Ludwigslust Parchim", 23456, 1234],
                    ["Lübeck", 23475, 1234],
                    ["Niedersachsen", 34844, 1234]
                ]
            }
        ]
    };

    let pinia;

    beforeEach(() => {
        ({pinia} = initTestPinia());
        useStatisticDashboardStore().$patch({chosenStatisticName: ""});
    });


    describe("Component DOM", () => {
        it("The component should exist", () => {
            const wrapper = shallowMount(StatisticGridComponent, {
                propsData: propsData,
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.find(".flex-container").exists()).to.be.true;
            expect(wrapper.find(".flex-item").exists()).to.be.true;
        });

        it("should find two titles", () => {
            const wrapper = shallowMount(StatisticGridComponent, {
                propsData: {
                    dates: propsData.dates,
                    titles: ["Titel eins", "Titel zwei"]
                },
                global: {
                    plugins: [pinia]
                }
            });

            expect(wrapper.findAll(".title").length).to.be.equal(2);
        });

        ["click", "keydown"].forEach(event => {
            it(`should select the statistic in Pinia on ${event} and leave the grid`, async () => {
                const wrapper = shallowMount(StatisticGridComponent, {
                    props: {chartsCount: 2, titles: ["Population", "Employment"]},
                    global: {plugins: [pinia]}
                });

                await wrapper.findAll(".flex-item")[1].trigger(event);

                expect(useStatisticDashboardStore().chosenStatisticName).to.equal("Employment");
                expect(wrapper.emitted("selectStatisticChart")).to.deep.equal([["Employment"]]);
                expect(wrapper.emitted("showChartsInGrid")).to.deep.equal([[false], [false]]);
                expect(wrapper.emitted("selectRegionChart")).to.be.undefined;
            });

            it(`should select the region on ${event} without changing the chosen statistic`, async () => {
                useStatisticDashboardStore().chosenStatisticName = "Population";
                const wrapper = shallowMount(StatisticGridComponent, {
                    props: {chartsCount: 2, titles: ["Hamburg", "Bremen"], regionCharts: true},
                    global: {plugins: [pinia]}
                });

                await wrapper.findAll(".flex-item")[1].trigger(event);

                expect(useStatisticDashboardStore().chosenStatisticName).to.equal("Population");
                expect(wrapper.emitted("selectRegionChart")).to.deep.equal([["Bremen"]]);
                expect(wrapper.emitted("showChartsInGrid")).to.be.undefined;
                expect(wrapper.emitted("selectStatisticChart")).to.be.undefined;
            });
        });
    });
});
