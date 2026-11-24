import {expect} from "chai";
import fetchData from "@modules/statisticDashboard/js/fetchData.js";
import sinon from "sinon";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import getOAFFeature from "@shared/js/api/oaf/getOAFFeature.js";

describe("src/modules/statisticDashboard/utils/fetchData.js", () => {
    describe("getUniqueValuesFromFeatures", () => {
        it("should return an empty object if first param is not an array", () => {
            expect(fetchData.getUniqueValuesFromFeatures(undefined)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures({})).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures("1234")).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures(1234)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures(true)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures(false)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures(null)).to.be.an("object").that.is.empty;
        });
        it("should return an empty object if second param is not an array", () => {
            expect(fetchData.getUniqueValuesFromFeatures([], {})).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], undefined)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], null)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], 1234)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], "1234")).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], true)).to.be.an("object").that.is.empty;
            expect(fetchData.getUniqueValuesFromFeatures([], false)).to.be.an("object").that.is.empty;
        });
        it("should return an object with attrName as key and unique list as value", () => {
            const features = [
                    {
                        getProperties: () => {
                            return {foo: "bar"};
                        }
                    },
                    {
                        getProperties: () => {
                            return {foo: "bar"};
                        }
                    },
                    {
                        getProperties: () => {
                            return {foo: "buz"};
                        }
                    }
                ],
                attrNames = [{name: "foo"}],
                expected = {
                    foo: {
                        "bar": true,
                        "buz": true
                    }
                };

            expect(fetchData.getUniqueValuesFromFeatures(features, attrNames)).to.deep.equal(expected);
        });
        it("should return an object with attrName as key and unique list as value with date strings", () => {
            const features = [
                    {
                        getProperties: () => {
                            return {
                                foo: "bar",
                                boo: "2020-12-12T00:00:00"
                            };
                        }
                    },
                    {
                        getProperties: () => {
                            return {
                                foo: "buz",
                                boo: "2021-12-12T00:00:00"
                            };
                        }
                    },
                    {
                        getProperties: () => {
                            return {
                                foo: "bar",
                                boo: "2019-12-12T00:00:00"
                            };
                        }
                    },
                    {
                        getProperties: () => {
                            return {
                                foo: "bar",
                                boo: "2020-12-12T00:00:00"
                            };
                        }
                    }
                ],
                attrNames = [{name: "foo"}, {name: "boo", type: "date"}],
                inputFormat = "YYYY-MM-DD",
                outputFormat = "YYYY",
                expected = {
                    foo: {
                        "bar": true,
                        "buz": true
                    },
                    boo: {
                        "2019-12-12T00:00:00": true,
                        "2020-12-12T00:00:00": true,
                        "2021-12-12T00:00:00": true
                    }
                };

            expect(fetchData.getUniqueValuesFromFeatures(features, attrNames, inputFormat, outputFormat)).to.deep.equal(expected);
        });
    });

    describe("getAttributesWithType", () => {
        it("should return an empty object if given attrNames is not an array", async () => {
            expect(await fetchData.getAttributesWithType(undefined, {})).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, null)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, undefined)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, 1234)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, "1234")).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, true)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(undefined, false)).to.be.an("array").that.is.empty;
        });
        it("should return an empty object if given url is not a string", async () => {
            expect(await fetchData.getAttributesWithType(undefined)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType({})).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType([])).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(1234)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType("1234")).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(true)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(false)).to.be.an("array").that.is.empty;
            expect(await fetchData.getAttributesWithType(null)).to.be.an("array").that.is.empty;
        });
    });
    describe("getUniqueValues", () => {
        it("should return an empty array if getLayerWhere returns null", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(null);
            expect(await fetchData.getUniqueValues(1234)).to.be.an("object").that.is.empty;
        });
        it("should call expected functions", async () => {
            const features = null,
                attributesWithType = {foo: "bar"};

            sinon.stub(rawLayerList, "getLayerWhere").returns({id: "1234", typ: "WFS"});
            sinon.stub(fetchData, "fetchAllDataForWFS").returns(features);
            sinon.stub(fetchData, "getAttributesWithType").returns(attributesWithType);
            sinon.stub(fetchData, "getUniqueValuesFromFeatures").returns();

            await fetchData.getUniqueValues("1234", ["foo"]);
            expect(fetchData.getUniqueValuesFromFeatures.calledWith([], attributesWithType)).to.be.true;
        });
    });

    describe("getDescriptionsFromSchema", () => {
        it("should return an empty object for an invalid schema", () => {
            expect(fetchData.getDescriptionsFromSchema(undefined)).to.deep.equal({});
            expect(fetchData.getDescriptionsFromSchema(null)).to.deep.equal({});
            expect(fetchData.getDescriptionsFromSchema({})).to.deep.equal({});
            expect(fetchData.getDescriptionsFromSchema({properties: []})).to.deep.equal({});
        });
        it("should return the descriptions and skip properties without description", () => {
            const schema = {
                properties: {
                    einwohner: {title: "Einwohner", description: "Anzahl der Einwohner", type: "number"},
                    einwohner_maennlich: {title: "Einwohner männlich", type: "number"},
                    altenquotient: {title: "Altenquotient", description: "", type: "number"},
                    gid: {title: "gid", description: 1234, type: "integer"}
                }
            };

            expect(fetchData.getDescriptionsFromSchema(schema)).to.deep.equal({einwohner: "Anzahl der Einwohner"});
        });
    });

    describe("getStatisticDescriptions", () => {
        afterEach(() => {
            sinon.restore();
        });

        it("should return an empty object if the layer ids are not an array", async () => {
            expect(await fetchData.getStatisticDescriptions(undefined)).to.deep.equal({});
            expect(await fetchData.getStatisticDescriptions(null)).to.deep.equal({});
            expect(await fetchData.getStatisticDescriptions("a")).to.deep.equal({});
        });
        it("should return an empty object if no layer id is given", async () => {
            expect(await fetchData.getStatisticDescriptions([])).to.deep.equal({});
        });
        it("should return the merged descriptions of all OAF layers", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => ({typ: "OAF", url: "https://oaf.de", collection: id}));
            const schemaStub = sinon.stub(getOAFFeature, "getCollectionSchema").callsFake(async (url, collection) => ({
                properties: {[`stat_${collection}`]: {description: `Description ${collection}`}}
            }));

            expect(await fetchData.getStatisticDescriptions(["a", "b"])).to.deep.equal({
                stat_a: "Description a",
                stat_b: "Description b"
            });
            expect(schemaStub.calledWith("https://oaf.de", "a")).to.be.true;
            expect(schemaStub.calledWith("https://oaf.de", "b")).to.be.true;
        });
        it("should skip layers which are not OAF", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns({typ: "WFS"});
            const schemaStub = sinon.stub(getOAFFeature, "getCollectionSchema");

            expect(await fetchData.getStatisticDescriptions(["a"])).to.deep.equal({});
            expect(schemaStub.notCalled).to.be.true;
        });
        it("should skip layers which are not found", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").returns(null);

            expect(await fetchData.getStatisticDescriptions(["a"])).to.deep.equal({});
        });
        it("should return the descriptions of the other layers if a schema cannot be loaded", async () => {
            sinon.stub(rawLayerList, "getLayerWhere").callsFake(({id}) => ({typ: "OAF", url: "https://oaf.de", collection: id}));
            sinon.stub(getOAFFeature, "getCollectionSchema").callsFake(async (url, collection) => {
                if (collection === "a") {
                    throw new Error("not found");
                }
                return {properties: {stat_b: {description: "Description b"}}};
            });
            const warnStub = sinon.stub(console, "warn");

            expect(await fetchData.getStatisticDescriptions(["a", "b"])).to.deep.equal({stat_b: "Description b"});
            expect(warnStub.calledOnce).to.be.true;
        });
    });
});
