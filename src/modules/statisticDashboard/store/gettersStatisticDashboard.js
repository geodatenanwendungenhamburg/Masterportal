/** @import { SelectedStatistics } from "../types/internalTypes.js" */
/** @import { StatisticDashboardLevel } from "../types/typesStatisticDashboard" */
/** @import { StatisticDashboardState } from "./statisticDashboardStore.js" */
/** @import { StatisticDashboardGetterContext } from "../types/statisticDashboardContexts.js" */
import isObject from "@shared/js/utils/isObject.js";
import sortBy from "@shared/js/utils/sortBy.js";

/** @satisfies {ThisType<StatisticDashboardGetterContext>} */
const getters = {

    /**
     * Gets the selected level from the configured levels by its name.
     * @param {StatisticDashboardState} state - The StatisticDashboard state.
     * @returns {StatisticDashboardLevel|undefined} The matching level or undefined.
     */
    selectedLevel: state => state.data.find(level => level.levelName === state.selectedLevelName),

    /**
     * Gets the available categories from the selected level.
     * @returns {string[]} The available categories.
     */
    categories () {
        if (!this.selectedLevel) {
            return [];
        }
        const categories = new Set();

        for (const attribute of Object.values(this.selectedLevel.mappingFilter.statisticsAttributes)) {
            categories.add(attribute.category);
        }
        return [...categories];
    },

    /**
     * Gets an object containing the selected statistics.
     * @param {StatisticDashboardState} state The StatisticDashboard state.
     * @returns {SelectedStatistics} An object containing the selected statistics.
     */
    selectedStatistics (state) {
        if (!this.selectedLevel) {
            return {};
        }
        return Object.fromEntries(
            Object.entries(this.selectedLevel.mappingFilter.statisticsAttributes)
                .filter(([key]) => state.selectedStatisticsKeys.includes(key))
                .map(([key, value]) => [key, {
                    ...value,
                    key,
                    selectedOrder: state.selectedStatisticsKeys.findIndex(e => e === key)
                }])
        );
    },

    /**
     * Gets the values of the selected dates.
     * @return {String[]} The values of the selected dates.
     */
    selectedDatesValues: state => {
        const datesValues = [];

        state.selectedDates.forEach(date => {
            if (!isObject(date)) {
                return;
            }
            if (Array.isArray(date.value)) {
                datesValues.push(...date.value);
            }
            else {
                datesValues.push(date.value);
            }
        });

        return datesValues;
    },

    /**
     * Gets the values of the selected regions.
     * @param {Object} state - The StatisticDashboard state.
     * @returns {String[]} The values(names) of the selected regions.
     */
    selectedRegionsValues (state) {
        if (!Array.isArray(state.selectedRegions)) {
            return [];
        }

        const allValues = state?.flattenedRegions?.find(region => !Object.prototype.hasOwnProperty.call(region, "child"))?.values;
        let regions = state.selectedRegions;

        if (Array.isArray(allValues) && allValues.length > 0 && state.selectedRegions.length === allValues.length) {
            regions = sortBy(allValues, "title");
        }

        const mappedRegionsValues = regions.map(region => region.value),
            allRegions = mappedRegionsValues.find(region => Array.isArray(region));

        return typeof allRegions !== "undefined" ? allRegions : mappedRegionsValues;
    },

    /**
     * Checks whether the selected level has at least one statistic with specifics.
     * @returns {Boolean} True if any statistic of the selected level has specifics.
     */
    hasSpecifics () {
        return Object.values(this.selectedLevel?.mappingFilter.statisticsAttributes ?? {})
            .some(attribute => Object.keys(attribute.specifics ?? {}).length > 0);
    },

    /**
     * Gets the keys of all statistics referenced as specifics in the selected level.
     * @returns {string[]} The specific statistic keys.
     */
    specificStatisticKeys () {
        if (!this.selectedLevel) {
            return [];
        }
        /** @type {Set<string>} */
        const keys = new Set();

        for (const attribute of Object.values(this.selectedLevel.mappingFilter.statisticsAttributes)) {
            if (!attribute.specifics) {
                continue;
            }
            for (const specificKeys of Object.values(attribute.specifics)) {
                for (const key of specificKeys) {
                    keys.add(key);
                }
            }
        }
        return [...keys];
    },

    /**
     * Gets the selected statistics that are not specific statistics.
     * @returns {SelectedStatistics} The selected aggregated statistics.
     */
    aggregatedStatistics () {
        return Object.fromEntries(
            Object.entries(this.selectedStatistics).filter(([key]) => !this.specificStatisticKeys.includes(key))
        );
    }
};

export default getters;
