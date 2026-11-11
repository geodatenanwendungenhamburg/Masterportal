// @ts-check

/** @import { StatisticDashboardActionContext } from "../types/statisticDashboardContexts.js" */

/** @satisfies {ThisType<StatisticDashboardActionContext>} */
const actions = {
    /**
     * Updates the selected categories and removes selected statistics that no longer match.
     * If aggregated view is enabled, specific statistics are kept as long as their aggregated statistic is kept.
     * @param {string[]} selectedCategories The selected categories.
     * @returns {void}
     */
    updateSelectedCategories (selectedCategories) {
        if (!this.selectedLevel) {
            return;
        }

        const attributes = this.selectedLevel.mappingFilter.statisticsAttributes,
            specificKeys = this.showAggregatedView ? this.specificStatisticKeys : [],
            removedAggregatedKeys = this.selectedStatisticsKeys.filter(key => {
                return !specificKeys.includes(key) && !selectedCategories.includes(attributes[key]?.category);
            });

        this.selectedCategories = selectedCategories;

        if (!removedAggregatedKeys.length) {
            return;
        }

        const orphanCandidates = removedAggregatedKeys
            .flatMap(key => (this.selectedSpecificsTags[key] ?? [])
                .flatMap(tag => attributes[key]?.specifics?.[tag] ?? []))
            .filter(key => key in attributes);

        this.selectedSpecificsTags = Object.fromEntries(
            Object.entries(this.selectedSpecificsTags)
                .filter(([key]) => !removedAggregatedKeys.includes(key))
        );

        const coveredKeys = Object.entries(this.selectedSpecificsTags)
            .flatMap(([key, tags]) => tags.flatMap(tag => attributes[key]?.specifics?.[tag] ?? []))
            .filter(key => key in attributes);

        this.selectedStatisticsKeys = this.selectedStatisticsKeys.filter(key => {
            return !removedAggregatedKeys.includes(key)
                && (!orphanCandidates.includes(key) || coveredKeys.includes(key));
        });
    },

    /**
     * Sets selected aggregated statistics.
     * Selected specific statistics are kept as long as they are still covered by active specifics tags.
     * @param {string[]} aggregatedKeys The keys of selected aggregated statistics.
     * @returns {void}
     */
    setSelectedAggregatedStatisticsKeys (aggregatedKeys) {
        if (!this.selectedLevel) {
            return;
        }

        const attributes = this.selectedLevel.mappingFilter.statisticsAttributes,
            selectedAggregated = this.selectedStatisticsKeys.filter(key => !this.specificStatisticKeys.includes(key)),
            addedKeys = aggregatedKeys.filter(key => !selectedAggregated.includes(key)),
            removedAggregatedKeys = selectedAggregated.filter(key => !aggregatedKeys.includes(key));

        this.selectedStatisticsKeys = [...this.selectedStatisticsKeys, ...addedKeys];

        if (!removedAggregatedKeys.length) {
            return;
        }

        const orphanCandidates = removedAggregatedKeys
            .flatMap(key => (this.selectedSpecificsTags[key] ?? [])
                .flatMap(tag => attributes[key]?.specifics?.[tag] ?? []))
            .filter(key => key in attributes);

        this.selectedSpecificsTags = Object.fromEntries(
            Object.entries(this.selectedSpecificsTags)
                .filter(([key]) => !removedAggregatedKeys.includes(key))
        );

        const coveredKeys = Object.entries(this.selectedSpecificsTags)
            .flatMap(([key, tags]) => tags.flatMap(tag => attributes[key]?.specifics?.[tag] ?? []))
            .filter(key => key in attributes);

        this.selectedStatisticsKeys = this.selectedStatisticsKeys.filter(key => {
            return !removedAggregatedKeys.includes(key)
                && (!orphanCandidates.includes(key) || coveredKeys.includes(key));
        });
    },

    /**
     * Toggles a specifics tag of an aggregated statistic.
     * Activating adds all specific statistics of the tag.
     * Deactivating removes specific statistics not covered by another active tag.
     * @param {{statisticKey: string, tag: string}} payload The toggle payload.
     * @returns {void}
     */
    toggleSpecificsTag ({statisticKey, tag}) {
        if (!this.selectedLevel) {
            return;
        }

        const attributes = this.selectedLevel.mappingFilter.statisticsAttributes,
            selectedTags = this.selectedSpecificsTags[statisticKey] ?? [],
            tagKeys = (attributes[statisticKey]?.specifics?.[tag] ?? []).filter(key => key in attributes);

        if (!selectedTags.includes(tag)) {
            this.selectedSpecificsTags = {
                ...this.selectedSpecificsTags,
                [statisticKey]: [...selectedTags, tag]
            };
            this.selectedStatisticsKeys = [...new Set([...this.selectedStatisticsKeys, ...tagKeys])];
            return;
        }

        const remainingTags = selectedTags.filter(selectedTag => selectedTag !== tag);

        if (remainingTags.length) {
            this.selectedSpecificsTags = {
                ...this.selectedSpecificsTags,
                [statisticKey]: remainingTags
            };
        }
        else {
            this.selectedSpecificsTags = Object.fromEntries(
                Object.entries(this.selectedSpecificsTags)
                    .filter(([key]) => key !== statisticKey)
            );
        }

        const coveredKeys = Object.entries(this.selectedSpecificsTags)
            .flatMap(([key, tags]) => tags.flatMap(activeTag => attributes[key]?.specifics?.[activeTag] ?? []))
            .filter(key => key in attributes);

        this.selectedStatisticsKeys = this.selectedStatisticsKeys
            .filter(key => !tagKeys.includes(key) || coveredKeys.includes(key));
    },

    /**
     * Removes a selected specific statistic.
     * Active specifics tags are not changed.
     * @param {string} key The key of the specific statistic.
     * @returns {void}
     */
    removeSpecificStatistic (key) {
        this.selectedStatisticsKeys = this.selectedStatisticsKeys.filter(selectedKey => selectedKey !== key);
    }
};

export default actions;
