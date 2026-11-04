import {expect} from "chai";
import RelativeStatistics from "@modules/statisticDashboard/js/relativeStatistics.js";

describe("src/modules/statisticDashboard/js/relativeStatistics.js", () => {
    describe("isRelativeStatisticKey", () => {
        it("should return true if the key contains _prozent_ in the middle", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("beschaeftigte_frauen_prozent_aller_beschaeftigten")).to.be.true;
            expect(RelativeStatistics.isRelativeStatisticKey("einwohner_maennlich_prozent_aller_einwohner")).to.be.true;
        });
        it("should return true if the key ends with _prozent", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("beschaeftigungsquote_frauen_prozent")).to.be.true;
        });
        it("should return false for absolute keys", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("beschaeftigte_frauen")).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey("einwohner_weiblich")).to.be.false;
        });
        it("should return false if prozent is only part of a longer word", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("anteil_prozentsatz")).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey("prozent_anteil")).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey("prozentual_x")).to.be.false;
        });
        it("should return false if the key is not a string", () => {
            expect(RelativeStatistics.isRelativeStatisticKey(undefined)).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey(null)).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey(5)).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey({})).to.be.false;
            expect(RelativeStatistics.isRelativeStatisticKey(["a_prozent_b"])).to.be.false;
        });
        it("should return false for an empty string", () => {
            expect(RelativeStatistics.isRelativeStatisticKey("")).to.be.false;
        });
    });
});
