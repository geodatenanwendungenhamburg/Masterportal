<script>
import ButtonGroup from "@shared/modules/buttons/components/ButtonGroup.vue";
import {mapGetters, mapMutations} from "vuex";
import NavTab from "@shared/modules/tabs/components/NavTab.vue";
import StatisticDashboardCarousel from "./StatisticDashboardCarousel.vue";

export default {
    name: "StatisticDashboardControls",
    components: {
        ButtonGroup,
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
        }
    },
    emits: ["showChartTable", "showChartsInGrid", "updateSpecificOption"],
    data () {
        return {
            tabs: [
                {id: "tab-table", view: "table", label: "common:modules.statisticDashboard.tabs.table", icon: "bi-table", target: "#table-pane"},
                {id: "tab-diagram", view: "chart", label: "common:modules.statisticDashboard.tabs.diagram", icon: "bi-bar-chart", target: "#diagram-pane"},
                {id: "tab-map", view: "map", label: "common:modules.statisticDashboard.tabs.map", icon: "bi-map", target: "#map-pane"}
            ]
        };
    },
    computed: {
        ...mapGetters("Modules/StatisticDashboard", [
            "chartTableToggle",
            "chosenStatisticName",
            "selectedDates",
            "selectedDatesValues",
            "selectedLevel",
            "selectedStatistics",
            "selectedReferenceData",
            "selectedRegions",
            "selectedRegionsValues",
            "selectedSpecificsTags"
        ]),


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
         * Checks if the currently chosen statistic is broken down.
         * @returns {Boolean} true if the statistic is broken down, false otherwise.
         */
        isStatisticBrokenDown () {
            if (!this.currentStatistic) {
                return false;
            }

            return typeof this.currentStatistic.specifics !== "undefined";
        },

        isStatisticsSelected () {
            return this.selectedDatesValues.length > 0 && this.selectedRegionsValues.length > 0 && Object.keys(this.selectedStatistics)?.length > 1;
        },
        showStatisticnameInChart () {
            return this.isStatisticsSelected && typeof this.chosenStatisticName === "string" && this.chosenStatisticName !== "" && this.chartTableToggle === "chart";
        },

        /**
         * Gets the specific options for the current statistic, limited to its active tags.
         * @returns {Array} An array of specific options including the total option.
         */
        specificOptions () {
            const localesPath = "common:modules.statisticDashboard.dataSelectionExpanded.specificsTag",
                  activeTags = this.selectedSpecificsTags[this.currentStatistic.key] ?? [],
                  items = Object.keys(this.currentStatistic.specifics)
                      .filter(key => activeTags.includes(key))
                      .map(key => {
                          return {
                              value: key,
                              name: this.$t("common:modules.statisticDashboard.dataSelectionExpanded.viewByPrefix") + this.$t(localesPath, {context: key, defaultValue: key})
                          };
                      });

            return [{value: "total", name: this.$t("common:modules.statisticDashboard.dataSelectionExpanded.totalOption")}, ...items];
        }
    },
    methods: {
        ...mapMutations("Modules/StatisticDashboard", [
            "setChosenStatisticName"
        ]),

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
        <StatisticDashboardCarousel v-if="!showGrid && chartTableToggle !== 'map'" />
        <div
            v-if="isStatisticBrokenDown && showStatisticnameInChart"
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
            v-if="showStatisticnameInChart"
            class="back-overview"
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
            <span>
                {{ $t('common:modules.statisticDashboard.backToOverview') }}
            </span>
        </div>
    </div>
</template>

<style lang="scss" scoped>

.back-overview {
    font-size: 12px;
    cursor: pointer;
}
</style>
