import {Stroke, Style} from "ol/style.js";
import stateRouting from "@modules/routing/store/stateRouting.js";
import {LineString} from "ol/geom.js";

/**
 * Creates Direction Route Style Function
 * @param {ol/Feature} feature for the current style
 * @returns {ol/Style} style function
 */
function createDirectionsRouteStyle (feature) {
    const styleSetting = stateRouting.directionsSettings.styleRoute ? stateRouting.directionsSettings.styleRoute : stateRouting.Directions.settings.styleRoute,
        isAlternative = feature.get("alternative"),
        isHighlight = feature.get("isHighlight");

    if (isHighlight) {
        return new Style({
            stroke: new Stroke({
                color: [...styleSetting.partHighlightColor],
                width: styleSetting.partHighlightWidth
            }),
            zIndex: 3
        });
    }

    if (isAlternative) {
        return [
            new Style({
                stroke: new Stroke({
                    color: [...styleSetting.highlightColor],
                    width: styleSetting.highlightWidth
                }),
                zIndex: 1
            }),
            new Style({
                stroke: new Stroke({
                    color: [...styleSetting.fillColorAlt],
                    width: styleSetting.widthAlt
                }),
                zIndex: 1
            })
        ];
    }

    if (stateRouting.directionsSettings.shadedRoutingData.toggleState && stateRouting.directionsSettings.speedProfile === "FOOT") {
        return createShadedRoutingStyle(feature, styleSetting);
    }

    return [
        new Style({
            stroke: new Stroke({
                color: [...styleSetting.highlightColor],
                width: styleSetting.highlightWidth
            })
        }),
        new Style({
            stroke: new Stroke({
                color: [...styleSetting.fillColor],
                width: styleSetting.width
            })
        })
    ];
}

/**
 * Creates a shaded routing style based on the feature's data.
 * Colors each line segment according to its associated value and adds a highlight style.
 * @param {Feature} feature - Feature containing the routing geometry and CSV data.
 * @param {Object} styleSetting - Style configuration.
 * @returns {Array<ol.Style>} Array of generated styles.
 */
function createShadedRoutingStyle (feature, styleSetting) {
    const geometry = feature.getGeometry(),
        csv = feature.get("csv"),
        style = [];

    if (!csv?.length || geometry.getCoordinates().length < 2) {
        return [];
    }

    let currentIdxExtra = 0,
        currentIdxLineString = 0,
        currentStyleArray = csv[0];

    geometry.forEachSegment((start, end) => {
        if (!currentStyleArray) {
            return;
        }

        let color;

        if (currentStyleArray[2] <= 34) {
            color = "#2D9CDB";
        }
        else if (currentStyleArray[2] <= 67) {
            color = "#F2C94C";
        }
        else {
            color = "#EB5757";
        }

        style.push(new Style({
            geometry: new LineString([start, end]),
            stroke: new Stroke({
                color,
                width: styleSetting.width
            }),
            zIndex: 2
        }));
        currentIdxLineString++;
        if (currentStyleArray[1] === currentIdxLineString) {
            currentIdxExtra++;
            currentStyleArray = csv[currentIdxExtra];
        }
    });

    style.push(new Style({
        stroke: new Stroke({
            color: [...styleSetting.highlightColor],
            width: styleSetting.highlightWidth
        })
    }));
    return style;
}

export default {createDirectionsRouteStyle};
