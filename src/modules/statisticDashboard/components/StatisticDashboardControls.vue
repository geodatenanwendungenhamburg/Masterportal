<script>
import ButtonGroup from "@shared/modules/buttons/components/ButtonGroup.vue";
import FlatButton from "@shared/modules/buttons/components/FlatButton.vue";
import InputText from "@shared/modules/inputs/components/InputText.vue";
import {mapState, mapWritableState} from "pinia";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";
import NavTab from "@shared/modules/tabs/components/NavTab.vue";
import RelativeStatistics from "../js/relativeStatistics.js";
import StatisticDashboardCarousel from "./StatisticDashboardCarousel.vue";

export default {
    name: "StatisticDashboardControls",
    components: {
        ButtonGroup,
        FlatButton,
        InputText,
        NavTab,
        StatisticDashboardCarousel
    },
    props: {
        showGrid: {
            type: Boolean,
            required: false,
            default: false
        },
        specificOption: {
            type: String,
            required: false,
            default: "total"
        },
        manualValueRange: {
            type: Boolean,
            required: false,
            default: false
        },
        isValueRangeValid: {
            type: Boolean,
            required: false,
            default: true
        },
        showChart: {
            type: Boolean,
            required: false,
            default: false
        },
        valueRangeMinimum: {
            type: [Number, String],
            required: false,
            default: 0
        },
        valueRangeMaximum: {
            type: [Number, String],
            required: false,
            default: 100
        },
        isSpecificsRegionGrid: {
            type: Boolean,
            required: false,
            default: false
        }
    },
    emits: [
        "showChartTable",
        "showChartsInGrid",
        "updateSpecificOption",
        "update:manualValueRange",
        "update:valueRangeMinimum",
        "update:valueRangeMaximum"
    ],
    data () {
        return {
            tabs: [
                {id: "tab-table", view: "table", label: "common:modules.statisticDashboard.tabs.table", icon: "bi-table", target: "#table-pane"},
                {id: "tab-diagram", view: "chart", label: "common:modules.statisticDashboard.tabs.diagram", icon: "bi-bar-chart", target: "#diagram-pane"},
                {id: "tab-map", view: "map", label: "common:modules.statisticDashboard.tabs.map", icon: "bi-map", target: "#map-pane"}
            ],
            valueDisplayOptions: [
                {value: "absolute", label: "common:modules.statisticDashboard.chartSettings.valueDisplay.absolute"},
                {value: "relative", label: "common:modules.statisticDashboard.chartSettings.valueDisplay.relative"}
            ]
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "chartTableToggle",
            "selectedDatesValues",
            "selectedRegionsValues",
            "selectedStatistics",
            "selectedSpecificsTags"
        ]),
        ...mapWritableState(useStatisticDashboardStore, ["chosenStatisticName", "valueDisplay"]),

        /**
         * Gets the displayed value mode from the statistic or specifics selection.
         * @returns {"absolute"|"relative"} The absolute or relative display mode.
         */
        displayedValueDisplay () {
            if (this.specificOption === "total") {
                const statisticKey = this.currentStatistic?.key;

                return typeof statisticKey === "string" &&
                    RelativeStatistics.isRelativeStatisticKey(statisticKey, this.selectedStatistics)
                    ? "relative"
                    : "absolute";
            }

            return this.valueDisplay;
        },

        /**
         * Checks if the specific options are shown, which needs at least one active specifics tag besides the total option.
         * @returns {Boolean} true if there is more than the total option to choose from, false otherwise.
         */
        showSpecificOptions () {
            return this.isStatisticBrokenDown
                && this.showStatisticInChartOrTable
                && this.specificOptions.length > 1;
        },

        localManualValueRange: {
            get () {
                return this.manualValueRange;
            },
            /**
             * @param {boolean} newValue New value for `manualValueRange`
             */
            set (newValue) {
                this.$emit("update:manualValueRange", newValue);
            }
        },

        /**
         * Gets the currently chosen statistic.
         * @returns {Object|undefined} The current statistic or undefined if none is chosen.
         */
        currentStatistic () {
            if (!this.chosenStatisticName) {
                return undefined;
            }

            return Object.values(this.selectedStatistics).find(stat => stat.name === this.chosenStatisticName);
        },

        /**
         * Checks if a relative statistic is selected for the currently chosen statistic and specific option.
         * @returns {Boolean} True if a relative statistic is selected.
         */
        hasRelativeData () {
            const keys = this.currentStatistic?.specifics?.[this.specificOption];

            return Array.isArray(keys) && keys.some(key => key in this.selectedStatistics && RelativeStatistics.isRelativeStatisticKey(key, this.selectedStatistics));
        },

        /**
         * Checks if the currently chosen statistic is broken down.
         * @returns {Boolean} true if the statistic is broken down, false otherwise.
         */
        isStatisticBrokenDown () {
            if (!this.currentStatistic) {
                return false;
            }

            return typeof this.currentStatistic.specifics !== "undefined";
        },

        /**
         * Checks if dates, regions and more than one statistic are selected.
         * @returns {Boolean} true if all filter settings are set, false otherwise.
         */
        isStatisticsSelected () {
            return this.selectedDatesValues.length > 0 && this.selectedRegionsValues.length > 0 && Object.keys(this.selectedStatistics)?.length > 1;
        },

        /**
         * Checks if a single chosen statistic is shown in the chart or the table view.
         * @returns {Boolean} true if the statistic is shown in the chart or table view, false otherwise.
         */
        showStatisticInChartOrTable () {
            return this.isStatisticsSelected
                && typeof this.chosenStatisticName === "string"
                && this.chosenStatisticName !== ""
                && ["chart", "table"].includes(this.chartTableToggle);
        },

        /**
         * Checks if the chart of a single chosen statistic is shown.
         * @returns {Boolean} true if the statistic name is shown in the chart view, false otherwise.
         */
        showStatisticnameInChart () {
            return this.isStatisticsSelected
                && typeof this.chosenStatisticName === "string"
                && this.chosenStatisticName !== ""
                && this.chartTableToggle === "chart";
        },

        /**
         * Gets the specific options for the current statistic, limited to its active tags.
         * @returns {Array} An array of specific options including the total option.
         */
        specificOptions () {
            if (!this.currentStatistic?.specifics) {
                return [];
            }
            const activeTags = this.selectedSpecificsTags[this.currentStatistic.key] ?? [],
                  items = Object.keys(this.currentStatistic.specifics)
                      .filter(key => activeTags.includes(key))
                      .map(key => {
                          return {
                              value: key,
                              name: this.$t("common:modules.statisticDashboard.dataSelectionExpanded.viewByPrefix") + key
                          };
                      });

            return [{value: "total", name: this.$t("common:modules.statisticDashboard.dataSelectionExpanded.totalOption")}, ...items];
        }
    },
    watch: {
        /**
         * Resets the specific option to the first specifics tag, or to the total option if there is none, if the chosen option is no longer available, e.g. because its tag was removed.
         * @param {Object[]} options The available specific options including the total option.
         * @returns {void}
         */
        specificOptions (options) {
            if (options.length === 0) {
                return;
            }
            if (!options.some(option => option.value === this.specificOption)) {
                this.$emit("updateSpecificOption", options[1]?.value ?? "total");
            }
        },

        /**
         * Switches back to the absolute display if relative data is no longer available.
         * @param {Boolean} available True if relative data is available for the chosen statistic.
         * @returns {void}
         */
        hasRelativeData: {
            handler (available) {
                if (!available && this.valueDisplay === "relative") {
                    this.valueDisplay = "absolute";
                }
            },
            immediate: true
        }
    },
    methods: {
        /**
         * Emits the chosen specific option.
         * @param {String} sign The value of the chosen option, "total" or a specifics tag.
         * @returns {void}
         */
        setSpecificOption (sign) {
            this.$emit("updateSpecificOption", sign);
        }
    }
};
</script>

<template>
    <div class="align-items-center justify-content-between mb-3 dashboard-controls">
        <ul
            class="nav nav-tabs nav-justified border-bottom-0 fs-5 mb-4"
            role="tablist"
        >
            <NavTab
                v-for="tab in tabs"
                :id="tab.id"
                :key="tab.id"
                :active="chartTableToggle === tab.view"
                :icon="tab.icon"
                :label="$t(tab.label)"
                :target="tab.target"
                @click="$emit('showChartTable', tab.view)"
            />
        </ul>
        <StatisticDashboardCarousel
            v-if="chartTableToggle !== 'map'"
            :select-all="showGrid && chosenStatisticName === 'all'"
            :show-all="chartTableToggle === 'chart'"
            @backToOverview="$emit('showChartsInGrid', true)"
        />
        <div
            v-if="showSpecificOptions"
            class="row justify-content-center mb-4"
        >
            <ButtonGroup
                :buttons="specificOptions"
                :returned-button-property="'value'"
                :selected-value="specificOption"
                :size="'small'"
                full-width
                group="sign-selection-buttons"
                @set-selected-button="setSpecificOption"
            />
        </div>
        <div
            v-if="showChart && !showGrid"
            class="d-flex justify-content-end gap-2 mb-3"
        >
            <div
                v-if="showStatisticnameInChart && (specificOption === 'total' || isSpecificsRegionGrid)"
                class="back-overview d-flex"
                role="button"
                tabindex="0"
                @click="$emit('showChartsInGrid', true)"
                @keydown="$emit('showChartsInGrid', true)"
            >
                <button
                    class="p-2 fs-5 lh-1 border-0 bg-transparent"
                >
                    <i class="bi bi-chevron-left" />
                </button>
                <span class="align-self-center">
                    {{ $t(isSpecificsRegionGrid ? 'common:modules.statisticDashboard.backToAllRegions' : 'common:modules.statisticDashboard.backToOverview') }}
                </span>
            </div>
            <div class="dropdown ms-auto">
                <FlatButton
                    id="chart-settings-button"
                    customclass="dropdown-toggle"
                    icon="bi bi-sliders"
                    text="common:modules.statisticDashboard.chartSettings.title"
                    data-bs-toggle="dropdown"
                    data-bs-auto-close="outside"
                    aria-expanded="false"
                />
                <div class="dropdown-menu dropdown-menu-end p-3 chart-settings-menu">
                    <fieldset class="mb-3">
                        <legend class="dropdown-headline">
                            {{ $t("common:modules.statisticDashboard.chartSettings.scaleYAxis") }}
                        </legend>
                        <div class="form-check">
                            <input
                                id="chart-value-axis-automatic"
                                v-model="localManualValueRange"
                                class="form-check-input"
                                type="radio"
                                name="chart-value-axis"
                                :value="false"
                            >
                            <label
                                class="form-check-label"
                                for="chart-value-axis-automatic"
                            >
                                {{ $t("common:modules.statisticDashboard.chartSettings.valueAxis.automatic") }}
                            </label>
                        </div>
                        <div class="form-check">
                            <input
                                id="chart-value-axis-manual"
                                v-model="localManualValueRange"
                                class="form-check-input"
                                type="radio"
                                name="chart-value-axis"
                                :value="true"
                            >
                            <label
                                class="form-check-label"
                                for="chart-value-axis-manual"
                            >
                                {{ $t("common:modules.statisticDashboard.chartSettings.valueAxis.manual") }}
                            </label>
                        </div>
                    </fieldset>
                    <div
                        v-if="manualValueRange"
                        class="d-flex gap-2 ms-3 mt-2"
                    >
                        <InputText
                            id="statistic-dashboard-value-range-minimum"
                            label="common:modules.statisticDashboard.minimum"
                            :placeholder="$t('common:modules.statisticDashboard.minimum')"
                            type="number"
                            emit-number
                            floating-label
                            :model-value="valueRangeMinimum"
                            @update:model-value="$emit('update:valueRangeMinimum', $event)"
                        />
                        <InputText
                            id="statistic-dashboard-value-range-maximum"
                            label="common:modules.statisticDashboard.maximum"
                            :placeholder="$t('common:modules.statisticDashboard.maximum')"
                            type="number"
                            emit-number
                            floating-label
                            :model-value="valueRangeMaximum"
                            @update:model-value="$emit('update:valueRangeMaximum', $event)"
                        />
                    </div>
                    <div
                        v-if="manualValueRange && !isValueRangeValid"
                        id="statistic-dashboard-value-range-error"
                        class="text-danger ms-3"
                        role="alert"
                    >
                        {{ $t('common:modules.statisticDashboard.chartSettings.valueAxis.invalidRange') }}
                    </div>
                    <hr>
                    <fieldset
                        :disabled="specificOption === 'total'"
                        :class="{'opacity-50': specificOption === 'total'}"
                    >
                        <legend class="dropdown-headline">
                            {{ $t("common:modules.statisticDashboard.chartSettings.valueDisplay.title") }}
                        </legend>
                        <div
                            v-for="option in valueDisplayOptions"
                            :key="option.value"
                            class="form-check"
                            :title="option.value === 'relative' && !hasRelativeData ? $t('common:modules.statisticDashboard.chartSettings.valueDisplay.relativeUnavailable') : ''"
                        >
                            <input
                                :id="`chart-value-display-${option.value}`"
                                class="form-check-input"
                                type="radio"
                                name="chart-value-display"
                                :value="option.value"
                                :checked="displayedValueDisplay === option.value"
                                :disabled="option.value === 'relative' && !hasRelativeData"
                                @change="valueDisplay = option.value"
                            >
                            <label
                                class="form-check-label"
                                :for="`chart-value-display-${option.value}`"
                            >
                                {{ $t(option.label) }}
                            </label>
                        </div>
                    </fieldset>
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.back-overview {
    font-size: 12px;
    cursor: pointer;
}

.dropdown-headline {
    font-size: $font_size_big;
}

.chart-settings-menu {
    min-width: 300px;

    .form-check {
        margin-bottom: .75rem;

        &:last-child {
            margin-bottom: 0;
        }
    }
}
</style>
