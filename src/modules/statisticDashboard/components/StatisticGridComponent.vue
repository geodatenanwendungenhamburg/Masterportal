<script>
import {mapWritableState} from "pinia";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";
export default {
    name: "StatisticGridComponent",
    props: {
        dates: {
            type: Array,
            required: false,
            default: undefined
        },
        titles: {
            type: Array,
            required: false,
            default: () => []
        },
        chartsCount: {
            type: Number,
            required: false,
            default: undefined
        },
        regionCharts: {
            type: Boolean,
            required: false,
            default: false
        }
    },
    emits: ["selectStatisticChart", "showChartsInGrid", "selectRegionChart"],
    computed: {
        ...mapWritableState(useStatisticDashboardStore, ["chosenStatisticName"])
    },
    watch: {
        /**
         * Watches for changes of chosenStatisticName to set the right chart.
         * @param {String} val - The chosen statisticName.
         * @returns {void}
         */
        chosenStatisticName: {
            handler (val) {
                const index = this.titles.findIndex(title => title === val);

                if (index !== -1) {
                    this.selectChart(index);
                }
            },
            immediate: true
        }
    },
    methods: {
        /**
         * Handles a chart selected by the user and emits selectStatisticChart for a statistic chart.
         * @param {Number} index The selected chart's index.
         * @returns {void}
         */
        handleChartClick (index) {
            if (!this.regionCharts) {
                this.$emit("selectStatisticChart", this.titles[index]);
            }
            this.selectChart(index);
        },
        /**
         * Handles chart selection in the grid.
         * @param {Number} index The selected chart's index.
         * @returns {void}
         */
        selectChart (index) {
            if (this.regionCharts) {
                this.$emit("selectRegionChart", this.titles[index]);
                return;
            }

            this.chosenStatisticName = this.titles[index];
            this.$emit("showChartsInGrid", false);
        }
    }
};
</script>

<template>
    <div>
        <div
            v-if="Array.isArray(dates)"
            class="flex-container"
        >
            <div
                v-for="(data, idx) in dates"
                :key="idx"
                class="flex-item text-center"
                role="button"
                tabindex="0"
                @click="chosenStatisticName = titles[idx - 1]"
                @keydown="chosenStatisticName = titles[idx - 1]"
            >
                <div
                    v-if="titles"
                    class="title m-2"
                >
                    {{ titles[idx] }}
                </div>
                <slot
                    name="tableContainers"
                    :data="data"
                />
            </div>
        </div>
        <div
            v-else-if="typeof chartsCount === 'number'"
            class="flex-container"
        >
            <div
                v-for="idx in chartsCount"
                :key="idx"
                class="flex-item"
                :class="chosenStatisticName === titles[idx - 1] ? 'active' : ''"
                role="button"
                tabindex="0"
                @click="handleChartClick(idx - 1)"
                @keydown="handleChartClick(idx - 1)"
            >
                <slot
                    name="chartContainers"
                    :chart-id="idx"
                    class="chartContainers"
                />
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>

.flex-container {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(auto-fit, 310px);
    justify-content: center;
    max-width: 100vw;
    margin-top: 30px;
    .title {
        font-family: $font_family_accent;
        font-size: $font_size_big;
    }
}

.flex-item {
    max-width: 300px;
    min-height: 300px;
    overflow: hidden;
    margin-right: 10px;
    border-radius: 5px;
    &:hover {
        box-shadow: $box-shadow;
        cursor: pointer;
    }
}
.active {
    border: 1px solid $light_grey;
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}


</style>
