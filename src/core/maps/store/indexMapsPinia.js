
import {defineStore} from "pinia";
import {computed, onScopeDispose, ref} from "vue";
import store from "@appstore/index.js";

/**
 * Transitional Pinia store for Maps.
 *
 * Zoom is managed by Pinia, while Vuex remains
 * compatible with existing modules.
 */
export const useMapsStore = defineStore("maps", () => {
    const center = computed(() => store.state.Maps.center),
        zoom = ref(store.state.Maps.zoom),
        mode = computed(() => store.state.Maps.mode);

    /**
     * Keeps Pinia synchronized with legacy Vuex mutations.
     */
    const unsubscribe = store.subscribe((mutation, state) => {
        if (mutation.type === "Maps/setZoom") {
            zoom.value = state.Maps.zoom;
        }
    });

    onScopeDispose(unsubscribe);

    /**
     *
     */
    function setCenter (coordinates) {
        return store.dispatch("Maps/setCenter", coordinates);
    }

    /**
     *
     */
    function setZoom (value) {
        const view = mapCollection.getMapView("2D");

        if (value <= view.getMaxZoom() && value >= view.getMinZoom()) {
            view.setZoom(value);
        }
    }

    /**
     *
     */
    function updateZoom (value) {
        zoom.value = value;

        if (store.state.Maps.zoom !== value) {
            store.commit("Maps/setZoom", value);
        }
    }

    /**
     *
     */
    function changeMapMode (targetMode) {
        return store.dispatch("Maps/changeMapMode", targetMode);
    }

    return {
        center,
        zoom,
        mode,
        setCenter,
        setZoom,
        updateZoom,
        changeMapMode
    };
});

export default useMapsStore;
