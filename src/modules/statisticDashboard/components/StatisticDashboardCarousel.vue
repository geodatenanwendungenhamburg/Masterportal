<script>
import FlatButton from "@shared/modules/buttons/components/FlatButton.vue";
import IconButton from "@shared/modules/buttons/components/IconButton.vue";
import isObject from "@shared/js/utils/isObject.js";
import {mapState, mapWritableState} from "pinia";
import {openSecuredPopup} from "@shared/js/utils/openSecuredPopup.js";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";

export default {
    name: "StatisticDashboardCarousel",
    components: {
        FlatButton,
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
            indexSelectedStatistics: 0,
            showDescription: false,
            descriptionExpanded: false,
            maxDescriptionLength: 300
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "selectedDatesValues",
            "selectedLevel",
            "selectedReferenceData",
            "selectedRegionsValues",
            "selectedSpecificsTags",
            "selectedStatistics",
            "statisticDescriptions"
        ]),
        ...mapWritableState(useStatisticDashboardStore, ["chosenStatisticName"]),

        /**
         * Gets the specifics tags for the current statistic.
         * @returns {String[]} An array of specifics tags.
         */
        specificsTags () {
            const statisticKey = Object.keys(this.selectedStatistics)[this.indexSelectedStatistics],
                  currentStatistic = this.selectedStatistics[statisticKey],
                  tags = this.selectedSpecificsTags?.[currentStatistic?.key],
                  sortedTags = [];

            if (!isObject(currentStatistic?.specifics) || !Array.isArray(tags)) {
                return [];
            }

            Object.keys(currentStatistic.specifics).forEach(key => {
                if (tags.includes(key)) {
                    sortedTags.push(key);
                }
            });

            if (!Array.isArray(sortedTags)) {
                return [];
            }

            return sortedTags;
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
        },

        /**
         * Gets the description of the chosen statistic, loaded from the schema of the collection.
         * @returns {String} The description or an empty string if there is none.
         */
        description () {
            const statisticKey = Object.values(this.selectedStatistics).find(statistic => statistic.name === this.chosenStatisticName)?.key,
                  description = this.statisticDescriptions?.[statisticKey];

            return typeof description === "string" ? description : "";
        },

        /**
         * Checks if the description is longer than the maximum length and has to be shortened.
         * @returns {Boolean} true if the description is too long.
         */
        isDescriptionTruncated () {
            return this.description.length > this.maxDescriptionLength;
        },

        /**
         * Gets the description to display. A long description is shortened at a word boundary and ends with an ellipsis unless it is expanded.
         * @returns {String} The description to display.
         */
        displayedDescription () {
            if (!this.isDescriptionTruncated || this.descriptionExpanded) {
                return this.description;
            }
            const shortened = this.description.slice(0, this.maxDescriptionLength),
                  lastSpace = shortened.lastIndexOf(" ");

            return `${lastSpace > 0 ? shortened.slice(0, lastSpace) : shortened}…`;
        },

        /**
         * Checks if there is any information to show in the description popover.
         * @returns {Boolean} true if a description or a metadata link exists.
         */
        hasInfo () {
            return this.description !== "" || this.metadataLink !== "";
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
                this.descriptionExpanded = false;
            },
            immediate: true
        },

        /**
         * Registers the document listeners while the description popover is open and removes them when it is closed.
         * @param {Boolean} isOpen True if the description popover is open.
         * @returns {void}
         */
        showDescription (isOpen) {
            if (isOpen) {
                this.addDocumentListeners();
            }
            else {
                this.removeDocumentListeners();
            }
        }
    },
    unmounted () {
        this.removeDocumentListeners();
    },
    methods: {
        /**
         * Adds the listeners to close the description popover on a click outside or on escape.
         * @returns {void}
         */
        addDocumentListeners () {
            document.addEventListener("click", this.handleOutsideClick);
            document.addEventListener("keydown", this.handleEscape);
        },

        /**
         * Removes the listeners to close the description popover.
         * @returns {void}
         */
        removeDocumentListeners () {
            document.removeEventListener("click", this.handleOutsideClick);
            document.removeEventListener("keydown", this.handleEscape);
        },

        /**
         * Closes the description popover on escape and sets the focus back to the info button.
         * @param {KeyboardEvent} event The keydown event.
         * @returns {void}
         */
        handleEscape (event) {
            if (this.showDescription && event?.key === "Escape") {
                this.closeDescription(true);
            }
        },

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
         * Toggles the description popover.
         * @returns {void}
         */
        toggleDescription () {
            this.showDescription = !this.showDescription;
            if (this.showDescription) {
                this.$nextTick(() => {
                    this.$refs.descriptionClose?.focus();
                });
            }
        },

        /**
         * Closes the description popover and optionally sets the focus back to the info button.
         * @param {Boolean} [restoreFocus=false] true to focus the info button after closing.
         * @returns {void}
         */
        closeDescription (restoreFocus = false) {
            if (!this.showDescription) {
                return;
            }
            this.showDescription = false;
            this.descriptionExpanded = false;
            if (restoreFocus) {
                this.$refs.descriptionButton?.focus();
            }
        },

        /**
         * Closes the description popover if the user clicks outside of it.
         * @param {Event} event The click event.
         * @returns {void}
         */
        handleOutsideClick (event) {
            if (this.showDescription && !this.$refs.descriptionWrapper?.contains(event?.target)) {
                this.closeDescription();
            }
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
            <div
                v-if="hasInfo"
                ref="descriptionWrapper"
                class="description-wrapper position-relative"
            >
                <IconButton
                    id="statistic-description-button"
                    ref="descriptionButton"
                    :disabled="selectAll"
                    :aria="$t('common:modules.statisticDashboard.statisticDescription.button')"
                    :class-array="[showDescription ? 'btn-secondary' : 'btn-light']"
                    icon="bi bi-info-circle"
                    @click="toggleDescription"
                />
                <div
                    v-if="showDescription"
                    id="statistic-description-popover"
                    class="description-popover shadow rounded-2 p-3 text-start"
                    role="dialog"
                    :aria-label="$t('common:modules.statisticDashboard.statisticDescription.button')"
                >
                    <IconButton
                        ref="descriptionClose"
                        class="description-close"
                        :aria="$t('common:modules.statisticDashboard.statisticDescription.close')"
                        :class-array="['btn-light', 'bg-transparent', 'border-0']"
                        icon="bi bi-x-lg"
                        @click="closeDescription(true)"
                    />
                    <p
                        v-if="description"
                        class="description-text mb-2 pe-3"
                    >
                        {{ displayedDescription }}
                    </p>
                    <FlatButton
                        v-if="isDescriptionTruncated"
                        id="statistic-description-toggle"
                        customclass="description-link"
                        :aria-expanded="descriptionExpanded ? 'true' : 'false'"
                        :text="descriptionExpanded ? 'common:modules.statisticDashboard.statisticDescription.showLess' : 'common:modules.statisticDashboard.statisticDescription.showMore'"
                        :interaction="() => descriptionExpanded = !descriptionExpanded"
                    />
                    <FlatButton
                        v-if="metadataLink"
                        id="statistic-description-metadata"
                        customclass="description-link"
                        icon="bi bi-box-arrow-up-right"
                        text="common:modules.statisticDashboard.statisticDescription.showMetadata"
                        :interaction="openMetadata"
                    />
                </div>
            </div>
            <div class="col col-auto statistics-info">
                <div style="min-height: 21px">
                    <span v-if="!selectAll">
                        {{ $t('common:modules.statisticDashboard.carouselStatistics', { index: indexSelectedStatistics + 1, total: totalStatistics }) }}
                    </span>
                </div>
                <span
                    class="d-flex align-items-center justify-content-center name"
                >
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

.description-popover {
    position: absolute;
    top: calc(100% + 0.6rem);
    left: 0;
    z-index: 1025;
    width: 22rem;
    max-width: 80vw;
    background-color: $white;
    border: 1px solid $light_grey;
    .description-close {
        position: absolute;
        top: 0.25rem;
        right: 0.25rem;
        :deep(.btn) {
            width: 1.75rem;
            height: 1.75rem;
            font-size: 0.875rem;
        }
    }
    .description-text {
        white-space: pre-line;
        max-height: 50vh;
        overflow-y: auto;
    }
    .description-link {
        min-height: auto;
        margin-bottom: 0.5rem;
        padding: 0;
        background: transparent;
        border: none;
        color: $secondary;
        font-size: $font_size_sm;
        &:hover, &:focus {
            background: transparent;
            color: $secondary;
            text-decoration: underline;
        }
        :deep(i) {
            font-size: inherit;
            top: 0;
            padding-right: 0.25rem;
        }
        :deep(.btn-texts) {
            margin-left: 0;
        }
    }
}

.badge {
    color: white;
    background-color: $secondary;
    font-weight: normal;
    font-size: 0.875rem;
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
