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
    describe("formatPercent", () => {
        let language;

        beforeEach(() => {
            language = i18next.language;
            i18next.language = "de";
        });

        afterEach(() => {
            i18next.language = language;
        });

        it("should format a number as percent value", () => {
            expect(chartProcessor.formatPercent(12.5)).to.equal("12,5 %");
            expect(chartProcessor.formatPercent(0)).to.equal("0 %");
            expect(chartProcessor.formatPercent(-3)).to.equal("-3 %");
        });
        it("should format a number given as string", () => {
            expect(chartProcessor.formatPercent("7")).to.equal("7 %");
        });
        it("should not format a value that is no number", () => {
            expect(chartProcessor.formatPercent("foo")).to.equal("NaN %");
        });
    });
    describe("getValueDisplayOptions", () => {
        let language;

        beforeEach(() => {
            language = i18next.language;
            i18next.language = "de";
        });

        afterEach(() => {
            i18next.language = language;
        });

        it("should add a percent callback to the ticks for relative values", () => {
            const {ticks} = chartProcessor.getValueDisplayOptions("relative", "y");

            expect(ticks.callback).to.be.a("function");
            expect(ticks.callback(50)).to.equal("50 %");
        });
        it("should add a tooltip label with percent for relative values on the given axis", () => {
            const {tooltip} = chartProcessor.getValueDisplayOptions("relative", "x");

            expect(tooltip.callbacks.label({dataset: {label: "Male"}, parsed: {x: 12.5, y: 99}})).to.equal("Male: 12,5 %");
        });
        it("should use the value of the y axis for the tooltip label if the value axis is y", () => {
            const {tooltip} = chartProcessor.getValueDisplayOptions("relative", "y");

            expect(tooltip.callbacks.label({dataset: {label: "Female"}, parsed: {x: 99, y: 4}})).to.equal("Female: 4 %");
        });
        it("should neither change the ticks nor the tooltip for absolute values", () => {
            const {ticks, tooltip} = chartProcessor.getValueDisplayOptions("absolute", "y");

            expect(ticks).to.deep.equal({color: "rgb(0, 0, 0)"});
            expect(tooltip).to.deep.equal({});
        });
        it("should handle an undefined or unknown value display like absolute values", () => {
            expect(chartProcessor.getValueDisplayOptions(undefined, "y").ticks.callback).to.be.undefined;
            expect(chartProcessor.getValueDisplayOptions("foo", "y").tooltip).to.deep.equal({});
        });
    });
    describe("value display of the charts", () => {
        const canvas = {getContext: () => "context"},
            colors = [[255, 0, 0, 1], [0, 255, 0, 1]],
            data = {
                Male: {Hamburg: {1990: 6}, Bremen: {1990: 5}},
                Female: {Hamburg: {1990: 4}, Bremen: {1990: 3}}
            };

        it("should show percent on the y axis of vertical grouped bars for relative values", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors, false, [], {valueDisplay: "relative"});

            expect(config.options.scales.y.ticks.callback).to.be.a("function");
            expect(config.options.scales.x.ticks.callback).to.be.undefined;
            expect(config.options.plugins.tooltip.callbacks.label).to.be.a("function");
        });
        it("should show percent on the x axis of horizontal grouped bars for relative values", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", data, "horizontal", canvas, colors, false, [], {valueDisplay: "relative"});

            expect(config.options.scales.x.ticks.callback).to.be.a("function");
            expect(config.options.scales.y.ticks.callback).to.be.undefined;
        });
        it("should not show percent in grouped bars for absolute values or without options", () => {
            const absolute = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors, false, [], {valueDisplay: "absolute"}),
                withoutOptions = chartProcessor.createGroupedBarChart("Population", data, "vertical", canvas, colors, false, []);

            expect(absolute.config.options.scales.y.ticks.callback).to.be.undefined;
            expect(absolute.config.options.plugins.tooltip).to.deep.equal({});
            expect(withoutOptions.config.options.scales.y.ticks.callback).to.be.undefined;
        });
        it("should show percent on the y axis of the line chart for relative values", () => {
            const {config} = chartProcessor.createLineChart("Population", {Hamburg: {1990: 6, 1991: 7}}, canvas, colors, false, [], {valueDisplay: "relative"});

            expect(config.options.scales.y.ticks.callback).to.be.a("function");
            expect(config.options.scales.x.ticks.callback).to.be.undefined;
            expect(config.options.plugins.tooltip.callbacks.label).to.be.a("function");
        });
        it("should not show percent in the line chart for absolute values or without options", () => {
            const absolute = chartProcessor.createLineChart("Population", {Hamburg: {1990: 6, 1991: 7}}, canvas, colors, false, [], {valueDisplay: "absolute"}),
                withoutOptions = chartProcessor.createLineChart("Population", {Hamburg: {1990: 6, 1991: 7}}, canvas, colors, false, []);

            expect(absolute.config.options.scales.y.ticks.callback).to.be.undefined;
            expect(withoutOptions.config.options.scales.y.ticks.callback).to.be.undefined;
        });
    });
    describe("zero line in difference mode", () => {
        const canvas = {getContext: () => "context"},
            colors = [[255, 0, 0, 1], [0, 255, 0, 1]],
            groupedData = {
                Male: {Hamburg: {1990: 6}, Bremen: {1990: -5}}
            };

        it("getZeroLineGridOptions should draw the zero line bold and black", () => {
            const {color, lineWidth} = chartProcessor.getZeroLineGridOptions();

            expect(lineWidth({tick: {value: 0}})).to.equal(2);
            expect(color({tick: {value: 0}})).to.equal("rgb(0, 0, 0)");
        });
        it("getZeroLineGridOptions should draw the other grid lines with the default style", () => {
            const {color, lineWidth} = chartProcessor.getZeroLineGridOptions();

            expect(lineWidth({tick: {value: 5}})).to.equal(1);
            expect(color({tick: {value: 5}})).to.equal("rgba(0, 0, 0, 0.1)");
            expect(lineWidth({})).to.equal(1);
        });
        it("should highlight the zero line of the line chart if requested", () => {
            const {config} = chartProcessor.createLineChart("Population", {Hamburg: {1990: 6, 1991: -7}}, canvas, colors, false, [], {highlightZeroLine: true});

            expect(config.options.scales.y.grid.lineWidth).to.be.a("function");
        });
        it("should not highlight the zero line of the line chart by default", () => {
            const {config} = chartProcessor.createLineChart("Population", {Hamburg: {1990: 6, 1991: -7}}, canvas, colors, false, []);

            expect(config.options.scales.y.grid).to.be.undefined;
        });
        it("should highlight the zero line on the value axis of the bar chart in difference mode", () => {
            const vertical = chartProcessor.createBarChart("Population", {Hamburg: {1990: 6}}, "vertical", canvas, "Bremen", false),
                horizontal = chartProcessor.createBarChart("Population", {Hamburg: {1990: 6}}, "horizontal", canvas, "Bremen", false);

            expect(vertical.config.options.scales.y.grid.lineWidth).to.be.a("function");
            expect(vertical.config.options.scales.x.grid).to.be.undefined;
            expect(horizontal.config.options.scales.x.grid.lineWidth).to.be.a("function");
            expect(horizontal.config.options.scales.y.grid).to.be.undefined;
        });
        it("should not highlight the zero line of the bar chart without difference mode", () => {
            const {config} = chartProcessor.createBarChart("Population", {Hamburg: {1990: 6}}, "vertical", canvas, false, false);

            expect(config.options.scales.y.grid).to.be.undefined;
        });
        it("should highlight the zero line on the value axis of the grouped bar chart in difference mode", () => {
            const vertical = chartProcessor.createGroupedBarChart("Population", groupedData, "vertical", canvas, colors, "Bremen"),
                horizontal = chartProcessor.createGroupedBarChart("Population", groupedData, "horizontal", canvas, colors, "Bremen");

            expect(vertical.config.options.scales.y.grid.lineWidth).to.be.a("function");
            expect(vertical.config.options.scales.x.grid).to.be.undefined;
            expect(horizontal.config.options.scales.x.grid.lineWidth).to.be.a("function");
            expect(horizontal.config.options.scales.y.grid).to.be.undefined;
        });
        it("should not highlight the zero line of the grouped bar chart without difference mode", () => {
            const {config} = chartProcessor.createGroupedBarChart("Population", groupedData, "vertical", canvas, colors);

            expect(config.options.scales.y.grid).to.be.undefined;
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
    describe("getDifferenceModeText", () => {
        it("should return an empty String if no object is given", () => {
            expect(chartProcessor.getDifferenceModeText(null)).to.be.equal("");
            expect(chartProcessor.getDifferenceModeText(undefined)).to.be.equal("");
            expect(chartProcessor.getDifferenceModeText(false)).to.be.equal("");
        });
        it("should return the correct difference mode text", () => {
            expect(chartProcessor.getDifferenceModeText("2021")).to.be.equal(" - Differenz zu 2021");
            expect(chartProcessor.getDifferenceModeText("region")).to.be.equal(" - Differenz zu region");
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
