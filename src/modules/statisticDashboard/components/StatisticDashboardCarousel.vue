<script>
import IconButton from "@shared/modules/buttons/components/IconButton.vue";
import isObject from "@shared/js/utils/isObject.js";
import {mapState, mapWritableState} from "pinia";
import {openSecuredPopup} from "@shared/js/utils/openSecuredPopup.js";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";

export default {
    name: "StatisticDashboardCarousel",
    components: {
        IconButton
    },
    props: {
        selectAll: {
            type: Boolean,
            required: false,
            default: false
        },
        showAll: {
            type: Boolean,
            required: true
        }
    },
    emits: ["backToOverview"],
    data () {
        return {
            indexSelectedStatistics: 0
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "selectedDatesValues",
            "selectedLevel",
            "selectedReferenceData",
            "selectedRegionsValues",
            "selectedSpecificsTags",
            "selectedStatistics"
        ]),
        ...mapWritableState(useStatisticDashboardStore, ["chosenStatisticName"]),

        /**
         * Gets the specifics tags for the current statistic.
         * @returns {String[]} An array of specifics tags.
         */
        specificsTags () {
            const currentStatistic = this.selectedStatistics[Object.keys(this.selectedStatistics)[this.indexSelectedStatistics]];

            if (!Object.keys(this.selectedSpecificsTags).length || !isObject(currentStatistic?.specifics)) {
                return [];
            }

            return this.selectedSpecificsTags[currentStatistic.key] ?? [];
        },

        /**
         * Gets if the reference subtitle is defined.
         * @returns {Boolean} true if the reference subtitle is defined, false otherwise.
         */
        referenceSubTitle () {
            if (typeof this.selectedReferenceData === "undefined") {
                return false;
            }

            return true;
        },

        /**
         * Gets the total number of statistics.
         * @returns {Number} The total number of statistics.
         */
        totalStatistics () {
            return Object.keys(this.selectedStatistics)?.length;
        },

        /**
         * Gets the metadata link of the layer containing the chosen statistic.
         * @returns {String} The metadata url or an empty string if no metadata was found.
         */
        metadataLink () {
            const dataset = this.getLayerOfChosenStatistic()?.datasets?.[0];

            if (!isObject(dataset) || !dataset.show_doc_url || !dataset.md_id) {
                return "";
            }

            return `${dataset.show_doc_url}${dataset.md_id}`;
        }
    },
    watch: {
        /**
         * Watches for changes of chosenStatisticName to set the right index.
         * @param {val} string - The chosen statisticName.
         * @returns {void}
         */
        chosenStatisticName: {
            handler (val) {
                if (val === "all" && !this.selectAll) {
                    this.chosenStatisticName = this.selectedStatistics[Object.keys(this.selectedStatistics)[0]]?.name;
                    return;
                }
                this.indexSelectedStatistics = Object.keys(this.selectedStatistics).findIndex(index => this.selectedStatistics[index].name === val);
            },
            immediate: true
        }
    },
    methods: {
        /**
         * Gets the raw layer of the selected level which contains the chosen statistic.
         * Falls back to the first layer of the selected level.
         * @returns {Object|undefined} The raw layer or undefined if none was found.
         */
        getLayerOfChosenStatistic () {
            if (!isObject(this.selectedLevel) || typeof this.selectedLevel.layerId === "undefined") {
                return undefined;
            }
            const layers = [].concat(this.selectedLevel.layerId).map(id => rawLayerList.getLayerWhere({id})).filter(isObject),
                  statisticKey = Object.values(this.selectedStatistics).find(statistic => statistic.name === this.chosenStatisticName)?.key;

            return layers.find(layer => Object.prototype.hasOwnProperty.call(layer.gfiAttributes || {}, statisticKey)) || layers[0];
        },

        /**
         * Opens the metadata of the chosen statistic in a new tab.
         * @returns {void}
         */
        openMetadata () {
            if (!this.metadataLink) {
                return;
            }
            openSecuredPopup(this.metadataLink, "_blank");
        },

        /**
         * Sets indexSelectedStatistics after clicking previous arrow.
         * @param {Number} index - The current indexSelectedStatistics.
         * @param {Object} selectedStatistics - The selected statistics.
         * @returns {void}
         */
        prevStatistic (index, selectedStatistics) {
            if (!isObject(selectedStatistics) || !Object.keys(selectedStatistics).length) {
                return;
            }

            if (this.showAll && index === 0) {
                this.chosenStatisticName = "all";
                this.$emit("backToOverview");
                return;
            }

            this.indexSelectedStatistics = index - 1 >= 0 ? index - 1 : Object.keys(selectedStatistics).length + index - 1;
            this.chosenStatisticName = selectedStatistics[Object.keys(selectedStatistics)[this.indexSelectedStatistics]]?.name;
        },
        /**
         * Sets indexSelectedStatistics after clicking next arrow.
         * @param {Number} index - The current indexSelectedStatistics.
         * @param {Object} selectedStatistics - The selected statistics.
         * @returns {void}
         */
        nextStatistic (index, selectedStatistics) {
            if (!isObject(selectedStatistics) || !Object.keys(selectedStatistics).length) {
                return;
            }

            if (this.showAll && index === Object.keys(selectedStatistics).length - 1) {
                this.chosenStatisticName = "all";
                this.$emit("backToOverview");
                return;
            }

            this.indexSelectedStatistics = index + 1 < Object.keys(selectedStatistics).length ? index + 1 : 0;
            this.chosenStatisticName = selectedStatistics[Object.keys(selectedStatistics)[this.indexSelectedStatistics]]?.name;
        },
        /**
         * Sets the chosen statistic name and index from select.
         * @param {Object} evt - The click event in select.
         * @returns {void}
         */
        setChosenStatisticFromSelect (evt) {
            if (evt?.target?.value) {
                this.chosenStatisticName = evt.target.value;
                if (evt.target.value === "all") {
                    this.$emit("backToOverview");
                    return;
                }
                this.indexSelectedStatistics = evt.target.selectedIndex;
            }
        }
    }
};
</script>

<template>
    <div class="container static-name mb-4 border-1 border rounded-2 p-3">
        <div class="statistic-name d-flex flex-row justify-content-between align-items-center">
            <IconButton
                v-if="totalStatistics > 1"
                class="slider-control btn-light bg-transparent mx-3"
                :aria="$t('common:modules.statisticDashboard.button.arrowLeft')"
                icon="bi bi-chevron-left"
                :interaction="() => prevStatistic(indexSelectedStatistics, selectedStatistics)"
            />
            <div class="col col-auto statistics-info">
                <div style="min-height: 21px">
                    <span v-if="!selectAll">
                        {{ $t('common:modules.statisticDashboard.carouselStatistics', { index: indexSelectedStatistics + 1, total: totalStatistics }) }}
                    </span>
                </div>
                <span
                    class="d-flex align-items-center justify-content-center name"
                >
                    <IconButton
                        class="metadata-button flex-shrink-0 me-2"
                        :aria="$t('common:modules.layerTree.infosAndLegend')"
                        :class-array="['btn-light', 'bg-transparent', 'p-0', 'border-0']"
                        icon="bi bi-info-circle"
                        @click="openMetadata"
                    />
                    <select
                        v-if="totalStatistics > 1"
                        id="statistic-list"
                        ref="statistic-list"
                        class="form-select"
                        @change="setChosenStatisticFromSelect($event)"
                    >
                        <option
                            v-if="showAll"
                            value="all"
                            :selected="selectAll"
                        >
                            {{ $t('common:modules.statisticDashboard.allStatistics') }}
                        </option>
                        <option
                            v-for="index in totalStatistics"
                            :key="index - 1"
                            :value="selectedStatistics[Object.keys(selectedStatistics)[index - 1]]?.name"
                            :selected="chosenStatisticName === selectedStatistics[Object.keys(selectedStatistics)[index - 1]]?.name"
                        >
                            {{ selectedStatistics[Object.keys(selectedStatistics)[index - 1]]?.name }}
                        </option>
                    </select>
                    <div v-else>
                        <span>
                            {{ chosenStatisticName }}
                        </span>
                    </div>
                </span>
                <span
                    v-if="specificsTags.length"
                    class="d-flex align-items-center justify-content-center subtitle statistics-info"
                >
                    <span>{{ $t('common:modules.statisticDashboard.carouselSpecifics') }} {{ specificsTags.join(', ') }}</span>
                </span>
                <span
                    v-if="referenceSubTitle"
                    class="align-items-center justify-content-center badge"
                >
                    <span>{{ $t('common:modules.statisticDashboard.reference.active') }}</span>
                </span>
            </div>
            <IconButton
                v-if="totalStatistics > 1"
                class="slider-control btn-light bg-transparent mx-3"
                :aria="$t('common:modules.statisticDashboard.button.arrowRight')"
                icon="bi bi-chevron-right"
                :interaction="() => nextStatistic(indexSelectedStatistics, selectedStatistics)"
            />
        </div>
    </div>
</template>

<style lang="scss" scoped>
select {
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background-color: transparent;
    text-align: left;
    text-align-last: center;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    white-space: normal;
    height: auto;
    min-height: 38px;
    text-overflow: clip;
    padding-inline: 0.5rem 2rem;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
    font-family: $font_family_accent;

   option {
        font-family: $font_family_default;
        font-weight: normal;
        line-height: 1.6;
        padding-block: 0.3rem;
    }

    option:checked {
        background-color: $light_blue;
    }

    &:hover {
        border-color: $border-color;
        background-color: $white;
    }

    &:focus-visible {
        border-color: $secondary;
        outline: none;
        box-shadow: 0 0 0 0.15rem rgba($secondary, 0.2);
    }
}

.metadata-button :deep(.btn) {
    width: 1rem;
    height: 1.5rem;
    font-size: $btn-font-size;
}

.badge {
    color: white;
    background-color: $secondary;
    font-weight: normal;
}

.statistic-name {
    text-align: center;
    width: 100%;
    .col-auto {
        min-width: 0;
        flex: 1;
    }
    .name {
        font-family: $font_family_accent;
        font-size: $font_size_big;
        select {
            cursor: pointer;
        }
    }
}
.statistics-info {
    color: $dark_grey;
    font-size: $font_size_sm;
}

.statistic-name-subtitle {
    font-family: $font_family_accent;
    font-size: $font_size_sm;
    display: block;
}
</style>
