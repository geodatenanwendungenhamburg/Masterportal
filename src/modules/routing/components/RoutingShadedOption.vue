<script>
import {mapGetters, mapActions} from "vuex";
import RoutingDurationDisplay from "./RoutingDurationDisplay.vue";
import RoutingDistanceDisplay from "./RoutingDistanceDisplay.vue";
import IconButton from "@shared/modules/buttons/components/IconButton.vue";

/**
 * RoutingShadedOption
 * @module modules/RoutingShadedOption
 * @vue-data {String} selectedMonth - selected month.
 * @vue-data {String} selectedTime - selected time.
 * @vue-data {Array} months - Array for months.
 */
export default {
    name: "RoutingShadedOption",
    components: {
        RoutingDurationDisplay,
        RoutingDistanceDisplay,
        IconButton
    },
    data () {
        return {
            selectedMonth: "",
            selectedTime: "",
            months: [],
            times: [],
            // first element: default route, second elemend: alt route
            diagramData:
                [
                    {
                        shares: {
                            low: 0,
                            medium: 0,
                            high: 0
                        },
                        distance: 0,
                        duration: 0
                    },
                    {
                        shares: {
                            low: 0,
                            medium: 0,
                            high: 0
                        },
                        distance: 0,
                        duration: 0
                    }
                ],
            selectedRoute: 0
        };
    },
    computed: {
        ...mapGetters("Modules/Routing", ["directionsSettings"]),
        ...mapGetters("Modules/Routing/Directions", [
            "routingDirections",
            "routingDirectionsAlt",
            "alternativeRouteActive"
        ])
    },
    watch: {
        routingDirections: {
            handler () {
                if (this.routingDirections?.extras.csv && this.routingDirectionsAlt?.extras.csv) {
                    this.getDiagramData();
                }
            },
            deep: true
        },
        alternativeRouteActive: {
            handler (active) {
                this.selectedRoute = active ? 1 : 0;
            },
            deep: true
        }
    },
    beforeMount () {
        this.months = this.getTranslatedMonths().slice(4, 8);
        this.times = this.directionsSettings.shadedRoutingData.timeReferences.map(x => x + ":00");
        this.selectedMonth = this.months[0];
        this.selectedTime = this.times[0];
        this.mapToTimeReference();

        if (this.routingDirections?.extras.csv && this.routingDirectionsAlt?.extras.csv) {
            this.getDiagramData();
        }
    },
    mounted () {
        this.appendModalToBody();
    },
    beforeUnmount () {
        this.directionsSettings.shadedRoutingData.shadedTime = null;
        this.removeModalFromBody();
    },
    methods: {
        ...mapActions("Modules/Routing/Directions", ["findDirections", "switchRoutes"]),

        /**
         * Changes toggle state of directions
         * @returns {void}
         */
        changeToggleState () {
            this.directionsSettings.shadedRoutingData.toggleState = !this.directionsSettings.shadedRoutingData.toggleState;
        },

        /**
         * Gets the translated month.
         * @return {Array} The array of translated months.
         */
        getTranslatedMonths () {
            return this.$t("common:libraries.vue-datepicker-next.lang.formatLocale.months", {returnObjects: true});
        },

        /**
         * Maps selected month and time to the shaded routing time reference
         * @returns {void}
         */
        mapToTimeReference () {
            const monthReferences = this.directionsSettings.shadedRoutingData.monthReferences,
                  timeReferences = this.directionsSettings.shadedRoutingData.timeReferences,
                  monthIdx = this.months.indexOf(this.selectedMonth),
                  timeIdx = this.times.indexOf(this.selectedTime);

            this.directionsSettings.shadedRoutingData.shadedTime = `${monthReferences[monthIdx]}_${timeReferences[timeIdx]}`;
        },

        /**
         * Get diagram data (class shares, duration, distance)
         * @returns {void}
         */
        getDiagramData () {
            this.diagramData[0] = {
                shares: {low: 0, medium: 0, high: 0},
                distance: 0,
                duration: 0
            };

            this.diagramData[1] = {
                shares: {low: 0, medium: 0, high: 0},
                distance: 0,
                duration: 0
            };

            const summaries = [
                this.routingDirections.extras.csv.summary,
                this.routingDirectionsAlt.extras.csv.summary
            ];

            if (this.alternativeRouteActive) {
                summaries.reverse();
            }

            for (const [idx, summary] of summaries.entries()) {
                const raw = {low: 0, medium: 0, high: 0};

                for (const entry of summary) {
                    if (entry.value < 34) {
                        raw.high += entry.amount;
                    }
                    else if (entry.value < 67) {
                        raw.medium += entry.amount;
                    }
                    else {
                        raw.low += entry.amount;
                    }
                }

                this.diagramData[idx].shares = this.calculateRoundedShares(raw);

                const route =
                    (idx === 0) === this.alternativeRouteActive
                        ? this.routingDirectionsAlt
                        : this.routingDirections;

                this.diagramData[idx].distance = route.distance;
                this.diagramData[idx].duration = route.duration;
            }
        },

        /**
         * Calculate the rounded shares
         * @param {Object} raw data
         * @returns {Object} rounded data
         */
        calculateRoundedShares (raw) {
            const total = raw.low + raw.medium + raw.high;

            if (total === 0) {
                return {low: 0, medium: 0, high: 0};
            }

            const percent = {
                low: (raw.low / total) * 100,
                medium: (raw.medium / total) * 100,
                high: (raw.high / total) * 100
            };

            const rounded = {
                low: Math.floor(percent.low),
                medium: Math.floor(percent.medium),
                high: Math.floor(percent.high)
            };

            let diff = 100 - (rounded.low + rounded.medium + rounded.high);

            const remainder = [
                {key: "low", value: percent.low - rounded.low},
                {key: "medium", value: percent.medium - rounded.medium},
                {key: "high", value: percent.high - rounded.high}
            ].sort((a, b) => b.value - a.value);

            let i = 0;

            while (diff > 0) {
                rounded[remainder[i % 3].key]++;
                diff--;
                i++;
            }

            return rounded;
        },

        /**
         * Appends modal to body in order to place modal correctly
         * @returns {void}
         */
        appendModalToBody () {
            const modal = this.$refs["ref-shaded-routing-help-modal"];

            if (modal) {
                document.body.appendChild(modal);
            }
        },

        /**
         * Removes modal from body
         * @returns {void}
         */
        removeModalFromBody () {
            const modal = this.$refs["ref-shaded-routing-help-modal"];

            if (modal) {
                document.body.removeChild(modal);
            }
        }
    }
};
</script>

<template>
    <div>
        <hr>
        <div class="d-flex justify-content-between align-items-center">
            <div
                class="form-check form-switch"
            >
                <input
                    id="shaded-routing-toggle"
                    class="form-check-input"
                    type="checkbox"
                    role="switch"
                    aria-checked="toggleState"
                    :checked="directionsSettings.shadedRoutingData.toggleState"
                    @change="changeToggleState();findDirections()"
                >
                <label
                    class="form-check-label"
                    for="shaded-routing-toggle"
                ><b>{{ $t('common:modules.routing.shadedRouting.title') }}</b></label>
            </div>
            <div v-if="directionsSettings.shadedRoutingData.toggleState">
                <IconButton
                    id="shaded-routing-help-btn"
                    :aria="$t('common:modules.routing.shadedRouting.modal.title')"
                    :class-array="['btn-light']"
                    :icon="'bi-question-circle'"
                    data-bs-toggle="modal"
                    data-bs-target="#shaded-routing-help-modal"
                />
            </div>
        </div>
        <div v-if="directionsSettings.shadedRoutingData.toggleState">
            <div class="row shaded-routing-input">
                <div class="col-sm-6">
                    <div class="input-group">
                        <label
                            class="input-group-text"
                            for="shaded-data-month"
                        ><i class="bi bi-calendar-date" /></label>
                        <select
                            id="shaded-data-month"
                            v-model="selectedMonth"
                            class="form-control"
                            @change="mapToTimeReference();findDirections()"
                        >
                            <option
                                v-for="month in months"
                                :key="month"
                            >
                                {{ month }}
                            </option>
                        </select>
                    </div>
                </div>

                <div class="col-sm-6">
                    <div class="input-group">
                        <label
                            class="input-group-text"
                            for="shaded-data-time"
                        ><i class="bi bi-clock" /></label>
                        <select
                            id="shaded-data-time"
                            v-model="selectedTime"
                            class="form-control"
                            @change="mapToTimeReference();findDirections()"
                        >
                            <option
                                v-for="time in times"
                                :key="time"
                            >
                                {{ time }}
                            </option>
                        </select>
                    </div>
                </div>
            </div>
            <div
                v-if="routingDirections"
                class="shaded-routing-results"
            >
                <div class="shaded-routing-legend">
                    <div class="shaded-routing-title">
                        {{ $t('common:modules.routing.shadedRouting.legend.title') }}
                    </div>
                    <div class="shaded-routing-legend-container">
                        <span
                            class="shaded-routing-legend-class shaded-low px-3"
                        />
                        <span
                            class="shaded-routing-legend-class-text"
                        >
                            {{ $t('common:modules.routing.shadedRouting.legend.highShadow') }}
                        </span>
                    </div>
                    <div class="shaded-routing-legend-container">
                        <span
                            class="shaded-routing-legend-class shaded-medium px-3"
                        />
                        <span
                            class="shaded-routing-legend-class-text"
                        >
                            {{ $t('common:modules.routing.shadedRouting.legend.mediumShadow') }}
                        </span>
                    </div>
                    <div class="shaded-routing-legend-container">
                        <span
                            class="shaded-routing-legend-class shaded-high px-3"
                        />
                        <span
                            class="shaded-routing-legend-class-text"
                        >
                            {{ $t('common:modules.routing.shadedRouting.legend.lowShadow') }}
                        </span>
                    </div>
                </div>
                <div class="shaded-routing-shares">
                    <div class="shaded-routing-title">
                        {{ $t('common:modules.routing.shadedRouting.shares.title') }}
                    </div>
                    <div
                        v-for="(item, idx) in diagramData"
                        :key="idx"
                    >
                        <div class="shaded-routing-share-diagram-label d-flex justify-content-between">
                            <span>
                                {{ idx === 0 ? $t('common:modules.routing.shadedRouting.shares.shadedRoute') : $t('common:modules.routing.shadedRouting.shares.fastestRoute') }}
                            </span>
                            <span>
                                <span class="px-2 fw-lighter">
                                    <RoutingDurationDisplay :duration="diagramData[idx].duration" />
                                </span>
                                <span class="fw-lighter">
                                    <RoutingDistanceDisplay :distance="diagramData[idx].distance" />
                                </span>
                            </span>
                        </div>
                        <div class="shaded-routing-share-diagram">
                            <div
                                class="progress"
                            >
                                <div
                                    class="progress-bar shaded-progress-bar shaded-high"
                                    :class="`shaded-progress-width-${item.shares.high}`"
                                    role="progressbar"
                                    :aria-valuenow="item.shares.high"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                >
                                    {{ item.shares.high }}%
                                </div>
                                <div
                                    class="progress-bar shaded-progress-bar shaded-medium"
                                    :class="`shaded-progress-width-${item.shares.medium}`"
                                    role="progressbar"
                                    :aria-valuenow="item.shares.medium"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                >
                                    {{ item.shares.medium }}%
                                </div>
                                <div
                                    class="progress-bar shaded-progress-bar shaded-low"
                                    :class="`shaded-progress-width-${item.shares.low}`"
                                    role="progressbar"
                                    :aria-valuenow="item.shares.low"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                >
                                    {{ item.shares.low }}%
                                </div>
                            </div>
                            <div class="shaded-routing-radio">
                                <input
                                    :id="`shaded-routing-radio-${idx}`"
                                    v-model="selectedRoute"
                                    class="form-check-input"
                                    type="radio"
                                    name="shaded-routing-radio"
                                    :value="idx"
                                    @change="switchRoutes()"
                                >
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div
            id="shaded-routing-help-modal"
            ref="ref-shaded-routing-help-modal"
            class="modal"
            tabindex="-1"
            aria-labelledby="shaded-routing-help-modal-label"
            aria-hidden="true"
        >
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h1
                            id="shaded-routing-help-modal-label"
                            class="modal-title fs-5"
                        >
                            {{ $t('common:modules.routing.shadedRouting.modal.title') }}
                        </h1>
                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close"
                        />
                    </div>
                    <div class="modal-body">
                        <div>
                            <p class="shaded-routing-hint">
                                {{ $t('common:modules.routing.shadedRouting.modal.restrictions.notice') }}
                            </p>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.introduction') }}
                            </p>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.description') }}
                            </p>
                            <b>
                                <p>
                                    {{ $t('common:modules.routing.shadedRouting.modal.classification.header') }}
                                </p>
                            </b>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.classification.introduction') }}
                            </p>
                            <ul>
                                <li
                                    v-for="(item, idx) in $t('common:modules.routing.shadedRouting.modal.classification.classes', { returnObjects: true })"
                                    :key="idx"
                                >
                                    <p class="shaded-routing-modal-paragraph">
                                        {{ item }}
                                    </p>
                                </li>
                            </ul>
                            <b>
                                <p>
                                    {{ $t('common:modules.routing.shadedRouting.modal.restrictions.header') }}
                                </p>
                            </b>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.restrictions.introduction') }}
                            </p>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.restrictions.bufferZone') }}
                            </p>
                            <p class="shaded-routing-modal-paragraph">
                                {{ $t('common:modules.routing.shadedRouting.modal.researchLink.introduction') }}
                                <a
                                    :href="$t('common:modules.routing.shadedRouting.modal.researchLink.link')"
                                    target="_blank"
                                >
                                    {{ $t('common:modules.routing.shadedRouting.modal.researchLink.publicationTitle') }}
                                </a>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.shaded-routing-input {
    margin-top: 15px;
    margin-bottom: 15px;
}

.shaded-routing-hint {
    font-size: 0.85rem;
    font-style: italic;
    font-weight: bolder;
}

.shaded-routing-legend-container:last-child  {
    margin-bottom: 15px;
}

.shaded-routing-legend-class {
    height: 20px;
    width: 50px;
    text-align: center;
    opacity: 0.8;
}

.shaded-routing-legend-class-text {
    margin-left: 30px;
}

.shaded-routing-title {
    margin-bottom: 15px;
    font-weight: bold;
}

.shaded-low {
    background-color: #EB5757;
}

.shaded-medium {
    background-color: #F2C94C;
}

.shaded-high {
    background-color: #2D9CDB;
}

.shaded-routing-share-diagram-label {
    width: 90%;
}

.shaded-routing-share-diagram {
    display: flex;
    align-items: center;
    width: 100%;
    margin-bottom: 15px;
}

.progress {
    flex: 0 0 90%;
    height: 30px;
}

.shaded-routing-radio {
    flex: 0 0 10%;
    display: flex;
    justify-content: center;
    align-items: center;
}

.shaded-routing-modal-paragraph {
    text-align: justify;
    hyphens: auto;
}

@for $i from 0 through 100 {
    .shaded-progress-width-#{$i} {
        width: #{$i}#{"%"};
    }
}
</style>
