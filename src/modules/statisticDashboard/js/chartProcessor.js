import Chart from "chart.js/auto";
import {convertToRgbaString, getCssColorMap} from "@shared/js/utils/convertColor.js";
import isObject from "@shared/js/utils/isObject.js";

/**
 * @import {Plugin} from "chart.js"
 */

/**
 * Formats a number as percent value, e.g. "51,2 %".
 * @param {Number|String} value The value.
 * @returns {String} The formatted value.
 */
function formatPercent (value) {
    return `${Number(value).toLocaleString(i18next.language)} %`;
}

/**
 * Gets the options for the value axis and the tooltips for the given value display.
 * @param {String} valueDisplay "absolute" or "relative".
 * @param {String} valueAxis The axis showing the values, "x" or "y".
 * @returns {{ticks: Object, tooltip: Object}} The options.
 */
function getValueDisplayOptions (valueDisplay, valueAxis) {
    const ticks = {color: "rgb(0, 0, 0)"};

    if (valueDisplay !== "relative") {
        return {ticks, tooltip: {}};
    }
    ticks.callback = formatPercent;

    return {
        ticks,
        tooltip: {
            callbacks: {
                label: context => `${context.dataset.label}: ${formatPercent(context.parsed[valueAxis])}`
            }
        }
    };
}

/**
 * Gets the grid options of the value axis which draw the zero line bold.
 * @returns {Object} The grid options.
 */
function getZeroLineGridOptions () {
    return {
        color: context => context.tick?.value === 0 ? "rgb(0, 0, 0)" : "rgba(0, 0, 0, 0.1)",
        lineWidth: context => context.tick?.value === 0 ? 2 : 1
    };
}

/**
 * Creates a line chart and returns the reference.
 * @param {String} topic The topic of the chart.
 * @param {Object} preparedData The prepared data.
 * @param {HTMLCanvasElement} canvas The canvas to render the chart on.
 * @param {Object[]} colors The colors to render the lines.
 * @param {Boolean} renderSimple true if should be rendered as simple chart. Default is false.
 * @param {Plugin[]} [plugins=[]] Plugins scoped to this chart.
 * @param {Object} [options={}] Additional options.
 * @param {String} [options.valueDisplay] "absolute" or "relative", relative values are shown with a percent sign.
 * @param {Boolean} [options.highlightZeroLine] true to draw the zero line bold, e.g. in difference mode.
 * @param {Object} [yAxisBounds] Optional y-axis bounds.
 * @param {Boolean} [disableAnimation] Whether to disable chart animations.
 * @returns {Chart} The chart.
 */
function createLineChart (topic, preparedData, canvas, colors, renderSimple = false, plugins = [], options = {}, yAxisBounds = undefined, disableAnimation = false) {
    const chart = canvas,
        {ticks, tooltip} = getValueDisplayOptions(options.valueDisplay, "y"),
        lineChartData = parsePreparedDataToLineChartFormat(preparedData, colors),
        datasets = lineChartData?.datasets,
        labels = lineChartData?.labels,
        lineChartConfig = {
            type: "line",
            plugins,
            data: {
                labels,
                datasets
            },
            options: {
                responsive: !renderSimple,
                maintainAspectRatio: renderSimple,
                animation: disableAnimation ? false : undefined,
                aspectRatio: 1,
                interaction: {
                    mode: "nearest",
                    axis: "xy",
                    intersect: false
                },
                layout: {
                    padding: {
                        right: renderSimple ? 20 : 10
                    }
                },
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            usePointStyle: true,
                            pointStyle: "rectRounded",
                            textAlign: renderSimple ? "left" : "center",
                            font: {
                                size: renderSimple ? 10 : 12
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: renderSimple ? splitTextByWordAndChunkSize(topic, 30) : topic,
                        font: {
                            size: !renderSimple ? 14 : 12,
                            family: "MasterPortalFont Bold",
                            style: "normal"
                        },
                        padding: 10,
                        color: "rgb(0, 0, 0)"
                    },
                    tooltip
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            color: "rgb(0, 0, 0)"
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks
                    }
                }
            }
        };

    if (renderSimple) {
        lineChartConfig.options = {...lineChartConfig.options, ...JSON.parse(JSON.stringify(simpleChartOptions))};
    }
    if (yAxisBounds && lineChartConfig.options.scales?.y) {
        Object.assign(lineChartConfig.options.scales.y, yAxisBounds);
    }
    if (options.highlightZeroLine && lineChartConfig.options.scales?.y) {
        lineChartConfig.options.scales.y.grid = getZeroLineGridOptions();
    }
    return new Chart(chart.getContext("2d"), lineChartConfig);
}

/**
 * Creates a bar chart and returns the reference.
 * @param {String} topic The topic of the chart.
 * @param {Object} preparedData The prepared data.
 * @param {String} direction The direction to render the bar.
 * @param {HTMLElement} canvas The canvas to render the chart on.
 * @param {String|Boolean} differenceValue - Indicates the difference value, ohterwise false.
 * @param {Number|Boolean} numberOfColouredBars - indicates how many bars should be colored ohterwise false.
 * @param {Boolean} [renderSimple=false] -  true if should be rendered as simple chart.
 * @param {Object[]} [color = ["#B8CCF2"]] -  The color to render the bar.
 * @param {Plugin[]} [plugins=[]] Plugins scoped to this chart.
 * @returns {Chart} The chart.
 */
function createBarChart (topic, preparedData, direction, canvas, differenceValue, numberOfColouredBars, renderSimple = false, color = ["#B8CCF2"], plugins = []) {
    const chart = canvas,
        dataValues = parsePreparedDataToBarChartFormat(preparedData),
        dataColors = getBarChartColors(dataValues, color, differenceValue, numberOfColouredBars),
        barChartConfig = {
            type: "bar",
            plugins,
            data: {
                labels: Object.keys(preparedData),
                datasets: [{
                    label: topic,
                    data: dataValues,
                    borderColor: dataColors,
                    backgroundColor: dataColors,
                    hoverBackgroundColor: "#172B4D"
                }]
            },
            options: {
                indexAxis: direction === "horizontal" ? "y" : "x",
                responsive: !renderSimple,
                maintainAspectRatio: renderSimple,
                aspectRatio: 2,
                layout: {
                    padding: {
                        right: renderSimple ? 20 : 10
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: renderSimple ? splitTextByWordAndChunkSize(topic + " " + getYearFromPreparedData(preparedData), 30) + getDifferenceModeText(differenceValue) : topic + " " + getYearFromPreparedData(preparedData) + getDifferenceModeText(differenceValue),
                        font: {
                            size: !renderSimple ? 14 : 12,
                            family: "MasterPortalFont Bold",
                            style: "normal"
                        },
                        color: "rgb(0, 0, 0)",
                        padding: 10
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            color: "rgb(0, 0, 0)"
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "rgb(0, 0, 0)"
                        }
                    }
                }
            }
        };

    if (renderSimple) {
        barChartConfig.options = {...barChartConfig.options, ...JSON.parse(JSON.stringify(simpleChartOptions))};
        barChartConfig.options.scales.y = {
            display: false
        };
        barChartConfig.options.plugins.tooltip = {
            callbacks: {
                label: (tooltipItem)=>{
                    return tooltipItem.formattedValue;
                }
            }
        };
        if (direction === "horizontal") {
            barChartConfig.options.scales.y = {
                ticks: {
                    mirror: true,
                    z: 1
                }
            };
        }
    }
    barChartConfig.options.scales.x.position = direction === "horizontal" ? "top" : "bottom";
    if (differenceValue) {
        barChartConfig.options.scales[direction === "horizontal" ? "x" : "y"].grid = getZeroLineGridOptions();
    }
    return new Chart(chart.getContext("2d"), barChartConfig);
}
/**
 * Creates a bar chart with one dataset per statistic, grouped by region, and returns the reference.
 * @param {String} topic The topic of the chart.
 * @param {Object} dataByStatistic The prepared data per statistic, in the format {statistic: {region: {date: value}}}.
 * @param {String} direction The direction to render the bars.
 * @param {HTMLElement} canvas The canvas to render the chart on.
 * @param {Object[]} [colors] The colors of the datasets.
 * @param {String|Boolean} differenceValue - Indicates the difference value, ohterwise false.
 * @param {Plugin[]} [plugins=[]] Plugins scoped to this chart.
 * @param {Object} [options={}] Additional options.
 * @param {String} [options.valueDisplay] "absolute" or "relative", relative values are shown with a percent sign.
 * @returns {Chart} The chart.
 */
function createGroupedBarChart (topic, dataByStatistic, direction, canvas, colors, differenceValue = false, plugins = [], options = {}) {
    const allColors = colors !== undefined ? colors : Object.values(getCssColorMap()),
        valueAxis = direction === "horizontal" ? "x" : "y",
        {ticks, tooltip} = getValueDisplayOptions(options.valueDisplay, valueAxis),
        axisTicks = {color: "rgb(0, 0, 0)"},
        firstData = Object.values(dataByStatistic)[0],
        regions = isObject(firstData) ? Object.keys(firstData) : [],
        datasets = Object.entries(dataByStatistic).map(([statistic, data], idx) => {
            const color = convertToRgbaString(allColors[idx % allColors.length]);

            return {
                label: statistic,
                data: regions.map(region => Object.values(data[region] ?? {})[0]),
                borderColor: color,
                backgroundColor: color
            };
        }),
        year = regions.length ? getYearFromPreparedData(firstData) : "",
        groupedBarChartConfig = {
            type: "bar",
            plugins,
            data: {
                labels: regions,
                datasets
            },
            options: {
                indexAxis: direction === "horizontal" ? "y" : "x",
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 2,
                plugins: {
                    legend: {
                        position: "bottom"
                    },
                    title: {
                        display: true,
                        text: topic + " " + year + getDifferenceModeText(differenceValue),
                        font: {
                            size: 14,
                            family: "MasterPortalFont Bold",
                            style: "normal"
                        },
                        color: "rgb(0, 0, 0)",
                        padding: 10
                    },
                    tooltip
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        position: direction === "horizontal" ? "top" : "bottom",
                        ticks: valueAxis === "x" ? ticks : axisTicks
                    },
                    y: {
                        beginAtZero: true,
                        ticks: valueAxis === "y" ? ticks : axisTicks
                    }
                }
            }
        };

    if (differenceValue) {
        groupedBarChartConfig.options.scales[valueAxis].grid = getZeroLineGridOptions();
    }
    return new Chart(canvas.getContext("2d"), groupedBarChartConfig);
}
/**
 * Merges the prepared data of several statistics into one object with a line per statistic and region.
 * @param {Object} dataByStatistic The prepared data per statistic, in the format {statistic: {region: {date: value}}}.
 * @returns {Object} The data in the format {"statistic (region)": {date: value}}.
 */
function mergeStatisticsForLineChart (dataByStatistic) {
    const merged = {};

    Object.entries(dataByStatistic).forEach(([statistic, regions]) => {
        Object.entries(regions).forEach(([region, values]) => {
            merged[`${statistic} (${region})`] = values;
        });
    });

    return merged;
}
/**
 * Parses data to line chart format and returns it.
 * @param {Object} preparedData The data.
 * @param {Object[]} colors The colors.
 * @returns {Object} The parsed data.
 */
function parsePreparedDataToLineChartFormat (preparedData, colors) {
    if (!isObject(preparedData)) {
        return {};
    }

    const datasets = [],
        singleDataObject = Object.values(preparedData)[0],
        allColors = colors !== undefined ? colors : Object.values(getCssColorMap());
    let labels = [],
        datasetsCount = 0;

    Object.entries(preparedData).forEach(([region, value]) => {
        if (datasetsCount >= allColors.length) {
            datasetsCount = 0;
        }
        const datas = Object.values(value),
            color = convertToRgbaString(allColors[datasetsCount]),
            data = {
                fill: false,
                label: region,
                data: datas,
                borderColor: color,
                backgroundColor: color,
                borderWidth: 1
            };

        datasets.push(data);
        datasetsCount += 1;
    });
    if (isObject(singleDataObject)) {
        labels = Object.keys(singleDataObject);
    }

    return {
        datasets,
        labels
    };
}
/**
 * Parses the already prepared data to the bar chart format and returns it.
 * @param {Object} preparedData The data.
 * @returns {Array} The values as array.
 */
function parsePreparedDataToBarChartFormat (preparedData) {
    if (!isObject(preparedData)) {
        return [];
    }
    const dataValues = [];

    Object.values(preparedData).forEach(data => {
        if (!isObject(data)) {
            return;
        }
        dataValues.push(Object.values(data)[0]);
    });
    return dataValues;
}

/**
 * Returns the difference mode text based on the difference value.
 * @param {String|Boolean} differenceValue - The difference value, otherwise false.
 * @returns {String} The difference mode text.
 */
function getDifferenceModeText (differenceValue) {
    if (!differenceValue) {
        return "";
    }

    return " - Differenz zu " + differenceValue;
}
/**
 * Parses the already prepared data to the bar chart format and returns it.
 * @param {Object} preparedData The data.
 * @returns {Array} The values as array.
 */
function getYearFromPreparedData (preparedData) {
    if (!isObject(preparedData)) {
        return "";
    }
    const year = Object.keys(Object.values(preparedData)[0])[0];

    return year;
}
/**
 * Get the color for the bar chart and returns it.
 * @param {Object} data - The data.
 * @param {Object[]} currentColor - The colors.
 * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') otherwise false.
 * @param {Number|Boolean} numberOfColouredBars - indicates how many bars should be colored
 * @returns {Object[]} The values as array.
 */
function getBarChartColors (data, currentColor, differenceMode, numberOfColouredBars) {
    if (!Array.isArray(data) && !Array.isArray(currentColor)) {
        return "";
    }
    let colorValue = [];

    if (typeof differenceMode === "string") {
        colorValue = data.map((value) => value < 0 ? currentColor[0] : currentColor[1]);
    }
    else if (!differenceMode && currentColor.length === 2) {
        const firstChunk = data.slice(0, numberOfColouredBars),
            secondChunk = data.slice(numberOfColouredBars, data.length),
            first = firstChunk.map(val => val.length === 0 ? "" : currentColor[0]),
            second = secondChunk.map(value => value.length === 0 ? "" : currentColor[1]);

        colorValue = [...first, ...second];
    }
    else if (currentColor.length === 1) {
        colorValue = currentColor[0];
    }

    return colorValue;
}
/**
 * Splits a text into chunks without breaking words.
 * @param {String} text The text to be split.
 * @param {Number} chunkSize The maximum character count per chunk.
 * @returns {String[]} An array of chunks that adhere to the specified criteria.
 */
function splitTextByWordAndChunkSize (text, chunkSize) {
    const chunks = [],
        words = text.split(" ");
    let currentChunk = "";

    words.forEach(word => {
        if (currentChunk.length + word.length <= chunkSize) {
            currentChunk += (currentChunk.length > 0 ? " " : "") + word;
        }
        else {
            if (currentChunk.length > 0) {
                chunks.push(currentChunk);
            }
            currentChunk = word;
        }
    });
    if (currentChunk.length > 0) {
        chunks.push(currentChunk);
    }
    if (!chunks.length) {
        chunks.push(text);
    }
    return chunks;
}
/**
 * Sets the tooltip of the given chart to the hovered bar and clears it if the chart does not have this bar.
 * @param {Object} chart The chart to set the tooltip for.
 * @param {Object} [point] The hovered element with its index and datasetIndex.
 * @returns {void}
 */
function setChartTooltip (chart, point) {
    const tooltip = chart.tooltip;

    if (point && chart.getDatasetMeta(point.datasetIndex).data[point.index]) {
        const chartArea = chart.chartArea;

        tooltip.setActiveElements([
            {
                datasetIndex: point.datasetIndex,
                index: point.index
            }
        ],
        {
            x: (chartArea.left + chartArea.right) / 2,
            y: (chartArea.top + chartArea.bottom) / 2
        });
    }
    else {
        tooltip.setActiveElements([], {x: 0, y: 0});
    }
    chart.update();
}
/**
 * Sets the tooltips for all bar charts in grid.
 * @param {HTMLInputEvent} event The mouse event.
 * @param {Object} barchart The current chart.
 * @param {Object} direction The direction of the bar chart.
 * @returns {void}
 */
function setTooltips (evt, barchart, direction) {
    const point = barchart?.getElementsAtEventForMode(evt, "index", {
        axis: direction === "vertical" ? "x" : "y", intersect: false}, true);

    Object.values(Chart?.instances).forEach(chart => setChartTooltip(chart, point[0]));
}
/**
 * Removes the tooltips for all charts in grid.
 * @param {HTMLInputEvent} event The mouse event.
 * @returns {void}
 */
function removeTooltips (evt) {
    Object.values(Chart.instances).forEach(chart => {
        const point = chart.getElementsAtEventForMode(evt, "index", {
            intersect: false}, true);

        if (point[0] === undefined) {
            const tooltip = chart.tooltip;

            tooltip.setActiveElements([], {x: 0, y: 0});
        }
        chart.update;
    });
}

const simpleChartOptions = {
    legend: {display: false},
    scales: {
        x: {
            maxTicksLimit: 4,
            beginAtZero: true
        },
        y: {
            maxTicksLimit: 4,
            beginAtZero: true,
            position: "bottom"
        }
    },
    aspectRatio: 1
};

export default {
    createLineChart,
    createBarChart,
    createGroupedBarChart,
    mergeStatisticsForLineChart,
    setChartTooltip,
    setTooltips,
    removeTooltips,
    parsePreparedDataToLineChartFormat,
    parsePreparedDataToBarChartFormat,
    getDifferenceModeText,
    getYearFromPreparedData,
    getBarChartColors,
    splitTextByWordAndChunkSize,
    formatPercent,
    getValueDisplayOptions,
    getZeroLineGridOptions
};
