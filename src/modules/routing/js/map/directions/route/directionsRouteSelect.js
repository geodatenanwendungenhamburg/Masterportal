import {Select} from "ol/interaction.js";
import directionsRouteLayer from "./directionsRouteLayer.js";

export default new Select({
    layers: [directionsRouteLayer],
    style: null,
    filter: function (feature) {
        return feature.get("alternative") === true;
    }
});
