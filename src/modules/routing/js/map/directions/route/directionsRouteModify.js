import {Modify} from "ol/interaction.js";
import directionsRouteSource from "./directionsRouteSource.js";

export default new Modify({
    source: directionsRouteSource,
    filter: function (feature) {
        return feature.get("alternative") === false;
    }
});

