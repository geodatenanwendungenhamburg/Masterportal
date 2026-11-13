import {expect} from "chai";
import {getLayerIdsFromUrlParams} from "@shared/js/utils/getLayerIdsFromUrlParams.js";

describe("src/shared/js/utils/getLayerIdsFromUrlParams.js", () => {
    it("splits numeric layer id groups into unique layer ids", () => {
        const layerIds = getLayerIdsFromUrlParams({
            getUrlParamValue: key => key === "LAYERIDS" ? "20609-20610-20612,20610" : undefined
        });

        expect(layerIds).to.deep.equal(["20609", "20610", "20612"]);
    });

    it("keeps non-numeric hyphenated layer ids intact", () => {
        const layerIds = getLayerIdsFromUrlParams({
            getUrlParamValue: key => key === "LAYERIDS" ? "custom-layer" : undefined
        });

        expect(layerIds).to.deep.equal(["custom-layer"]);
    });

    it("returns no layer ids when no layer ids are provided", () => {
        const layerIds = getLayerIdsFromUrlParams({
            getUrlParamValue: () => undefined
        });

        expect(layerIds).to.deep.equal([]);
    });
});
