<script>
import ButtonGroup from "@shared/modules/buttons/components/ButtonGroup.vue";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";
import {mapState, mapWritableState} from "pinia";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";

export default {
    name: "StatisticDashboardDifference",
    components: {
        ButtonGroup,
        DropdownAutocomplete
    },
    data () {
        return {
            referenceType: "date",
            selectedDate: null,
            selectedRegion: null
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "referenceData",
            "selectedDatesValues",
            "selectedRegionsValues"
        ]),
        ...mapWritableState(useStatisticDashboardStore, ["selectedReferenceData"]),

        /**
         * Gets the label of the date dropdown depending on whether dates can be selected.
         * @returns {String} The translated label.
         */
        dateLabel () {
            return this.dateOptions.length
                ? this.$t("common:modules.statisticDashboard.reference.optionDate")
                : this.$t("common:modules.statisticDashboard.reference.noDateOptions");
        },

        /**
         * Gets the dates which can be selected as reference, excluding those selected in the data selection.
         * @returns {Object[]} The selectable dates.
         */
        dateOptions () {
            const allDates = this.referenceData.date;

            return allDates.filter(date => !this.selectedDatesValues.includes(date.value));
        },

        /**
         * Gets the buttons to switch between date and region as reference type.
         * @returns {Object[]} The buttons with translated name and type key.
         */
        referenceButtons () {
            return [
                {key: "date", name: this.$t("common:modules.statisticDashboard.label.year")},
                {key: "region", name: this.$t("common:modules.statisticDashboard.label.area")}
            ];
        },

        /**
         * Gets the label of the region dropdown depending on whether regions can be selected.
         * @returns {String} The translated label.
         */
        regionLabel () {
            return this.regionOptions.length
                ? this.$t("common:modules.statisticDashboard.reference.optionArea")
                : this.$t("common:modules.statisticDashboard.reference.noRegionOptions");
        },

        /**
         * Gets the regions which can be selected as reference, excluding those selected in the data selection.
         * @returns {String[]} The selectable regions.
         */
        regionOptions () {
            const allRegions = this.referenceData.region;

            return allRegions.filter(region => !this.selectedRegionsValues.includes(region));
        }
    },
    watch: {
        /**
         * Selects the first date as reference if dates become selectable again, e.g. after all dates were selected and one is deselected.
         * @param {Object[]} options The selectable dates.
         * @param {Object[]} oldOptions The previously selectable dates.
         * @returns {void}
         */
        dateOptions (options, oldOptions) {
            if (this.referenceType === "date" && !oldOptions.length && options.length && !this.selectedDate) {
                this.selectedDate = options[0];
            }
        },
        /**
         * Selects the first region as reference if regions become selectable again, e.g. after all regions were selected and one is deselected.
         * @param {String[]} options The selectable regions.
         * @param {String[]} oldOptions The previously selectable regions.
         * @returns {void}
         */
        regionOptions (options, oldOptions) {
            if (this.referenceType === "region" && !oldOptions.length && options.length && !this.selectedRegion) {
                this.selectedRegion = options[0];
            }
        },
        /**
         * Sets the selected date as reference if date is the reference type.
         * @param {Object|null} value The selected date.
         * @returns {void}
         */
        selectedDate (value) {
            if (this.referenceType === "date") {
                this.setSelectedReferenceData("date", value);
            }
        },
        /**
         * Sets the selected region as reference if region is the reference type.
         * @param {String|null} value The selected region.
         * @returns {void}
         */
        selectedRegion (value) {
            if (this.referenceType === "region") {
                this.setSelectedReferenceData("region", value);
            }
        },
        /**
         * Clears the selection of the current reference type if the reference data is cleared elsewhere.
         * @param {Object|undefined} reference The reference data in the store.
         * @returns {void}
         */
        selectedReferenceData (reference) {
            if (reference) {
                return;
            }
            if (this.referenceType === "date") {
                this.selectedDate = null;
            }
            else {
                this.selectedRegion = null;
            }
        }
    },
    mounted () {
        if (this.selectedReferenceData?.type === "region") {
            this.referenceType = "region";
            this.selectedRegion = this.selectedReferenceData.value;
        }
        else if (this.selectedReferenceData?.type === "date") {
            this.selectedDate = this.selectedReferenceData.value;
        }
        else {
            this.selectedDate = this.dateOptions[0] ?? null;
            this.setSelectedReferenceData("date", this.selectedDate);
        }
    },
    methods: {
        /**
         * Sets the reference type and its selection as reference. Selects the first available option if nothing of this type is selected yet.
         * @param {"date"|"region"} type The type of the clicked button.
         * @returns {void}
         */
        handleReference (type) {
            if (type === this.referenceType) {
                return;
            }
            this.referenceType = type;

            if (type === "date") {
                this.selectedDate = this.selectedDate ?? this.dateOptions[0] ?? null;
                this.setSelectedReferenceData("date", this.selectedDate);
            }
            else {
                this.selectedRegion = this.selectedRegion ?? this.regionOptions[0] ?? null;
                this.setSelectedReferenceData("region", this.selectedRegion);
            }
        },
        /**
         * Sets the reference data in the store, unless it already contains the given reference.
         * @param {"date"|"region"} type The reference type.
         * @param {Object|String|null} value The selected date or region.
         * @returns {void}
         */
        setSelectedReferenceData (type, value) {
            const reference = value ? {type, value} : undefined;

            if (reference?.type !== this.selectedReferenceData?.type || reference?.value !== this.selectedReferenceData?.value) {
                this.selectedReferenceData = reference;
            }
        }
    }
};
</script>

<template>
    <div>
        <ButtonGroup
            :buttons="referenceButtons"
            :selected-value="referenceType"
            returned-button-property="key"
            class="mb-3"
            group="referenceGroup"
            full-width
            @set-selected-button="handleReference"
        />
        <DropdownAutocomplete
            v-if="referenceType === 'date'"
            v-model="selectedDate"
            class="w-100"
            :disabled="!dateOptions.length"
            :items="dateOptions"
            :label="dateLabel"
            :placeholder="$t('common:modules.statisticDashboard.reference.placeholder')"
            return-object
        />
        <DropdownAutocomplete
            v-else
            v-model="selectedRegion"
            class="w-100"
            :disabled="!regionOptions.length"
            :items="regionOptions"
            :label="regionLabel"
            :placeholder="$t('common:modules.statisticDashboard.reference.placeholder')"
        />
    </div>
</template>
