import {expect} from "chai";
import sinon from "sinon";
import {vi} from "vitest";
import chartProcessor from "@modules/statisticDashboard/js/chartProcessor.js";

vi.mock("chart.js/auto", () => ({
    default: class {
        /**
         * Stores the given arguments for the assertions.
         * @param {Object} context The canvas context.
         * @param {Object} config The chart configuration.
         * @returns {void}
         */
        constructor (context, config) {
            this.context = context;
            this.config = config;
        }
    }
}));

describe("src/modules/statisticDashboard/utils/chartProcessor.js", () => {
    describe("createGroupedBarChart", () => {
        const canvas = {getContext: () => "context"},
            colors = [[255, 0, 0, 1], [0, 255, 0, 1]],
            data = {
                Male: {Hamburg: {1990: 6}, Bremen: {1990: 5}},
                Female: {Hamburg: {1990: 4}, Bremen: {1990: 3}}
            };

        it("should create one dataset per statistic and one label per region", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors);

            expect(config.type).to.equal("bar");
            expect(config.data.labels).to.deep.equal(["Hamburg", "Bremen"]);
            expect(config.data.datasets.map(dataset => dataset.label)).to.deep.equal(["Male", "Female"]);
            expect(config.data.datasets.map(dataset => dataset.data)).to.deep.equal([[6, 5], [4, 3]]);
        });
        it("should use the given colors per dataset and start again if there are more datasets than colors", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", {...data, Other: data.Male}, "vertical", canvas, colors);

            expect(config.data.datasets.map(dataset => dataset.backgroundColor)).to.deep.equal([
                "rgba(255, 0, 0, 1)",
                "rgba(0, 255, 0, 1)",
                "rgba(255, 0, 0, 1)"
            ]);
        });
        it("should set the title with the year of the data", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors);

            expect(config.options.plugins.title.text).to.equal("Population 1990");
        });
        it("should render vertical bars with the x axis at the bottom", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors);

            expect(config.options.indexAxis).to.equal("x");
            expect(config.options.scales.x.position).to.equal("bottom");
        });
        it("should render horizontal bars with the x axis at the top", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "horizontal", canvas, colors);

            expect(config.options.indexAxis).to.equal("y");
            expect(config.options.scales.x.position).to.equal("top");
        });
        it("should use undefined for regions without data", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", {Male: data.Male, Female: {Hamburg: {1990: 4}}}, "vertical", canvas, colors);

            expect(config.data.datasets[1].data).to.deep.equal([4, undefined]);
        });
        it("should create a chart without labels and datasets if no data is given", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", {}, "vertical", canvas, colors);

            expect(config.data.labels).to.deep.equal([]);
            expect(config.data.datasets).to.deep.equal([]);
            expect(config.options.plugins.title.text).to.equal("Population ");
        });
    });
    describe("parsePreparedDataToLineChartFormat", () => {
        it("should return an empty object if given param is not an object", () => {
            expect(chartProcessor.parsePreparedDataToLineChartFormat(null)).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat(undefined)).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat([])).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat(true)).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat(false)).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat(1234)).to.be.an("object").that.is.empty;
            expect(chartProcessor.parsePreparedDataToLineChartFormat("1234")).to.be.an("object").that.is.empty;
        });
        it("should return an empty object if an empty object is given", () => {
            expect(chartProcessor.parsePreparedDataToLineChartFormat({})).to.be.deep.equal({datasets: [], labels: []});
        });
        it("should return expected object", () => {
            const param = {
                    "foo": {"bar": [1, 2, 3], "bow": [2, 3, 4]}
                },
                expected = {
                    datasets: [
                        {
                            fill: false,
                            label: "foo",
                            data: [[1, 2, 3], [2, 3, 4]],
                            backgroundColor: "rgba(240, 248, 255, 1)",
                            borderColor: "rgba(240, 248, 255, 1)",
                            borderWidth: 1
                        }
                    ],
                    labels: ["bar", "bow"]
                };

            expect(chartProcessor.parsePreparedDataToLineChartFormat(param)).to.be.deep.equal(expected);
        });
    });
    describe("parsePreparedDataToBarChartFormat", () => {
        it("should return an empty array if no object is given", () => {
            expect(chartProcessor.parsePreparedDataToBarChartFormat(null)).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat(undefined)).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat([])).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat(true)).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat(false)).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat(1234)).to.be.an("array").that.is.empty;
            expect(chartProcessor.parsePreparedDataToBarChartFormat("1234")).to.be.an("array").that.is.empty;
        });
        it("should return an empty array if given object is empty", () => {
            expect(chartProcessor.parsePreparedDataToBarChartFormat({})).to.be.an("array").that.is.empty;
        });
        it("should return expected array", () => {
            const param = {
                    "foo": {
                        "bar": 1
                    },
                    "bow": {
                        "bar": 2
                    }
                },
                expected = [1, 2];

            expect(chartProcessor.parsePreparedDataToBarChartFormat(param)).to.be.deep.equal(expected);
        });
    });
    describe("mergeStatisticsForLineChart", () => {
        it("should return an empty object if no statistics are given", () => {
            expect(chartProcessor.mergeStatisticsForLineChart({})).to.be.an("object").that.is.empty;
        });
        it("should return one entry per statistic and region", () => {
            const param = {
                    Male: {Hamburg: {1990: 6}, Bremen: {1990: 5}},
                    Female: {Hamburg: {1990: 4}}
                },
                expected = {
                    "Male (Hamburg)": {1990: 6},
                    "Male (Bremen)": {1990: 5},
                    "Female (Hamburg)": {1990: 4}
                };

            expect(chartProcessor.mergeStatisticsForLineChart(param)).to.deep.equal(expected);
        });
    });
    describe("getYearFromPreparedData", () => {
        it("should return an empty String if no object is given", () => {
            expect(chartProcessor.getYearFromPreparedData(null)).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData(undefined)).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData([])).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData(true)).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData(false)).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData(1234)).to.be.equal("");
            expect(chartProcessor.getYearFromPreparedData("1234")).to.be.equal("");
        });
        it("should return an empty String if no object is given", () => {
            const param = {
                    "foo": {
                        "2001": 1
                    }
                },
                expected = "2001";

            expect(chartProcessor.getYearFromPreparedData(param)).to.be.deep.equal(expected);
        });
    });
    describe("getBarChartColors", () => {
        it("should return an empty String if first param is not an Array", () => {
            expect(chartProcessor.getBarChartColors(null, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors(undefined, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors({}, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors(true, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors(false, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors(1234, [""])).to.be.equal("");
            expect(chartProcessor.getBarChartColors("1234", [""])).to.be.equal("");
        });
        it("should return second color if number is negative", () => {
            const param = [-2],
                color = ["#E28574", "#89C67F"];

            expect(chartProcessor.getBarChartColors(param, color, "string", false)).to.deep.equal(["#E28574"]);
        });
        it("should return first color if number is positive", () => {
            const param = [2],
                color = ["#E28574", "#89C67F"];

            expect(chartProcessor.getBarChartColors(param, color, "string", false)).to.deep.equal(["#89C67F"]);
        });
        it("should return colors based on numberOfColouredBars", () => {
            const param = [2, 3, 4, 5, 6],
                color = ["#E28574", "#89C67F"],
                expected = ["#E28574", "#E28574", "#E28574", "#89C67F", "#89C67F"];

            expect(chartProcessor.getBarChartColors(param, color, false, 3)).to.deep.equal(expected);
        });
    });
    describe("splitTextByWordAndChunkSize", () => {
        it("should split text into chunks without breaking words", () => {
            const inputText = "This is a sample text that should be split into chunks.",
                chunkSize = 10,
                expectedResult = [
                    "This is a",
                    "sample text",
                    "that should",
                    "be split",
                    "into",
                    "chunks."
                ],
                result = chartProcessor.splitTextByWordAndChunkSize(inputText, chunkSize);

            expect(result).to.deep.equal(expectedResult);
        });

        it("should handle an empty input text", () => {
            const inputText = "",
                chunkSize = 10,
                expectedResult = [""],
                result = chartProcessor.splitTextByWordAndChunkSize(inputText, chunkSize);

            expect(result).to.deep.equal(expectedResult);
        });

        it("should handle a single word that exceeds the chunk size", () => {
            const inputText = "Supercalifragilisticexpialidocious",
                chunkSize = 5,
                expectedResult = ["Supercalifragilisticexpialidocious"],
                result = chartProcessor.splitTextByWordAndChunkSize(inputText, chunkSize);

            expect(result).to.deep.equal(expectedResult);
        });
    });

    describe("setChartTooltip", () => {
        /**
         * Creates a fake chart with the given number of bars.
         * @param {Number} barCount The number of bars of the chart.
         * @returns {Object} The fake chart.
         */
        function createChart (barCount) {
            return {
                chartArea: {left: 0, right: 10, top: 0, bottom: 20},
                getDatasetMeta: () => ({data: new Array(barCount).fill({})}),
                tooltip: {setActiveElements: sinon.stub()},
                update: sinon.stub()
            };
        }

        it("should activate the tooltip of a chart which has the hovered bar", () => {
            const chart = createChart(3);

            chartProcessor.setChartTooltip(chart, {index: 2, datasetIndex: 0});

            expect(chart.tooltip.setActiveElements.firstCall.args).to.deep.equal([[{datasetIndex: 0, index: 2}], {x: 5, y: 10}]);
            expect(chart.update.calledOnce).to.be.true;
        });

        it("should clear the tooltip of a chart which does not have the hovered bar", () => {
            const chart = createChart(2);

            chartProcessor.setChartTooltip(chart, {index: 2, datasetIndex: 0});

            expect(chart.tooltip.setActiveElements.firstCall.args).to.deep.equal([[], {x: 0, y: 0}]);
            expect(chart.update.calledOnce).to.be.true;
        });

        it("should clear the tooltip if no bar is hovered", () => {
            const chart = createChart(3);

            chartProcessor.setChartTooltip(chart, undefined);

            expect(chart.tooltip.setActiveElements.firstCall.args).to.deep.equal([[], {x: 0, y: 0}]);
        });
    });
});
