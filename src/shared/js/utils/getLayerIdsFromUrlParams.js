/**
 * Collects the layer ids given by the url params LAYERS, LAYERIDS, MAP/LAYERIDS, MDID and MAP/MDID from the store.
 * @param {Object} getters the getters of a vue context
 * @param {Function} getters.getUrlParamValue the function that gets a specific query parameter from the store
 * @param {Function} getters.allLayerConfigs  the function that returns all layers of layerConfig from the store
 * @returns {String[]} The unique layer ids.
 */
export function getLayerIdsFromUrlParams ({
    getUrlParamValue,
    allLayerConfigs
}) {
    const layerIds = new Set();

    if (getUrlParamValue("LAYERS")) {
        try {
            JSON.parse(getUrlParamValue("LAYERS")).forEach(layer => {
                if (layer?.id === undefined) {
                    return;
                }

                addLayerIdsToSet(layerIds, String(layer.id));
            });
        }
        catch (error) {
            console.warn("Failed to parse LAYERS param for tracking: ", error);
        }
    }

    (getUrlParamValue("LAYERIDS") || getUrlParamValue("MAP/LAYERIDS"))?.split(",").forEach(id => {
        if (!id) {
            return;
        }

        addLayerIdsToSet(layerIds, id);
    });

    const metadataIds = (getUrlParamValue("MDID") || getUrlParamValue("MAP/MDID"))?.split(",");

    if (metadataIds) {
        allLayerConfigs?.forEach(layerConfig => {
            if (layerConfig?.datasets?.some(dataset => metadataIds.includes(dataset.md_id))) {
                addLayerIdsToSet(layerIds, layerConfig.id);
            }
        });
    }

    return [...layerIds];
}

/**
 * Adds layerIds to the layerId-set. In case of a group each layerId is added separately.
 * @param {Set<String>} layerIds the set to which the layerIds are added to
 * @param {string} idOrGroup the layerId or group of layerIds to be added to the set
 */
function addLayerIdsToSet (layerIds, idOrGroup) {
    if ((/^\d+(?:-\d+)+$/).test(idOrGroup)) {
        idOrGroup.split("-").forEach(layerId => {
            layerIds.add(layerId);
        });
    }
    else {
        layerIds.add(idOrGroup);
    }
}
