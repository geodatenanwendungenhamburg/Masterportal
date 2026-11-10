<script>
import SwitchInput from "@shared/modules/checkboxes/components/SwitchInput.vue";

export default {
    name: "StatisticDashboardMapSettings",
    components: {
        SwitchInput
    },
    props: {
        /**
         * Whether area names, year and value are shown as labels on the map.
         */
        showLabels: {
            type: Boolean,
            required: false,
            default: true
        },
        /**
         * Whether tooltips are shown on the map.
         */
        showTooltips: {
            type: Boolean,
            required: false,
            default: true
        },
        /**
         * Whether hovered regions are highlighted on the map and in the table.
         */
        highlightRegions: {
            type: Boolean,
            required: false,
            default: true
        }
    },
    emits: ["update:highlightRegions", "update:showLabels", "update:showTooltips"]
};
</script>

<template>
    <div class="map-settings">
        <h5 class="mb-2">
            {{ $t("common:modules.statisticDashboard.legend.additionalInformation") }}
        </h5>
        <SwitchInput
            id="map-settings-labels"
            class="mb-2 ml-3"
            label="common:modules.statisticDashboard.legend.showLabels"
            :aria="$t('common:modules.statisticDashboard.legend.showLabels')"
            :model-value="showLabels"
            @update:model-value="$emit('update:showLabels', $event)"
        />
        <SwitchInput
            id="map-settings-tooltips"
            class="mb-2 ml-3"
            label="common:modules.statisticDashboard.legend.showTooltips"
            :aria="$t('common:modules.statisticDashboard.legend.showTooltips')"
            :model-value="showTooltips"
            @update:model-value="$emit('update:showTooltips', $event)"
        />
        <SwitchInput
            id="map-settings-highlight"
            class="mb-2 ml-3"
            label="common:modules.statisticDashboard.legend.highlightRegions"
            :aria="$t('common:modules.statisticDashboard.legend.highlightRegions')"
            :model-value="highlightRegions"
            @update:model-value="$emit('update:highlightRegions', $event)"
        />
    </div>
</template>
