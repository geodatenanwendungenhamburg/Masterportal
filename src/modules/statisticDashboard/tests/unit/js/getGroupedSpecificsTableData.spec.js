import {expect} from "chai";
import getGroupedSpecificsTableData from "@modules/statisticDashboard/js/getGroupedSpecificsTableData.js";

describe("src/modules/statisticDashboard/js/getGroupedSpecificsTableData.js", () => {
    const dataByStatistic = {
        "Einwohner weiblich": {
            "Lübeck": {"2018": 100, "2019": 110},
            "Stormarn": {"2018": 200, "2019": "-"}
        },
        "Einwohner männlich": {
            "Lübeck": {"2018": 90, "2019": 95},
            "Stormarn": {"2018": 190, "2019": 195}
        }
    };

    it("should return the headers with the title column first and the latest date next", () => {
        const result = getGroupedSpecificsTableData(dataByStatistic, "Gebiet/Geschlecht", "Gebiet");

        expect(result.headers).to.deep.equal([
            {name: "Gebiet/Geschlecht", index: 0},
            {name: "2019", index: 1},
            {name: "2018", index: 2}
        ]);
    });

    it("should return one item per region and statistic, grouped by region", () => {
        const result = getGroupedSpecificsTableData(dataByStatistic, "Gebiet/Geschlecht", "Gebiet");

        expect(result.items).to.deep.equal([
            {"id": "Lübeck", "Gebiet": "Lübeck", "Gebiet/Geschlecht": "Einwohner weiblich", "2019": 110, "2018": 100},
            {"id": "Lübeck", "Gebiet": "Lübeck", "Gebiet/Geschlecht": "Einwohner männlich", "2019": 95, "2018": 90},
            {"id": "Stormarn", "Gebiet": "Stormarn", "Gebiet/Geschlecht": "Einwohner weiblich", "2019": "-", "2018": 200},
            {"id": "Stormarn", "Gebiet": "Stormarn", "Gebiet/Geschlecht": "Einwohner männlich", "2019": 195, "2018": 190}
        ]);
    });

    it("should return a dash for missing values of a region", () => {
        const result = getGroupedSpecificsTableData({
            "Einwohner weiblich": {"Lübeck": {"2018": 100}},
            "Einwohner männlich": {"Stormarn": {"2018": 190}}
        }, "Gebiet/Geschlecht", "Gebiet");

        expect(result.items).to.deep.equal([
            {"id": "Lübeck", "Gebiet": "Lübeck", "Gebiet/Geschlecht": "Einwohner weiblich", "2018": 100},
            {"id": "Lübeck", "Gebiet": "Lübeck", "Gebiet/Geschlecht": "Einwohner männlich", "2018": "-"},
            {"id": "Stormarn", "Gebiet": "Stormarn", "Gebiet/Geschlecht": "Einwohner weiblich", "2018": "-"},
            {"id": "Stormarn", "Gebiet": "Stormarn", "Gebiet/Geschlecht": "Einwohner männlich", "2018": 190}
        ]);
    });

    it("should return null for invalid data", () => {
        expect(getGroupedSpecificsTableData(undefined, "Gebiet/Geschlecht", "Gebiet")).to.be.null;
        expect(getGroupedSpecificsTableData(null, "Gebiet/Geschlecht", "Gebiet")).to.be.null;
        expect(getGroupedSpecificsTableData([], "Gebiet/Geschlecht", "Gebiet")).to.be.null;
        expect(getGroupedSpecificsTableData({}, "Gebiet/Geschlecht", "Gebiet")).to.be.null;
        expect(getGroupedSpecificsTableData({"Einwohner weiblich": null}, "Gebiet/Geschlecht", "Gebiet")).to.be.null;
    });

    it("should return null for invalid column names", () => {
        expect(getGroupedSpecificsTableData(dataByStatistic, undefined, "Gebiet")).to.be.null;
        expect(getGroupedSpecificsTableData(dataByStatistic, "Gebiet/Geschlecht", null)).to.be.null;
    });
});
