import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import getFeature from "@shared/js/api/wfs/getFeature.js";
import {WFS} from "ol/format.js";
import isObject from "@shared/js/utils/isObject.js";
import {describeFeatureType, getFeatureDescription} from "@shared/js/api/wfs/describeFeatureType.js";
import getOAFFeature from "@shared/js/api/oaf/getOAFFeature.js";

/**
 * Gets the unique values for the given attributes.
 * @param {String} layerId The layer id.
 * @param {String[]} attributesToFilter The attributes to filter.
 * @returns {Object} an object with following structure {attrName: uniqueListObject, attrName1: uniqueListObject}.
 */
async function getUniqueValues (layerId, attributesToFilter) {
    const rawLayer = rawLayerList.getLayerWhere({id: layerId});
    let response = null,
        features = null,
        attributesWithType = null;

    if (rawLayer === null) {
        return {};
    }
    if (rawLayer?.typ === "OAF") {
        response = await getOAFFeature.getUniqueValuesByScheme(rawLayer?.url, rawLayer?.collection, attributesToFilter);
        return response;
    }
    [response, attributesWithType] = await Promise.all([
        this.fetchAllDataForWFS(rawLayer?.url, rawLayer?.featureType, attributesToFilter.join(",")),
        this.getAttributesWithType(rawLayer?.url, attributesToFilter, rawLayer?.featureType)
    ]);
    features = new WFS().readFeatures(response);

    return this.getUniqueValuesFromFeatures(features, attributesWithType);
}

/**
 * Gets the attributes with the matching type.
 * @param {String} url The base url.
 * @param {String[]} attrNames The attribute names.
 * @param {String} featureType The feature type.
 * @returns {Object[]} the attributes with type. Following structure [{name: attrName, type: attrType}].
 */
async function getAttributesWithType (url, attrNames, featureType) {
    if (typeof url !== "string" || !Array.isArray(attrNames)) {
        return [];
    }

    const json = await describeFeatureType(url),
        descriptions = getFeatureDescription(json, featureType),
        attributesWithType = !Array.isArray(descriptions) ? [] : descriptions.filter(description => attrNames.includes(description.name));

    return attributesWithType;
}

/**
 * Fetches the unique values for given attributes to filter.
 * @param {String} url The base url.
 * @param {String} featureType The feature type.
 * @param {String} propertyNames The property names. Comma seperated list as String.
 * @returns {Promise} the get feature response.
 */
async function fetchAllDataForWFS (url, featureType, propertyNames) {
    const payload = {
        version: "1.1.0",
        featureType,
        propertyNames
    };

    return getFeature.getFeatureGET(url, payload, error => {
        console.error(error);
    });
}

/**
 * Gets the unique values of the features.
 * @param {Object} features The features.
 * @param {Object[]} attributes The attribute names. @see getAttributesWithType The result of this function.
 * @returns {Object} an object with unique values for each attrName.
 */
function getUniqueValuesFromFeatures (features, attributes) {
    if (!Array.isArray(features) || !Array.isArray(attributes)) {
        return {};
    }

    const result = {};

    features.forEach(feature => {
        const properties = feature.getProperties();

        attributes.forEach(attribute => {
            const property = properties[attribute.name];

            if (typeof property === "undefined") {
                return;
            }
            if (!isObject(result[attribute.name])) {
                result[attribute.name] = {};
            }
            result[attribute.name][property] = true;
        });
    });

    return result;
}

/**
 * Gets the OAF features.
 * @param {String} baseUrl The base url.
 * @param {String} collection The collection.
 * @param {String[]} propertyNames The property names to narrow the request.
 * @param {String} featureProjection The projection to use for displaying the features on the map.
 * @param {String} crs The crs for the requested geometry.
 * @param {String} dataProjection The projection code of data.
 * @param {ol/format/Filter} filter The filter to use.
 * @param {String} filterCrs The filter crs.
 * @param {Number} [limit=400] The limit per request.
 * @returns {ol/Feature[]} An array of openlayer features.
 */
async function getOAFFeatures (baseUrl, collection, propertyNames, featureProjection, crs, dataProjection, filter, filterCrs, signal) {
    let features = [];

    features = await getOAFFeature.getOAFFeatureGet(baseUrl, collection, {signal, filter, filterCrs, crs, propertyNames});

    return getOAFFeature.readAllOAFToGeoJSON(features, {featureProjection, dataProjection});
}

/**
 * Gets the descriptions of the statistics from the schemas of the OAF collections of the given layers.
 * Layers which are not OAF or whose schema cannot be loaded are skipped.
 * @param {String[]} layerIds The layer ids of the level.
 * @returns {Promise<Object>} An object with the statistic key as key and its description as value. Empty if layerIds is not an array.
 */
async function getStatisticDescriptions (layerIds) {
    if (!Array.isArray(layerIds)) {
        return {};
    }

    const results = await Promise.all(layerIds.map(async id => {
        const rawLayer = rawLayerList.getLayerWhere({id});

        if (rawLayer?.typ !== "OAF") {
            return {};
        }
        try {
            const schema = await getOAFFeature.getCollectionSchema(rawLayer.url, rawLayer.collection);

            return this.getDescriptionsFromSchema(schema);
        }
        catch (error) {
            console.warn(`The schema of the collection ${rawLayer.collection} could not be loaded.`, error);
            return {};
        }
    }));

    return Object.assign({}, ...results);
}

/**
 * Gets the descriptions of the properties of the given schema.
 * @param {Object} schema The json schema of an OAF collection.
 * @returns {Object} An object with the property name as key and its description as value. Properties without description are skipped.
 */
function getDescriptionsFromSchema (schema) {
    if (!isObject(schema?.properties)) {
        return {};
    }

    const descriptions = {};

    Object.entries(schema.properties).forEach(([key, property]) => {
        if (typeof property?.description === "string" && property.description !== "") {
            descriptions[key] = property.description;
        }
    });

    return descriptions;
}

export default {
    getUniqueValues,
    getAttributesWithType,
    fetchAllDataForWFS,
    getUniqueValuesFromFeatures,
    getOAFFeatures,
    getStatisticDescriptions,
    getDescriptionsFromSchema
};
