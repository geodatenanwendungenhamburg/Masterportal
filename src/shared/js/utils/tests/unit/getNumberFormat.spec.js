import {expect} from "chai";
import getNumberFormat from "@shared/js/utils/getNumberFormat.js";

describe("src/shared/js/utils/getNumberFormat.js", () => {
    it("should format numbers in the given language with the given options", () => {
        expect(getNumberFormat("de", {maximumFractionDigits: 1}).format(1234.56)).to.equal("1.234,6");
        expect(getNumberFormat("en", {maximumFractionDigits: 1}).format(1234.56)).to.equal("1,234.6");
    });
    it("should return the same format for the same language and options", () => {
        expect(getNumberFormat("de", {maximumFractionDigits: 2})).to.equal(getNumberFormat("de", {maximumFractionDigits: 2}));
        expect(getNumberFormat("de", {maximumFractionDigits: 2})).to.not.equal(getNumberFormat("de", {maximumFractionDigits: 3}));
        expect(getNumberFormat("de")).to.not.equal(getNumberFormat("en"));
    });
    it("should return a format without language and options", () => {
        expect(getNumberFormat()).to.be.instanceOf(Intl.NumberFormat);
        expect(getNumberFormat(undefined, {})).to.equal(getNumberFormat());
    });
});
