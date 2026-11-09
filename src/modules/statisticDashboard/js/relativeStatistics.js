/**
 * Checks if the given statistic is configured as relative.
 * The decision is based on the "isRelative" flag in the statisticsAttributes config.
 * @param {String} key The key of the statistic, e.g. "einwohner_maennlich_prozent_aller_einwohner".
 * @param {Object} statisticsAttributes The configured statisticsAttributes of the current level.
 * @returns {Boolean} True if the statistic is configured with "isRelative": true.
 */
function isRelativeStatisticKey (key, statisticsAttributes) {
    if (typeof key !== "string" || statisticsAttributes === null || typeof statisticsAttributes !== "object") {
        return false;
    }

    return statisticsAttributes[key]?.isRelative === true;
}

export default {
    isRelativeStatisticKey
};
