<script>
// @ts-check
/**
 * @import {DropdownItem} from "@shared/modules/dropdown/types/typesDropdown.js"
 */
import BaseCard from "@shared/modules/cards/components/BaseCard.vue";
import ButtonGroup from "@shared/modules/buttons/components/ButtonGroup.vue";
import {compareDropdownItems} from "@shared/js/utils/sortDropdownItems.js";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";
import FlatButton from "@shared/modules/buttons/components/FlatButton.vue";
import {mapActions, mapState, mapWritableState} from "pinia";
import StatisticDashboardDifference from "./StatisticDashboardDifference.vue";
import StatisticDashboardFilterRegions from "./StatisticDashboardFilterRegions.vue";
import StatisticDashboardSpecificsSelection from "./StatisticDashboardSpecificsSelection.vue";
import SwitchInput from "@shared/modules/checkboxes/components/SwitchInput.vue";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";

export default {
    name: "StatisticDashboardDataSelectionExpanded",
    components: {
        BaseCard,
        ButtonGroup,
        DropdownAutocomplete,
        FlatButton,
        StatisticDashboardFilterRegions,
        StatisticDashboardDifference,
        StatisticDashboardSpecificsSelection,
        SwitchInput
    },
    emits: ["click:showData"],
    data () {
        return {
            isExpanded: false,
            showDifference: false
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "categories",
            "selectedLevel",
            "specificStatisticKeys"
        ]),
        ...mapWritableState(useStatisticDashboardStore, [
            "data",
            "selectedCategories",
            "selectedDates",
            "selectedLevelName",
            "selectedRegions",
            "selectedStatisticsKeys",
            "showAggregatedView",
            "selectedReferenceData",
            "timeStepsFilter"
        ]),

        /**
         * Gets the buttons with group regions
         * @typedef {Object} ButtonGroupRegion
         * @property {string} name - The name of the region.
         * @returns {ButtonGroupRegion[]} The button group regions
         */
        buttonGroupRegions () {
            return this.data.map(level => ({
                name: level.levelName
            }));
        },

        /**
         * Gets the statistics offered in the statistics dropdown, filtered by the selected categories.
         * If showAggregatedView is enabled, specific statistics are excluded.
         * @returns {DropdownItem[]} The selectable statistics.
         */
        selectableStatistics () {
            if (!this.selectedLevel) {
                return [];
            }
            return Object.entries(this.selectedLevel.mappingFilter.statisticsAttributes)
                .filter(([key, attribute]) => this.selectedCategories.includes(attribute.category)
                    && (!this.showAggregatedView || !this.specificStatisticKeys.includes(key)))
                .map(([key, attribute]) => ({
                    value: key,
                    title: attribute.name
                }));
        },

        /**
         * Gets the single dates of the time steps, without the configured time periods like "last 5 years".
         * @returns {DropdownItem[]} The single dates.
         */
        dateItems () {
            return this.timeStepsFilter.filter(timeStep => !Array.isArray(timeStep?.value));
        },

        /**
         * Gets the configured time periods like "last 5 years" or "all years", the longest period first.
         * @returns {Array<DropdownItem<unknown[]>>} The time periods, each with a list of dates as value.
         */
        datePeriods () {
            const periods = /** @type {Array<DropdownItem<unknown[]>>} */ (this.timeStepsFilter.filter(timeStep => Array.isArray(timeStep?.value)));

            return periods.sort((a, b) => b.value.length - a.value.length);
        },

        /**
         * Gets the selected dates sorted alphabetically by their titles for the chips.
         * The dates dropdown itself keeps the chronological order of the time steps.
         * @returns {DropdownItem[]} The sorted selected dates.
         */
        selectedDatesSorted () {
            if (!Array.isArray(this.selectedDates)) {
                return [];
            }

            return [.../** @type {DropdownItem[]} */ (this.selectedDates)].sort((a, b) => compareDropdownItems(a, b));
        },

        /**
         * Gets the keys selected in the statistics dropdown.
         * If showAggregatedView is enabled, specific statistics are selected in the specifics selection instead.
         * @returns {string[]} The selected keys of the statistics dropdown.
         */
        statisticsDropdownKeys () {
            if (!this.showAggregatedView) {
                return this.selectedStatisticsKeys;
            }
            return this.selectedStatisticsKeys.filter(key => !this.specificStatisticKeys.includes(key));
        }
    },
    watch: {
        /**
         * Clear the reference data if the difference section is deactivated.
         * @param {Boolean} val if to show the difference section
         * @returns {void}
         */
        showDifference (val) {
            if (!val) {
                this.selectedReferenceData = undefined;
            }
        }
    },
    methods: {
        ...mapActions(useStatisticDashboardStore, [
            "updateSelectedCategories",
            "setSelectedAggregatedStatisticsKeys"
        ]),

        /**
         * Gets the single dates belonging to the given time period.
         * @param {DropdownItem<unknown[]>} period The time period with a list of dates as value.
         * @returns {DropdownItem[]} The dates of the time period.
         */
        getPeriodDates (period) {
            if (!Array.isArray(period?.value)) {
                return [];
            }
            return this.dateItems.filter(date => period.value.includes(date.value));
        },

        /**
         * Counts how many dates of the given time period are selected.
         * @param {DropdownItem<unknown[]>} period The time period with a list of dates as value.
         * @returns {Number} The number of selected dates of the time period.
         */
        countSelectedPeriodDates (period) {
            return this.getPeriodDates(period)
                .filter(date => this.selectedDates.some(selectedDate => selectedDate.value === date.value))
                .length;
        },

        /**
         * Checks whether all dates of the given time period are selected.
         * @param {DropdownItem<unknown[]>} period The time period with a list of dates as value.
         * @returns {Boolean} True if the time period has dates and all of them are selected.
         */
        isPeriodSelected (period) {
            const periodDatesCount = this.getPeriodDates(period).length;

            return periodDatesCount > 0 && this.countSelectedPeriodDates(period) === periodDatesCount;
        },

        /**
         * Checks whether only some dates of the given time period are selected.
         * @param {DropdownItem<unknown[]>} period The time period with a list of dates as value.
         * @returns {Boolean} True if at least one but not all dates of the time period are selected.
         */
        isPeriodPartiallySelected (period) {
            return this.countSelectedPeriodDates(period) > 0 && !this.isPeriodSelected(period);
        },

        /**
         * Selects all dates of the given time period or deselects them if all are already selected.
         * @param {DropdownItem<unknown[]>} period The time period with a list of dates as value.
         * @returns {void}
         */
        togglePeriod (period) {
            if (this.isPeriodSelected(period)) {
                this.selectedDates = this.selectedDates.filter(selectedDate => !period.value.includes(selectedDate.value));
                return;
            }

            const missingDates = this.getPeriodDates(period)
                .filter(date => !this.selectedDates.some(selectedDate => selectedDate.value === date.value));

            this.selectedDates = [...this.selectedDates, ...missingDates];
        },

        /**
         * Sets the selected statistics from the statistics dropdown.
         * If aggregated view is enabled, deselected aggregates and their uncovered specifics are removed.
         * @param {string[]} keys The selected keys.
         * @returns {void}
         */
        updateStatisticsDropdownKeys (keys) {
            if (!this.showAggregatedView) {
                this.selectedStatisticsKeys = keys;
                return;
            }

            this.setSelectedAggregatedStatisticsKeys(keys);
        }
    }
};

</script>

<template lang="html">
    <div
        v-if="buttonGroupRegions.length > 1"
        class="mb-4"
    >
        <ButtonGroup
            :buttons="buttonGroupRegions"
            :selected-value="selectedLevel?.levelName"
            :label="$t('common:modules.statisticDashboard.dataSelectionExpanded.level')"
            :size="'small'"
            full-width
            group="regions"
            @set-selected-button="selectedLevelName = $event"
        />
    </div>
    <BaseCard class="mb-3 statistic-dashboard-selection-card">
        <h6 class="mt-2 fs-5 fw-bold text-mp-secondary">
            <i
                class="mr-2 fs-4 bi"
                :class="selectedStatisticsKeys.length > 0 ? 'bi-check-circle-fill text-success' : 'bi-1-circle-fill'"
            />
            {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.title') }}
        </h6>
        <DropdownAutocomplete
            class="mb-2"
            :label="$t('common:modules.statisticDashboard.dataSelectionExpanded.categories')"
            :items="categories"
            multiple
            sortable
            selected-first
            :model-value="selectedCategories"
            @update:model-value="updateSelectedCategories"
        />
        <DropdownAutocomplete
            class="mb-2"
            :label="$t('common:modules.statisticDashboard.dataSelectionExpanded.indicators')"
            :items="selectableStatistics"
            :model-value="statisticsDropdownKeys"
            multiple
            sortable
            selected-first
            @update:model-value="updateStatisticsDropdownKeys"
        />
        <p
            v-if="selectedCategories.length > 0 && statisticsDropdownKeys.length === 0"
            class="form-text info-text d-flex align-items-start gap-2"
            role="status"
            aria-live="polite"
        >
            {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.selectStatisticHint') }}
        </p>
        <StatisticDashboardSpecificsSelection
            v-if="showAggregatedView"
            class="mb-2"
        />
        <span
            v-if="selectedStatisticsKeys.length > 0"
            class="text-mp-secondary fw-bold py-2"
        >
            {{
                $t('common:modules.statisticDashboard.dataSelectionExpanded.selectedStatistics', {
                    count: selectedStatisticsKeys.length
                })
            }}
        </span>
    </BaseCard>
    <BaseCard class="mb-3 statistic-dashboard-selection-card">
        <h6 class="mt-2 fs-5 fw-bold text-mp-secondary">
            <i
                class="mr-2 fs-4 bi"
                :class="selectedRegions.length > 0 ? 'bi-check-circle-fill text-success' : 'bi-2-circle-fill'"
            />
            {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.area') }}
        </h6>
        <StatisticDashboardFilterRegions />
    </BaseCard>
    <BaseCard class="mb-4 statistic-dashboard-selection-card">
        <h6 class="mt-2 fs-5 fw-bold text-mp-secondary">
            <i
                class="mr-2 fs-4 bi"
                :class="selectedDates.length > 0 ? 'bi-check-circle-fill text-success' : 'bi-3-circle-fill'"
            />
            {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.timePeriod') }}
        </h6>
        <DropdownAutocomplete
            class="my-2"
            :label="$t('common:modules.statisticDashboard.label.year')"
            :items="dateItems"
            return-object
            multiple
            :placeholder="$t('common:modules.statisticDashboard.reference.placeholder')"
            :model-value="selectedDatesSorted"
            @update:model-value="selectedDates = $event"
        >
            <template
                v-if="datePeriods.length"
                #prepend-item
            >
                <v-list-item
                    v-for="period in datePeriods"
                    :key="period.title"
                    :title="period.title"
                    @click="togglePeriod(period)"
                >
                    <template #prepend>
                        <v-checkbox-btn
                            :indeterminate="isPeriodPartiallySelected(period)"
                            :model-value="isPeriodSelected(period)"
                        />
                    </template>
                </v-list-item>
            </template>
        </DropdownAutocomplete>
    </BaseCard>
    <div class="d-flex mb-3">
        <i class="mr-3 fs-5bi bi-exclude" />
        <div class="d-flex flex-column flex-grow-1">
            <label
                for="show-difference"
                class="fw-bold"
            >
                {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.showDifference') }}
            </label>
            {{ $t('common:modules.statisticDashboard.dataSelectionExpanded.differenceDescription') }}
        </div>
        <SwitchInput
            id="show-difference"
            v-model="showDifference"
            omit-label
            :aria="$t('common:modules.statisticDashboard.dataSelectionExpanded.showDifference')"
            :label="$t('common:modules.statisticDashboard.dataSelectionExpanded.showDifference')"
        />
    </div>
    <StatisticDashboardDifference
        v-if="showDifference"
        class="mb-3"
    />
    <div class="mt-3 d-flex justify-content-center">
        <FlatButton
            :disabled="selectedDates.length === 0 || selectedStatisticsKeys.length === 0 || selectedRegions.length === 0"
            :text="$t('common:modules.statisticDashboard.dataSelectionExpanded.showData')"
            icon="bi bi-arrow-down"
            :interaction="() => $emit('click:showData')"
        />
    </div>
</template>

<style lang="scss" scoped>
    .fw-bold {
        font-family: $font_family_accent;
    }
    .info-text {
        color: $secondary;
    }
    .statistic-dashboard-selection-card {
        :deep(.card-body > .flex-grow-1) {
            min-width: 0;
        }

        :deep(.v-autocomplete) {
            min-width: 0;
            max-width: 100%;
            }
        }
</style>
