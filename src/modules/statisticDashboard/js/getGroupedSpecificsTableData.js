import isNumber from "@shared/js/utils/isNumber.js";
import isObject from "@shared/js/utils/isObject.js";

/**
 * Gets the dates of all statistics, the latest date first.
 * @param {Object[]} dataOfStatistics The values per region and date of each statistic.
 * @returns {String[]} The unique dates in reverse order.
 */
function getDates (dataOfStatistics) {
    const dates = dataOfStatistics.flatMap(data => Object.values(data).flatMap(values => Object.keys(values ?? {})));

    return [...new Set(dates)].reverse();
}

/**
 * Gets one table item per statistic for the given region.
 * @param {String} region The region.
 * @param {Array[]} statistics The entries of statistic name and values per region and date.
 * @param {String[]} dates The dates.
 * @param {Object} columns The column names.
 * @param {String} columns.titleColumn The name of the column which shows the statistic names.
 * @param {String} columns.groupColumn The name of the item property which holds the region.
 * @returns {Object[]} The items of the region, each with the region as id to highlight the rows of the region.
 */
function getRegionItems (region, statistics, dates, {titleColumn, groupColumn}) {
    return statistics.map(([name, data]) => {
        const values = Object.fromEntries(dates.map(date => [date, isNumber(data[region]?.[date]) ? data[region][date] : "-"]));

        return {id: region, [groupColumn]: region, [titleColumn]: name, ...values};
    });
}

/**
 * Gets the table data of specific statistics, grouped by region with one row per specific statistic.
 * @param {Object} dataByStatistic The values per statistic name, region and date.
 * @param {String} titleColumn The name of the first column, which shows the statistic names.
 * @param {String} groupColumn The name of the item property which holds the region.
 * @returns {Object|null} The table data with headers and items or null if there is no data.
 */
export default function getGroupedSpecificsTableData (dataByStatistic, titleColumn, groupColumn) {
    if (!isObject(dataByStatistic) || typeof titleColumn !== "string" || typeof groupColumn !== "string") {
        return null;
    }
    const statistics = Object.entries(dataByStatistic).filter(([, data]) => isObject(data));

    if (!statistics.length) {
        return null;
    }
    const regions = [...new Set(statistics.flatMap(([, data]) => Object.keys(data)))],
        dates = getDates(statistics.map(([, data]) => data));

    return {
        headers: [titleColumn, ...dates].map((name, index) => ({name, index})),
        items: regions.flatMap(region => getRegionItems(region, statistics, dates, {titleColumn, groupColumn}))
    };
}
