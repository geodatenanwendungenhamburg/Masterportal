
import {defineStore} from "pinia";
import {computed, onScopeDispose, ref} from "vue";
import store from "@appstore/index.js";

/**
 * Transitional Pinia store for Maps.
 *
 * Zoom, Center and Extent are managed by Pinia, while Vuex remains
 * compatible with existing modules.
 */
export const useMapsStore = defineStore("maps", () => {
    const center = ref(store.state.Maps.center),
        extent = ref(store.state.Maps.extent),
        initialCenter = ref(store.state.Maps.initialCenter),
        zoom = ref(store.state.Maps.zoom),
        mode = computed(() => store.state.Maps.mode);

    /**
     * Keeps Pinia synchronized with legacy Vuex mutations.
     */
    const unsubscribe = store.subscribe((mutation, state) => {
        if (mutation.type === "Maps/setZoom") {
            zoom.value = state.Maps.zoom;
        }
        else if (mutation.type === "Maps/setCenter") {
            center.value = state.Maps.center;
        }
        else if (mutation.type === "Maps/setExtent") {
            extent.value = state.Maps.extent;
        }
        else if (mutation.type === "Maps/setInitialCenter") {
            initialCenter.value = state.Maps.initialCenter;
        }
    });

    onScopeDispose(unsubscribe);

    /**
     * Sets the center of the 2D map view.
     * @param {Number[]} coordinates The center coordinates.
     * @returns {void}
     */
    function setCenter (coordinates) {
        const view = mapCollection.getMapView("2D");
        let first2Coords = [coordinates[0], coordinates[1]];

        if (first2Coords.some(coord => typeof coord !== "number")) {
            first2Coords = first2Coords.map(singleCoord => parseInt(singleCoord, 10));
        }

        if (Array.isArray(first2Coords) && first2Coords.length === 2) {
            updateCenter(coordinates);
            view.setCenter(coordinates);
        }
        else {
            console.warn("Center was not set. Probably there is a data type error. The format of the coordinate must be an array with two numbers.");
        }
    }

    /**
     * Updates the initial center in Pinia and keeps Vuex synchronized.
     * @param {Number[]} coordinates The initial center coordinates.
     * @returns {void}
     */
    function updateInitialCenter (coordinates) {
        initialCenter.value = coordinates;

        if (store.state.Maps.initialCenter !== coordinates) {
            store.commit("Maps/setInitialCenter", coordinates);
        }
    }

    /**
     * Updates the center in Pinia and keeps Vuex synchronized.
     * @param {Number[]} coordinates The center coordinates.
     * @returns {void}
     */
    function updateCenter (coordinates) {
        center.value = coordinates;

        if (store.state.Maps.center !== coordinates) {
            store.commit("Maps/setCenter", coordinates);
        }
    }

    /**
     * Updates the extent in Pinia and keeps Vuex synchronized.
     * @param {Number[]} newExtent The current map extent.
     * @returns {void}
     */
    function updateExtent (newExtent) {
        extent.value = newExtent;

        if (store.state.Maps.extent !== newExtent) {
            store.commit("Maps/setExtent", newExtent);
        }
    }

    /**
     * Sets the zoom level of the 2D map view.
     * @param {Number} value The zoom level.
     * @returns {void}
     */
    function setZoom (value) {
        const view = mapCollection.getMapView("2D");

        if (value <= view.getMaxZoom() && value >= view.getMinZoom()) {
            view.setZoom(value);
        }
    }

    /**
     * Updates the zoom in Pinia and keeps Vuex synchronized.
     * @param {Number} value The zoom level.
     * @returns {void}
     */
    function updateZoom (value) {
        zoom.value = value;

        if (store.state.Maps.zoom !== value) {
            store.commit("Maps/setZoom", value);
        }
    }

    /**
     * Changes the map mode using the legacy Vuex action.
     * @param {String} targetMode The target map mode.
     * @returns {Promise} The Vuex dispatch result.
     */
    function changeMapMode (targetMode) {
        return store.dispatch("Maps/changeMapMode", targetMode);
    }

    return {
        center,
        zoom,
        mode,
        setCenter,
        updateCenter,
        extent,
        updateExtent,
        setZoom,
        updateZoom,
        changeMapMode,
        initialCenter,
        updateInitialCenter
    };
});

export default useMapsStore;
