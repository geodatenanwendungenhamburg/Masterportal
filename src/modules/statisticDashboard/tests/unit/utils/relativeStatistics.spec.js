import {expect} from "chai";
import RelativeStatistics from "@modules/statisticDashboard/js/relativeStatistics.js";

describe("src/modules/statisticDashboard/js/relativeStatistics.js", () => {
    describe("isRelativeStatisticKey", () => {
        const statisticsAttributes = {
            arbeitslosenquote_frauen: {name: "Arbeitslosenquote Frauen in %", isRelative: true},
            beschaeftigte_frauen_prozent_aller_beschaeftigten: {name: "Beschäftigte Frauen in %", isRelative: false},
            einwohner_insgesamt: {name: "Einwohner Insgesamt"}
        };

        it("should return true if isRelative is true", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("arbeitslosenquote_frauen", statisticsAttributes)).to.be.true;
        });
        it("should return false if isRelative is false, even if the key contains 'prozent'", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("beschaeftigte_frauen_prozent_aller_beschaeftigten", statisticsAttributes)).to.be.false;
        });
        it("should return false if isRelative is not set", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("einwohner_insgesamt", statisticsAttributes)).to.be.false;
        });
        it("should return false if the key is not configured", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("unknown_prozent", statisticsAttributes)).to.be.false;
        });
        it("should return false for invalid input", () => {
            expect(RelativeStatistics.isRelativeStatisticKey(undefined, statisticsAttributes)).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey("arbeitslosenquote_frauen", undefined)).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey("arbeitslosenquote_frauen", null)).to.be.false;
        });
    });
});
