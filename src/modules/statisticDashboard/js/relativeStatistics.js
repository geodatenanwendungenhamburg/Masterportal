/**
 * Checks if the given statistic key belongs to a relative statistic (share in percent).
 * @param {String} key The key of the statistic, e.g. "einwohner_maennlich_prozent_aller_einwohner".
 * @returns {Boolean} True if the key marks a relative statistic.
 */
function isRelativeStatisticKey (key) {
    const relativeKeyPattern = /_prozent(_|$)/;

    return typeof key === "string" && relativeKeyPattern.test(key);
}

export default {
    isRelativeStatisticKey
};
