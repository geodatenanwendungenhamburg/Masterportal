import {shallowMount, mount} from "@vue/test-utils";
import {expect} from "chai";
import TableComponent from "@shared/modules/table/components/TableComponent.vue";
import sinon from "sinon";
import {createStore} from "vuex";
import {secondaryMenu} from "@shared/js/utils/constants.js";
import {initTestPinia} from "@devtools/tests/initTestPinia.js";

describe("src/shared/modules/table/components/TableComponent.vue", () => {
    let store, pinia, wrapper;


    /**
     *
     */
    function createWrapper (props) {
        return shallowMount(TableComponent, {
            global: {
                plugins: [store, pinia]
            },
            props: {
                data: {
                    headers: ["foo"],
                    items: [["bar"]]
                },
                ...props
            }
        });
    }

    beforeAll(function () {
        i18next.init({
            lng: "cimode",
            debug: false
        });
    });

    beforeEach(() => {
        ({pinia} = initTestPinia());
        store = createStore({
            namespaced: true,
            modules: {
                Modules: {
                    namespaced: true,
                    modules: {
                        namespaced: true,
                        Language: {
                            namespaced: true,
                            getters: {
                                currentLocale: sinon.stub()
                            }
                        }
                    }
                }
            }
        });
    });

    afterEach(() => {
        if (wrapper) {
            wrapper.unmount();
        }
    });

    describe("DOM", () => {
        it("should not render the modal view button by default", () => {
            wrapper = createWrapper();

            expect(wrapper.find("#table-modal-view").exists()).to.be.false;
        });

        it("should emit toggleModalView on click on the modal view button", async () => {
            wrapper = createWrapper({modalViewEnabled: true});
            await wrapper.find("#table-modal-view").trigger("click");

            expect(wrapper.emitted("toggleModalView")).to.have.lengthOf(1);
        });

        it("should render the title if present", () => {
            wrapper = createWrapper({title: "Titel"});

            expect(wrapper.find(".title").text()).to.be.equal("Titel");
        });

        it("should render without a title", () => {
            wrapper = createWrapper();

            expect(wrapper.find(".title").exists()).to.be.false;
        });

        it("should render the hits if present", () => {
            wrapper = createWrapper({hits: "Hits"});

            expect(wrapper.find(".hits").exists()).to.be.true;
        });

        it("should render without the hits", () => {
            wrapper = createWrapper();

            expect(wrapper.find(".hits").exists()).to.be.false;
        });

        it("should render the table with one row", async () => {
            wrapper = createWrapper({data: {headers: [{name: "bar", index: 1}], items: [["baz"]]}});

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll("th").length).to.be.equal(1);
        });

        it("should render the table with multiple columns and rows", async () => {
            wrapper = createWrapper({data: {headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}], items: [
                ["foo", "bar", "buz"],
                ["foo", "bar", "buz"],
                ["foo", "bar", "buz"],
                ["foo", "bar", "buz"]
            ]}});

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll("tr").length).to.be.equal(5);
            expect(wrapper.findAll("th").length).to.be.equal(3);
        });

        it("should render table without sorting arrows", async () => {
            wrapper = createWrapper({data: {headers: [{name: "foo", index: 0}]}});

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll(".sortable-icon").length).to.be.equal(0);
        });

        it("should render table with sorting arrows", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}]
                },
                sortable: true
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll(".sortable-icon").length).to.be.equal(1);
        });

        it("should render table without settings menu", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}]
                }
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll("#table-settings").length).to.be.equal(0);
        });

        it("should render table with sorting arrows", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}]
                },
                enableSettings: true
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.findAll("#table-settings").length).to.be.equal(1);
        });
        it("should render table with filter dropdown", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                    items: [
                        ["foo", "bar", "buz"]
                    ]
                },
                filterable: true
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.find(".filter-dropdown").exists()).to.be.true;
        });
        it("should render table without filter dropdown, when filterable is false", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                    items: [
                        ["foo", "bar", "buz"]
                    ]
                },
                filterable: false
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.find(".filter-dropdown").exists()).to.be.false;
        });
        it("should render table without filter dropdown, when filterable doesn't exist", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                    items: [
                        ["foo", "bar", "buz"]
                    ]
                }
            });

            await wrapper.vm.$nextTick();
            expect(wrapper.find(".filter-dropdown").exists()).to.be.false;
        });
        it("should not render hint text", () => {
            wrapper = createWrapper({
                totalProp: true
            });

            expect(wrapper.find(".hint").exists()).to.be.false;
        });
        it("should render hint text", async () => {
            wrapper = createWrapper({
                totalProp: {
                    hintText: "some text"
                }
            });

            await wrapper.setData({showTotalData: true});

            expect(wrapper.find(".hint").exists()).to.be.true;
        });
        it("should not render total button", () => {
            wrapper = createWrapper({
                totalProp: false
            });

            expect(wrapper.find(".total-button").exists()).to.be.false;
        });
        it("should render total button", () => {
            wrapper = createWrapper({
                totalProp: {
                    enabled: true,
                    hintText: "some text"
                }
            });

            expect(wrapper.find(".total-button").exists()).to.be.true;
        });
        it("should not render total row", async () => {
            wrapper = createWrapper();

            expect(wrapper.find(".total").exists()).to.be.false;
        });
        it("should render total row", async () => {
            wrapper = createWrapper({
                totalProp: {
                    enabled: true,
                    rowTitle: true
                },
                data: {
                    headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                    items: [
                        {foo: "Total", bar: 1, buz: 1},
                        {foo: "Total", bar: 2, buz: 2},
                        {foo: "Total", bar: 3, buz: 3}
                    ]
                }
            });

            await wrapper.vm.$nextTick();
            await wrapper.setData({showTotalData: true, firstColumnName: "foo"});

            expect(wrapper.find(".total").exists()).to.be.true;
        });
        it("should not render fixed row", () => {
            wrapper = createWrapper();

            expect(wrapper.find(".fixed-row").exists()).to.be.false;
        });
        it("should render the fixed row only once and not among the normal rows", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "2020", index: 1}, {name: "2021", index: 2}],
                    items: [
                        {id: "Other", region: "Other", 2020: 1, 2021: 2},
                        {id: "Reference", region: "Reference", 2020: 3, 2021: 4}
                    ]
                },
                fixedRow: {name: "Reference", title: "Reference region"}
            });
            await wrapper.vm.$nextTick();

            const normalRows = wrapper.findAll("tbody tr:not(.fixed-row)").map(row => row.find("td").text());

            expect(wrapper.find(".fixed-row").text()).to.include("Reference");
            expect(normalRows).to.deep.equal(["Other"]);
        });
        it("should not treat matching values in other columns as the reference", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "value", index: 1}],
                    items: [
                        {id: "Other", region: "Other", value: "Reference"},
                        {id: "Reference", region: "Reference", value: "42"}
                    ]
                },
                fixedRow: {name: "Reference", title: "Reference region"}
            });
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".fixed-row").text()).to.include("42");
            expect(wrapper.findAll("tbody tr:not(.fixed-row) td").map(cell => cell.text())).to.deep.equal(["Other", "Reference"]);

            await wrapper.setData({visibleHeadersIndices: [1]});

            expect(wrapper.find(".fixed-row td").text()).to.equal("42");
            expect(wrapper.findAll("tbody tr:not(.fixed-row) td").map(cell => cell.text())).to.deep.equal(["Reference"]);
        });
        it("should update the fixed and normal rows when the reference changes with a filter active", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "type", index: 1}, {name: "value", index: 2}],
                    items: [
                        {id: "First", region: "First", type: "keep", value: 10},
                        {id: "Second", region: "Second", type: "keep", value: 20},
                        {id: "Third", region: "Third", type: "other", value: 30}
                    ]
                },
                fixedRow: {name: "First", title: "Reference region"}
            });
            await wrapper.vm.$nextTick();
            wrapper.vm.setFilter(["keep"], "type");
            await wrapper.vm.$nextTick();

            expect(wrapper.find(".fixed-row").text()).to.include("First");
            expect(wrapper.findAll("tbody tr:not(.fixed-row)").map(row => row.find("td").text())).to.deep.equal(["Second"]);

            await wrapper.setProps({fixedRow: {name: "Second", title: "Reference region"}});

            expect(wrapper.find(".fixed-row").text()).to.include("Second");
            expect(wrapper.findAll("tbody tr:not(.fixed-row)").map(row => row.find("td").text())).to.deep.equal(["First"]);
        });
        it("should format numbers in the fixed row like in the normal rows", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "2020", index: 1}],
                    items: [
                        {id: "Other", region: "Other", 2020: 1234567.891},
                        {id: "Reference", region: "Reference", 2020: 1234567.891}
                    ]
                },
                fixedRow: {name: "Reference", title: "Reference region"},
                maxDecimalPlaces: 2
            });
            await wrapper.vm.$nextTick();

            const fixedValue = wrapper.findAll(".fixed-row td")[1].text(),
                normalValue = wrapper.findAll("tbody tr:not(.fixed-row) td")[1].text();

            expect(fixedValue).to.equal(normalValue);
            expect(fixedValue).not.to.equal("1234567.891");
        });
        it("should align numeric strings in the fixed row like numbers and other text to the left", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "number", index: 1}, {name: "numericString", index: 2}, {name: "text", index: 3}],
                    items: [{id: "Reference", region: "Reference", number: 1234, numericString: "1234", text: "-"}]
                },
                fixedRow: {name: "Reference", title: "Reference region"}
            });
            await wrapper.vm.$nextTick();

            const cells = wrapper.findAll(".fixed-row td");

            expect(cells[0].classes()).to.include("pull-left");
            expect(cells[1].classes()).to.include("pull-right");
            expect(cells[2].classes()).to.include("pull-right");
            expect(cells[2].text()).to.equal(cells[1].text());
            expect(cells[3].classes()).to.include("pull-left");
        });
        it("should keep fixed row values aligned when a column is hidden and shown again", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "region", index: 0}, {name: "2020", index: 1}, {name: "2021", index: 2}],
                    items: [
                        {id: "Other", region: "Other", 2020: 1, 2021: 2},
                        {id: "Reference", region: "Reference", 2020: 3, 2021: 4}
                    ]
                },
                fixedRow: {name: "Reference", title: "Reference region"}
            });
            await wrapper.vm.$nextTick();
            await wrapper.setData({visibleHeadersIndices: [0, 2]});

            expect(wrapper.findAll("thead .th-style").map(header => header.text())).to.deep.equal(["region", "2021"]);
            expect(wrapper.findAll(".fixed-row td")).to.have.lengthOf(2);
            expect(wrapper.findAll(".fixed-row td")[1].text()).to.equal("4");
            expect(wrapper.findAll("tbody tr:not(.fixed-row) td").map(cell => cell.text())).to.deep.equal(["Other", "2"]);

            await wrapper.setData({visibleHeadersIndices: [0, 1, 2]});

            expect(wrapper.findAll(".fixed-row td")).to.have.lengthOf(3);
            expect(wrapper.findAll(".fixed-row td").slice(1).map(cell => cell.text())).to.deep.equal(["3", "4"]);
        });
        it("should mark rows whose ids are included in selectedRowIds as selected", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}],
                    items: [
                        {id: "row-1", foo: "selected row"},
                        {id: "row-2", foo: "ordinary row"}
                    ]
                },
                selectedRowIds: ["row-1"]
            });

            await wrapper.vm.$nextTick();

            const selectedRow = wrapper.findAll("tr").find(row => row.text().includes("selected row")),
                ordinaryRow = wrapper.findAll("tr").find(row => row.text().includes("ordinary row"));

            expect(selectedRow.classes()).to.include("selected-table-row");
            expect(ordinaryRow.classes()).not.to.include("selected-table-row");
        });
        it("should mark the rows as selectable only if clickableRows is set", async () => {
            const data = {
                headers: [{name: "foo", index: 0}],
                items: [{id: "row-1", foo: "first row"}]
            };

            wrapper = createWrapper({data});
            await wrapper.vm.$nextTick();
            expect(wrapper.findAll("tr").find(row => row.text().includes("first row")).classes()).not.to.include("selectable");

            await wrapper.setProps({clickableRows: true});
            expect(wrapper.findAll("tr").find(row => row.text().includes("first row")).classes()).to.include("selectable");
        });
    });
    describe("column visibility", () => {
        it("should render all checkboxes and include them in 'visibleHeaders'", async () => {
            wrapper = createWrapper({
                data: {
                    headers: [
                        {name: "foo", index: 0},
                        {name: "bar", index: 1}
                    ]
                }
            });

            expect(wrapper.vm.visibleHeaders).to.have.lengthOf(2);
        });

        it("should render download button if 'downloadable' is true", () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}],
                    items: [["bar"]]
                },
                downloadable: true

            });
            const found = wrapper.find("#table-download").exists() || wrapper.find("#table-download-csv").exists() || wrapper.find("#table-download-geojson").exists();

            expect(found).to.be.true;
        });
        it("should render expandable download button if more than one download format is given", () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}],
                    items: [["bar"]]
                },
                downloadable: true,
                downloadFormat: ["csv", "geojson"]

            });

            expect(wrapper.find("#table-download").exists()).to.be.true;
            expect(wrapper.find("#table-download-csv").isVisible()).to.be.false;
            expect(wrapper.find("#table-download-geojson").isVisible()).to.be.false;

        });
        it("should only render geojson download button if downloadFormat is geojson", () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}],
                    items: [["bar"]]
                },
                downloadable: true,
                downloadFormat: ["geojson"]
            });

            expect(wrapper.find("#table-download-geojson").exists()).to.be.true;
            expect(wrapper.find("#table-download-csv").isVisible()).to.be.false;
            expect(wrapper.find("#table-download").exists()).to.be.false;
        });
        it("should not render download button if 'downloadable' is not given", () => {
            wrapper = createWrapper({
                data: {
                    headers: [{name: "foo", index: 0}],
                    items: [["bar"]]
                }
            });

            expect(wrapper.find("#table-download").exists()).to.be.false;
        });
    });
    describe("User Interactions", () => {
        it("should call 'resetAll' when the resetAll button is clicked", async () => {
            wrapper = mount(TableComponent, {
                global: {
                    plugins: [store, pinia]
                },
                props: {
                    data: {
                        headers: [{name: "foo", index: 0}]
                    },
                    enableSettings: true
                }
            });
            const button = wrapper.find("#table-reset"),
                resetAllSpy = sinon.spy(wrapper.vm, "resetAll");

            await button.trigger("click");
            expect(resetAllSpy.calledOnce).to.be.true;
        });
        it("should render the reset button as text button by default", () => {
            wrapper = createWrapper({enableSettings: true});

            expect(wrapper.find("#table-reset .bi-arrow-counterclockwise").exists()).to.be.false;
        });
        it("should render the reset button as round icon button and reset on click if compactActions is set", async () => {
            wrapper = createWrapper({enableSettings: true, compactActions: true});
            const resetAllSpy = sinon.spy(wrapper.vm, "resetAll"),
                button = wrapper.find("#table-reset");

            expect(button.find(".bi-arrow-counterclockwise").exists()).to.be.true;
            await button.trigger("click");
            expect(resetAllSpy.calledOnce).to.be.true;
        });
    });
    describe("methods", () => {
        describe("exportTable", () => {
            it("should return editedTable.items if no additional columns are passed", () => {
                wrapper = createWrapper();

                expect(wrapper.vm.exportTable()).to.deep.equal(wrapper.vm.editedTable.items);
            });

            it("should return extended items if additional columns are passed", () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "Key_0", index: 0}],
                        items: [{Key_0: "Value_0"}]
                    },
                    additionalColumnsForDownload: [
                        {key: "Key_1", value: "Value_1"},
                        {key: "Key_2", value: "Value_2"}
                    ]
                });

                expect(wrapper.vm.exportTable()).to.deep.equal(
                    [
                        {
                            Key_0: "Value_0",
                            Key_1: "Value_1",
                            Key_2: "Value_2"
                        }
                    ]
                );
            });
        });
        describe("getIconClassByOrder", () => {
            it("should return 'bi-arrow-down-up origin-order' if sorting column name not equals current sorting name", () => {
                wrapper = createWrapper();
                const expected = "bi-arrow-down-up origin-order";

                wrapper.vm.currentSorting = {};
                expect(wrapper.vm.getIconClassByOrder("foo")).to.be.equals(expected);
            });
            it("should return 'bi-arrow-up' if current sorting order is asc", () => {
                wrapper = createWrapper();
                const expected = "bi-arrow-up";

                wrapper.vm.currentSorting = {
                    columnName: "foo",
                    order: "asc"
                };
                expect(wrapper.vm.getIconClassByOrder("foo")).to.be.equals(expected);
            });
            it("should return 'bi-arrow-down' if current sorting order is desc", () => {
                wrapper = createWrapper();
                const expected = "bi-arrow-down";

                wrapper.vm.currentSorting = {
                    columnName: "foo",
                    order: "desc"
                };
                expect(wrapper.vm.getIconClassByOrder("foo")).to.be.equals(expected);
            });
            it("should return 'bi-arrow-down-up origin-order' if current sorting order is not desc nor asc", () => {
                wrapper = createWrapper();
                const expected = "bi-arrow-down-up origin-order";

                wrapper.vm.currentSorting = {
                    columnName: "foo",
                    order: "baz"
                };
                expect(wrapper.vm.getIconClassByOrder("foo")).to.be.equals(expected);
            });
        });
        describe("getNextSortOrder", () => {
            it("should return 'desc' order when passed 'origin'", () => {
                wrapper = createWrapper();
                const order = wrapper.vm.getNextSortOrder("origin");

                expect(order).to.be.equal("desc");
            });

            it("should return 'asc' order when passed 'desc'", () => {
                wrapper = createWrapper();
                const order = wrapper.vm.getNextSortOrder("desc");

                expect(order).to.be.equal("asc");
            });

            it("should return 'origin' order when passed 'asc'", () => {
                wrapper = createWrapper();
                const order = wrapper.vm.getNextSortOrder("asc");

                expect(order).to.be.equal("origin");
            });
        });
        describe("getSortedItems", () => {
            it("should return the 'originItems' if the items are to be sorted in their origin order", () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"],
                            ["fow", "bar", "buz"],
                            ["fox", "bar", "buz"],
                            ["foy", "bar", "buz"]
                        ]
                    }
                });
                const originRows = wrapper.vm.getSortedItems(wrapper.vm.data.items, "origin", "foo");

                expect(originRows).to.deep.equal(wrapper.vm.data.items);
            });
            it("should return the items in ascending order", () => {
                wrapper = createWrapper();
                const items = [{
                        "bar": "bara"
                    },
                    {
                        "bar": "barc"
                    },
                    {
                        "bar": "barb"
                    }],
                    expectItems = [
                        {
                            "bar": "bara"
                        },
                        {
                            "bar": "barb"
                        },
                        {
                            "bar": "barc"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "asc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
            it("should return the items in descending order", () => {
                wrapper = createWrapper();
                const items = [{
                        "bar": "bara"
                    },
                    {
                        "bar": "barc"
                    },
                    {
                        "bar": "barb"
                    }],
                    expectItems = [
                        {
                            "bar": "barc"
                        },
                        {
                            "bar": "barb"
                        },
                        {
                            "bar": "bara"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "desc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
            it("should sort number strings by alphabet by default", () => {
                wrapper = createWrapper();
                const items = [{
                        "bar": "2"
                    },
                    {
                        "bar": "11"
                    },
                    {
                        "bar": "1"
                    }],
                    expectItems = [
                        {
                            "bar": "1"
                        },
                        {
                            "bar": "11"
                        },
                        {
                            "bar": "2"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "asc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
            it("should sort number strings by their value if prop is set", () => {
                wrapper = createWrapper({
                    sortByNumericValue: true
                });
                const items = [{
                        "bar": "2"
                    },
                    {
                        "bar": "11"
                    },
                    {
                        "bar": "1"
                    }],
                    expectItems = [
                        {
                            "bar": "1"
                        },
                        {
                            "bar": "2"
                        },
                        {
                            "bar": "11"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "asc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
            it("should sort combination of number strings and strings by their value if prop is set", () => {
                wrapper = createWrapper({
                    sortByNumericValue: true
                });
                const items = [{
                        "bar": "2"
                    },
                    {
                        "bar": "11"
                    },
                    {
                        "bar": "-"
                    },
                    {
                        "bar": "1"
                    }],
                    expectItems = [
                        {
                            "bar": "-"
                        },
                        {
                            "bar": "1"
                        },
                        {
                            "bar": "2"
                        },
                        {
                            "bar": "11"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "asc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
            it("should sort strings and numbers alphanumerically if prop is set", () => {
                wrapper = shallowMount(TableComponent, {
                    props: {
                        data: {},
                        sortAlphanumerical: true
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });
                const items = [{
                        "bar": "2"
                    },
                    {
                        "bar": "alpha"
                    },
                    {
                        "bar": "1"
                    }],
                    expectItems = [
                        {
                            "bar": "1"
                        },
                        {
                            "bar": "2"
                        },
                        {
                            "bar": "alpha"
                        }
                    ],
                    sortedItems = wrapper.vm.getSortedItems(items, "bar", "asc");

                expect(sortedItems).to.deep.equal(expectItems);
            });
        });
        describe("runSorting", () => {
            it("should call expected functions", () => {
                wrapper = createWrapper();
                const getNextSortOrderStub = sinon.stub(wrapper.vm, "getNextSortOrder");

                wrapper.vm.runSorting("foo");
                expect(getNextSortOrderStub.called).to.be.true;
            });
            it("should set the sort order for the columns correctly", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                sinon.stub(wrapper.vm, "getSortedItems").returns([{foo: "bar"}]);
                await wrapper.setData({
                    currentSorting: {
                        columnName: "foo",
                        order: "origin"
                    },
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                wrapper.vm.runSorting("foo");
                expect(wrapper.vm.currentSorting.order).to.be.equal("desc");
            });
            it("should set the sort order for the columns correctly", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                sinon.stub(wrapper.vm, "getSortedItems").returns([{foo: "bar"}]);
                await wrapper.setData({
                    currentSorting: {
                        columnName: "foo",
                        order: "desc"
                    },
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                wrapper.vm.runSorting("foo");
                expect(wrapper.vm.currentSorting.order).to.be.equal("asc");
            });
            it("should set the sort order for the columns correctly", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                sinon.stub(wrapper.vm, "getSortedItems").returns([{foo: "bar"}]);
                await wrapper.setData({
                    currentSorting: {
                        columnName: "foo",
                        order: "asc"
                    },
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                wrapper.vm.runSorting("foo");
                expect(wrapper.vm.currentSorting.order).to.be.equal("origin");
            });
        });
        describe("sorting props", () => {
            it("should use the sorting prop as actualSorting", () => {
                wrapper = createWrapper({
                    sorting: {columnName: "foo", order: "asc"}
                });

                expect(wrapper.vm.actualSorting).to.deep.equal({columnName: "foo", order: "asc"});
                expect(wrapper.vm.getIconClassByOrder("foo")).to.equal("bi-arrow-up");
            });

            it("should emit the next sorting without changing currentSorting when sorting is controlled externally", () => {
                wrapper = createWrapper({
                    sorting: {columnName: "foo", order: "origin"},
                    data: {
                        headers: [{name: "foo", index: 0}],
                        items: [{foo: "bar"}]
                    }
                });

                wrapper.vm.runSorting("foo");

                expect(wrapper.emitted("update:sorting")).to.exist;
                expect(wrapper.emitted("update:sorting")[wrapper.emitted("update:sorting").length - 1]).to.deep.equal([{columnName: "foo", order: "desc"}]);
                expect(wrapper.vm.currentSorting).to.deep.equal({columnName: "", order: "origin"});
            });
        });
        describe("manualSorting", () => {
            const data = {
                headers: [{name: "foo", index: 0}],
                items: [{foo: "b"}, {foo: "a"}]
            };

            it("should sort rows locally when manualSorting is false", () => {
                wrapper = createWrapper({
                    data,
                    sorting: {columnName: "foo", order: "asc"},
                    manualSorting: false
                });

                expect(wrapper.vm.editedTable.items.map(item => item.foo)).to.deep.equal(["a", "b"]);
            });

            it("should preserve the provided row order when manualSorting is true", () => {
                wrapper = createWrapper({
                    data,
                    sorting: {columnName: "foo", order: "asc"},
                    manualSorting: true
                });

                expect(wrapper.vm.editedTable.items.map(item => item.foo)).to.deep.equal(["b", "a"]);
            });
        });
        describe("isHeaderVisible", () => {
            it("should return false if the parameter is not string", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.isHeaderVisible(null)).to.be.false;
                expect(wrapper.vm.isHeaderVisible(0)).to.be.false;
                expect(wrapper.vm.isHeaderVisible(undefined)).to.be.false;
                expect(wrapper.vm.isHeaderVisible(true)).to.be.false;
                expect(wrapper.vm.isHeaderVisible({})).to.be.false;
                expect(wrapper.vm.isHeaderVisible([])).to.be.false;
            });

            it("should return false if there are no visible headers", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    visibleHeaders: []
                });
                expect(wrapper.vm.isHeaderVisible("a name")).to.be.false;
            });

            it("should return false if the parameter is not in visible header", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                expect(wrapper.vm.isHeaderVisible("a name")).to.be.false;
            });

            it("should return true if the parameter is  in visible header", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                expect(wrapper.vm.isHeaderVisible("foo")).to.be.true;
            });
        });
        describe("resetAll", () => {
            it("should set sorted data to origin order", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    currentSorting: {
                        columnName: "foo",
                        order: "asc"
                    },
                    visibleHeaders: [{
                        name: "foo"
                    }]
                });
                wrapper.vm.resetAll();
                expect(wrapper.vm.currentSorting.order).to.be.equal("origin");
            });
            it("should set all headers to origin order", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [
                            {name: "foo", index: 0},
                            {name: "bar", index: 1}
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    draggableHeader: [
                        {name: "bar", index: 1},
                        {name: "foo", index: 0}
                    ]
                });
                wrapper.vm.resetAll();
                expect(wrapper.vm.draggableHeader).to.be.deep.equal([{name: "foo", index: 0}, {name: "bar", index: 1}]);
            });
            it("should set all headers to visible", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [
                            {name: "foo", index: 0},
                            {name: "bar", index: 1}
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    visibleHeadersIndices: [0]
                });
                wrapper.vm.resetAll();
                expect(wrapper.vm.visibleHeadersIndices).to.be.deep.equal([0, 1]);
            });
            it("should toggle the fixed column", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [
                            {name: "foo", index: 0},
                            {name: "bar", index: 1}
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                await wrapper.setData({
                    fixedColumn: "foo"
                });
                expect(wrapper.vm.fixedColumn).to.be.equal("foo");
                await wrapper.setData({
                    visibleHeadersIndices: [1]
                });
                wrapper.vm.resetAll();
                expect(wrapper.vm.visibleHeadersIndices).to.be.deep.equal([0, 1]);
                expect(wrapper.vm.fixedColumn).to.be.undefined;
            });
        });
        describe("toggleColumnFix", () => {
            it("should not change fixedColumn if parameter is not type of string", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {
                                headers: [
                                    {name: "foo", index: 0},
                                    {name: "bar", index: 1}
                                ]
                            }
                        }
                    }),
                    expected = "foo";

                await wrapper.vm.$nextTick();
                wrapper.vm.fixedColumn = expected;
                wrapper.vm.toggleColumnFix(undefined);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix(null);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix({});
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix([]);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix(true);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix(false);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
                wrapper.vm.toggleColumnFix(1234);
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
            });
            it("should not change fixedColumn if given string is not found in headers array", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {
                                headers: [{name: "foo", index: 0}, {name: "bar", index: 1}]
                            }
                        }
                    }),
                    expected = "foo";

                await wrapper.vm.$nextTick();
                wrapper.vm.draggableHeader = [{name: "foo", index: 0}, {name: "bar", index: 1}];
                wrapper.vm.fixedColumn = expected;
                wrapper.vm.toggleColumnFix("buz");
                expect(wrapper.vm.fixedColumn).to.be.equal(expected);
            });
            it("should set fixedColumn to undefined if the same column is give", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {
                                headers: [
                                    {name: "foo", index: 0},
                                    {name: "bar", index: 1}
                                ]
                            }
                        }
                    }),
                    column = "foo";

                await wrapper.vm.$nextTick();
                wrapper.vm.fixedColumn = column;
                wrapper.vm.toggleColumnFix(column);
                expect(wrapper.vm.fixedColumn).to.be.undefined;
            });
            it("should set fixedColumns to given columnName", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {
                                headers: [
                                    {name: "foo", index: 0},
                                    {name: "bar", index: 1}
                                ]
                            }
                        }
                    }),
                    column = "foo";

                await wrapper.vm.$nextTick();
                sinon.stub(wrapper.vm, "moveColumnToPlace");
                wrapper.vm.toggleColumnFix(column);
                expect(wrapper.vm.fixedColumn).to.be.equal(column);
            });
        });
        describe("moveColumnToPlace", () => {
            it("should not update the draggableHeaders if parameter is not type of string", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {}
                        },
                        data: () => {
                            return {
                                draggableHeader: []
                            };
                        }
                    }),
                    expected = wrapper.vm.draggableHeader;

                await wrapper.vm.$nextTick();
                wrapper.vm.moveColumnToPlace(undefined);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace(null);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace({});
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace([]);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace(true);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace(false);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
                wrapper.vm.moveColumnToPlace(1234);
                expect(wrapper.vm.draggableHeader).to.deep.equal(expected);
            });
            it("should update the draggableHeader as expected", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {
                            headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                            items: [
                                ["foo", "bar", "buz"],
                                ["foo", "bar", "buz"],
                                ["foo", "bar", "buz"],
                                ["foo", "bar", "buz"]
                            ]
                        }
                    }
                });

                await wrapper.vm.$nextTick();
                wrapper.vm.draggableHeader = [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}];
                wrapper.vm.moveColumnToPlace("bar");
                expect(wrapper.vm.draggableHeader).to.deep.equal([{name: "bar", index: 0}, {name: "foo", index: 1}, {name: "buz", index: 2}]);
            });
        });
        describe("preventMoveAboveFixedColumn", () => {
            it("should return false if fixedColumn is set and futureIndex is 0", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {}
                    }
                });

                await wrapper.vm.$nextTick();
                wrapper.vm.fixedColumn = "foo";
                expect(wrapper.vm.preventMoveAboveFixedColumn({draggedContext: {futureIndex: 0}})).to.be.false;
            });
            it("should return true", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {}
                    }
                });

                await wrapper.vm.$nextTick();
                wrapper.vm.fixedColumn = "foo";
                expect(wrapper.vm.preventMoveAboveFixedColumn({draggedContext: {futureIndex: 1}})).to.be.true;
                wrapper.vm.fixedColumn = null;
                expect(wrapper.vm.preventMoveAboveFixedColumn({draggedContext: {futureIndex: 0}})).to.be.true;
            });
        });
        describe("getUniqueValuesByColumnName", () => {

            it("should return an empty array if first param is not a string", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getUniqueValuesByColumnName(undefined)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName(null)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName({})).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName([])).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName(true)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName(false)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName(1234)).to.deep.equal([]);
            });

            it("should return an empty array if second param is not an array", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", {})).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", "string")).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", 1234)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", true)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", false)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", undefined)).to.deep.equal([]);
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", null)).to.deep.equal([]);
            });

            it("should return an empty array if second param is an empty array", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getUniqueValuesByColumnName("foo", [])).to.deep.equal([]);
            });

            it("should return an empty array if given head is not found in objects of the array", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });
                const rows = [
                        {
                            foo: "bar",
                            fuz: "buz"
                        },
                        {
                            foo: "bar",
                            fuz: "buz"
                        }
                    ],
                    head = "fow";

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getUniqueValuesByColumnName(head, rows)).to.deep.equal([]);
            });

            it("should return an array with keys as strings", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });
                const rows = [
                        {
                            foo: "bar",
                            fuz: "buz"
                        },
                        {
                            foo: "bar",
                            fuz: "buz"
                        }
                    ],
                    head = "foo";

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getUniqueValuesByColumnName(head, rows)).to.deep.equal(["bar"]);
            });
        });
        describe("setFilter", () => {
            const data = {
                headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                items: [
                    ["foo", "bar", "buz"]
                ]
            };

            it("should not update the filterObject property if params are invalid", async () => {
                wrapper = createWrapper({data});
                const copy = JSON.parse(JSON.stringify(wrapper.vm.filterObject));

                await wrapper.vm.$nextTick();
                wrapper.vm.setFilter();
                wrapper.vm.setFilter(null, "foo");
                wrapper.vm.setFilter("bar", "foo");
                wrapper.vm.setFilter(["bar"], undefined);
                expect(wrapper.vm.filterObject).to.deep.equal(copy);
            });

            it("should set the filter of the column with lower case values", async () => {
                wrapper = createWrapper({data});

                await wrapper.vm.$nextTick();
                wrapper.vm.setFilter(["Bar", "buz"], "foo");
                expect(wrapper.vm.filterObject).to.deep.equal({foo: {bar: true, buz: true}});
                expect(wrapper.vm.dropdownSelected.foo).to.deep.equal(["Bar", "buz"]);
            });

            it("should update the filterObject property", async () => {

                wrapper = shallowMount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {
                            headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                            items: [
                                ["foo", "bar", "buz"]
                            ]
                        }
                    }
                });

                await wrapper.vm.$nextTick();

                await wrapper.setData({
                    filterObject: {foo: {bar: true, buz: true}}
                });

                wrapper.vm.setFilter(["bar"], "foo");
                expect(wrapper.vm.filterObject).to.deep.equal({foo: {bar: true}});
            });

            it("should remove the filter of the column if nothing is selected", () => {
                wrapper = createWrapper({data});
                wrapper.vm.filterObject = {foo: {bar: true}, bar: {buz: true}};
                wrapper.vm.setFilter([], "foo");
                expect(wrapper.vm.filterObject).to.deep.equal({bar: {buz: true}});
            });
        });
        describe("remove row", () => {
            it("emits on remove", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            {name: "foo", index: 0, id: 0, idLayer: "layer0"}, {name: "bar", index: 1, id: 1, idLayer: "layer1"}, {name: "buz", index: 2, id: 2, idLayer: "layer2"}
                        ]
                    }
                });

                await wrapper.vm.$nextTick();

                wrapper.vm.remove(0);
                expect(wrapper.emitted("removeItem")).to.exist;
                expect(wrapper.emitted("removeItem")[0]).to.deep.equal([0, "layer0"]);
            });


        });
        describe("getFilteredRows", () => {
            it("should return an empty array if first param is not an object", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getFilteredRows(undefined)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows(null)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows(true)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows(false)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows("string")).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows(1234)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows([])).to.be.an("array").and.to.be.empty;
            });

            it("should return an empty array if the second param is not an array", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getFilteredRows({}, undefined)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, null)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, {})).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, true)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, false)).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, "string")).to.be.an("array").and.to.be.empty;
                expect(wrapper.vm.getFilteredRows({}, 1234)).to.be.an("array").and.to.be.empty;
            });

            it("should return an array of found elements", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });
                const filterObject = {foo: {bar: true}},
                    rows = [
                        {foo: "bar", fow: "wow"},
                        {foo: "baz", fow: "wow"}
                    ],
                    expected = [{foo: "bar", fow: "wow"}];

                await wrapper.vm.$nextTick();

                expect(wrapper.vm.getFilteredRows(filterObject, rows)).to.deep.equals(expected);
            });
            it("should return an array of found elements", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });
                const filterObject = {foo: {bar: true}, fow: {wow: true}},
                    rows = [
                        {foo: "bar", fow: "wow"},
                        {foo: "bar", fow: "pow"},
                        {foo: "baz", fow: "wow"}
                    ],
                    expected = [{foo: "bar", fow: "wow"}];

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getFilteredRows(filterObject, rows)).to.deep.equals(expected);
            });
            it("should return an empty array if no elements found", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            ["foo", "bar", "buz"]
                        ]
                    }
                });
                const filterObject = {foob: {bar: true}, foww: {wow: true}},
                    rows = [
                        {foo: "bar", fow: "wow"},
                        {foo: "bar", fow: "pow"},
                        {foo: "baz", fow: "wow"}
                    ];

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getFilteredRows(filterObject, rows)).to.be.an("array").and.to.be.empty;
            });
        });
        describe("checkTotalHint", () => {
            it("should return false if there is no hint text", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.checkTotalHint(true, true)).to.be.false;
                expect(wrapper.vm.checkTotalHint(false, true)).to.be.false;
            });

            it("should return false if the hint text is not string", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.checkTotalHint({hintText: {}})).to.be.false;
                expect(wrapper.vm.checkTotalHint({hintText: false})).to.be.false;
                expect(wrapper.vm.checkTotalHint({hintText: []})).to.be.false;
                expect(wrapper.vm.checkTotalHint({hintText: 0})).to.be.false;
                expect(wrapper.vm.checkTotalHint({hintText: undefined})).to.be.false;
            });

            it("should return false if the total data is not shown", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.checkTotalHint({hintText: "test"}, false)).to.be.false;
                expect(wrapper.vm.checkTotalHint({hintText: "test"}, false)).to.be.false;
            });

            it("should return true", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.checkTotalHint({hintText: "test"}, true)).to.be.true;
            });
        });
        describe("getTotalData", () => {
            it("should return empty array", async () => {
                wrapper = createWrapper();

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getTotalData(false)).to.deep.equal([]);
                expect(wrapper.vm.getTotalData({enabled: false})).to.deep.equal([]);
            });

            it("should return total data", async () => {
                wrapper = createWrapper();
                const data = {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            {foo: "Total", bar: 1, buz: 1},
                            {foo: "Total", bar: 2, buz: 2},
                            {foo: "Total", bar: "-", buz: "-"},
                            {foo: "Total", bar: 3, buz: 3}
                        ]
                    },
                    totalProp = {
                        enabled: true,
                        rowTitle: true,
                        hintText: ""
                    };

                await wrapper.setData({firstColumnName: "foo"});

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getTotalData(totalProp, data)).to.deep.equal(
                    ["common:shared.modules.table.total", 6, 6]
                );
            });

            it("should use the given row title in the given column", async () => {
                wrapper = createWrapper();
                const data = {
                    headers: [{name: "foo", index: 0}, {name: "bar", index: 1}],
                    items: [{foo: "a", bar: 1}, {foo: "a", bar: 2}]
                };

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getTotalData({enabled: true, rowTitle: true}, data, "Title", "foo")).to.deep.equal(["Title", 3]);
            });
        });
        describe("grouped rows", () => {
            const groupedData = {
                    headers: [{name: "Merkmal", index: 0}, {name: "2019", index: 1}, {name: "2018", index: 2}],
                    items: [
                        {group: "Lübeck", Merkmal: "weiblich", 2019: 1, 2018: 2},
                        {group: "Lübeck", Merkmal: "männlich", 2019: 3, 2018: 4},
                        {group: "Stormarn", Merkmal: "weiblich", 2019: 5, 2018: "-"},
                        {group: "Stormarn", Merkmal: "männlich", 2019: 7, 2018: 8}
                    ]
                },
                totalProp = {enabled: true, rowTitle: true};

            /**
             * Mounts the table with grouped data.
             * @param {Object} [props] Additional props.
             * @returns {Object} the wrapper.
             */
            function createGroupedWrapper (props) {
                return mount(TableComponent, {
                    global: {
                        plugins: [store]
                    },
                    props: {
                        data: groupedData,
                        groupBy: "group",
                        ...props
                    }
                });
            }

            it("should render one tbody with a rowgroup header per group", async () => {
                wrapper = createGroupedWrapper();
                await wrapper.vm.$nextTick();
                const groupHeaders = wrapper.findAll("tbody.row-group th[scope='rowgroup']");

                expect(groupHeaders.map(header => header.text())).to.deep.equal(["Lübeck", "Stormarn"]);
                expect(groupHeaders[0].attributes("colspan")).to.equal("3");
            });

            it("should render the first column as row header", async () => {
                wrapper = createGroupedWrapper();
                await wrapper.vm.$nextTick();
                const rowHeaders = wrapper.findAll("tbody.row-group th[scope='row']");

                expect(rowHeaders.map(header => header.text())).to.deep.equal(["weiblich", "männlich", "weiblich", "männlich"]);
            });

            it("should not render group headers without groupBy", () => {
                wrapper = createGroupedWrapper({groupBy: undefined});

                expect(wrapper.find("th[scope='rowgroup']").exists()).to.be.false;
                expect(wrapper.find("tbody th[scope='row']").exists()).to.be.false;
            });

            it("should only show the sort icon of the first column", async () => {
                wrapper = createGroupedWrapper({sortable: true});
                await wrapper.vm.$nextTick();

                expect(wrapper.findAll("thead .sortable-icon")).to.have.lengthOf(1);
            });

            it("should render one total row per value of the first column", async () => {
                wrapper = createGroupedWrapper({totalProp});
                await wrapper.setData({showTotalData: true});
                const totalRows = wrapper.findAll("tbody.row-group tr.fixed");

                expect(totalRows).to.have.lengthOf(2);
                expect(totalRows[0].find("th[scope='row']").text()).to.equal("weiblich");
            });

            describe("getItemGroups", () => {
                it("should group the items by the groupBy property and keep their index", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getItemGroups(groupedData.items).map(({label, rows}) => [label, rows.map(({idx}) => idx)])).to.deep.equal([
                        ["Lübeck", [0, 1]],
                        ["Stormarn", [2, 3]]
                    ]);
                });

                it("should return one group without label if groupBy is not set", () => {
                    wrapper = createGroupedWrapper({groupBy: undefined});
                    const groups = wrapper.vm.getItemGroups(groupedData.items);

                    expect(groups).to.have.lengthOf(1);
                    expect(groups[0].label).to.be.undefined;
                    expect(groups[0].rows).to.have.lengthOf(4);
                });

                it("should return an empty array for invalid items", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getItemGroups(undefined)).to.deep.equal([]);
                    expect(wrapper.vm.getItemGroups(null)).to.deep.equal([]);
                    expect(wrapper.vm.getItemGroups({})).to.deep.equal([]);
                });
            });

            describe("selected group", () => {
                const idData = {
                    headers: groupedData.headers,
                    items: groupedData.items.map(item => ({id: item.group, ...item}))
                };

                it("should mark the group header as selected if a row of the group is selected", async () => {
                    wrapper = createGroupedWrapper({data: idData, selectedRowIds: ["Stormarn"]});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.findAll("tr.group-header-row.selected-table-row").map(row => row.text())).to.deep.equal(["Stormarn"]);
                });
                it("should not mark a group header without selected rows", async () => {
                    wrapper = createGroupedWrapper({data: idData});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.find("tr.group-header-row.selected-table-row").exists()).to.be.false;
                    expect(wrapper.vm.isGroupSelected(undefined)).to.be.false;
                    expect(wrapper.vm.isGroupSelected({})).to.be.false;
                });
                it("should emit groupSelected with the first row of the clicked group header for clickable rows", async () => {
                    wrapper = createGroupedWrapper({data: idData, clickableRows: true});
                    await wrapper.vm.$nextTick();
                    const header = wrapper.findAll("tr.group-header-row")[1];

                    expect(header.classes()).to.include("selectable");
                    await header.trigger("click");

                    expect(wrapper.emitted("groupSelected")).to.deep.equal([[idData.items[2]]]);
                    expect(wrapper.emitted("rowSelected")).to.be.undefined;
                });
                it("should not emit groupSelected on clicking the group header if rows are not clickable", async () => {
                    wrapper = createGroupedWrapper({data: idData});
                    await wrapper.vm.$nextTick();

                    await wrapper.findAll("tr.group-header-row")[1].trigger("click");
                    wrapper.vm.selectGroup({rows: []});

                    expect(wrapper.emitted("groupSelected")).to.be.undefined;
                });
            });

            describe("groupHeaderColspans", () => {
                it("should return one cell for all columns if no column is selected", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.groupHeaderColspans).to.deep.equal({label: 3, selected: 0, rest: 0});
                });
                it("should split the group header at the selected column", async () => {
                    wrapper = createGroupedWrapper({selectMode: "column", selectedColumn: "2019", totalProp});
                    await wrapper.setData({showTotalData: true});
                    const headerRows = wrapper.findAll("tr.group-header-row");

                    expect(headerRows).to.have.lengthOf(3);
                    headerRows.forEach(row => {
                        expect(row.find("th").attributes("colspan")).to.equal("1");
                        expect(row.findAll("td").map(cell => cell.classes("selected"))).to.deep.equal([true, false]);
                    });
                });
                it("should not render a cell behind the last selected column", async () => {
                    wrapper = createGroupedWrapper({selectMode: "column", selectedColumn: "2018"});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.vm.groupHeaderColspans).to.deep.equal({label: 2, selected: 1, rest: 0});
                    expect(wrapper.findAll("tr.group-header-row")[0].findAll("td")).to.have.lengthOf(1);
                });
                it("should consider the column to remove rows", async () => {
                    wrapper = createGroupedWrapper({removable: true, selectedColumn: "2019"});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.vm.groupHeaderColspans).to.deep.equal({label: 2, selected: 1, rest: 1});
                });
                it("should not split the group header for unknown columns or the first column", async () => {
                    wrapper = createGroupedWrapper();
                    await wrapper.setProps({selectedColumn: "unknown"});
                    expect(wrapper.vm.groupHeaderColspans).to.deep.equal({label: 3, selected: 0, rest: 0});

                    await wrapper.setProps({selectedColumn: "Merkmal"});
                    expect(wrapper.vm.groupHeaderColspans).to.deep.equal({label: 3, selected: 0, rest: 0});
                });
            });

            describe("selected row header", () => {
                const selectionIcon = {icon: "bi-map", label: "Shown on the map"},
                    idData = {
                        headers: groupedData.headers,
                        items: groupedData.items.map(item => ({id: item.group, ...item}))
                    };

                it("should only mark the group header of the selected group and the rows with the selected row header", async () => {
                    wrapper = createGroupedWrapper({data: idData, selectedRowHeader: "weiblich", selectedRowIds: ["Stormarn"]});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.findAll("tr.selected-table-row").map(row => row.text())).to.deep.equal(["Stormarn"]);
                    expect(wrapper.findAll("tr.selected-row-header")).to.have.lengthOf(2);
                });
                it("should mark all rows of the selected group without a selected row header", async () => {
                    wrapper = createGroupedWrapper({data: idData, selectedRowIds: ["Stormarn"]});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.findAll("tr.selected-table-row")).to.have.lengthOf(3);
                });
                it("should not select invalid rows", () => {
                    wrapper = createGroupedWrapper({data: idData, selectedRowIds: ["Stormarn"]});

                    [undefined, null, {}].forEach(item => {
                        expect(wrapper.vm.isRowSelected(item)).to.be.false;
                    });
                });

                it("should mark the rows of all groups with the selected row header", async () => {
                    wrapper = createGroupedWrapper({selectedRowHeader: "weiblich", selectionIcon});
                    await wrapper.vm.$nextTick();
                    const rows = wrapper.findAll("tr.selected-row-header");

                    expect(rows.map(row => row.find("th").text())).to.deep.equal(["weiblich", "weiblich"]);
                    expect(rows[0].find("th i.bi-map").attributes("aria-label")).to.equal("Shown on the map");
                    expect(wrapper.findAll("tbody i.bi-map")).to.have.lengthOf(2);
                });
                it("should not mark rows without a selected row header or without groups", async () => {
                    wrapper = createGroupedWrapper({selectionIcon});
                    await wrapper.vm.$nextTick();
                    expect(wrapper.find("tr.selected-row-header").exists()).to.be.false;
                    expect(wrapper.vm.isRowHeaderSelected(undefined)).to.be.false;
                    wrapper.unmount();

                    wrapper = createGroupedWrapper({groupBy: undefined, selectedRowHeader: "weiblich", selectionIcon});
                    await wrapper.vm.$nextTick();
                    expect(wrapper.find("tr.selected-row-header").exists()).to.be.false;
                });
                it("should show the selection icon in the header of the selected column only", async () => {
                    wrapper = createGroupedWrapper({selectMode: "column", selectedColumn: "2019", selectionIcon});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.findAll("thead th").map(header => header.find("i.bi-map").exists())).to.deep.equal([false, true, false]);
                });
                it("should not show an icon without selectionIcon", async () => {
                    wrapper = createGroupedWrapper({selectMode: "column", selectedColumn: "2019", selectedRowHeader: "weiblich"});
                    await wrapper.vm.$nextTick();

                    expect(wrapper.find("table i.bi").exists()).to.be.false;
                });
                it("should render the row headers of clickable rows as buttons emitting rowSelected", async () => {
                    wrapper = createGroupedWrapper({clickableRows: true, selectedRowHeader: "weiblich"});
                    await wrapper.vm.$nextTick();
                    const buttons = wrapper.findAll("th[scope='row'] button");

                    expect(buttons.map(button => button.attributes("aria-pressed"))).to.deep.equal(["true", "false", "true", "false"]);
                    await buttons[1].trigger("click");

                    expect(wrapper.emitted("rowSelected")).to.deep.equal([[groupedData.items[1]]]);
                });
                it("should not render buttons if the rows are not clickable", async () => {
                    wrapper = createGroupedWrapper();
                    await wrapper.vm.$nextTick();

                    expect(wrapper.vm.isRowHeaderButton("Merkmal")).to.be.false;
                    expect(wrapper.find("th[scope='row'] button").exists()).to.be.false;
                });
            });

            describe("getGroupSortedItems", () => {
                it("should sort the groups descending and keep the order within a group", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getGroupSortedItems(groupedData.items, "desc").map(item => item.group + item.Merkmal)).to.deep.equal([
                        "Stormarnweiblich", "Stormarnmännlich", "Lübeckweiblich", "Lübeckmännlich"
                    ]);
                });

                it("should sort the groups ascending", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getGroupSortedItems([...groupedData.items].reverse(), "asc").map(item => item.group)).to.deep.equal([
                        "Lübeck", "Lübeck", "Stormarn", "Stormarn"
                    ]);
                });

                it("should sort by group in getSortedItems regardless of the sorted column", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getSortedItems(groupedData.items, "2019", "desc").map(item => item.group)).to.deep.equal([
                        "Stormarn", "Stormarn", "Lübeck", "Lübeck"
                    ]);
                });
            });

            describe("isColumnSortable", () => {
                it("should return true only for the first column of grouped tables", () => {
                    wrapper = createGroupedWrapper({sortable: true});

                    expect(wrapper.vm.isColumnSortable(0)).to.be.true;
                    expect(wrapper.vm.isColumnSortable(1)).to.be.false;
                });

                it("should return true for all columns of ungrouped tables and false if not sortable", () => {
                    wrapper = createGroupedWrapper({sortable: true, groupBy: undefined});

                    expect(wrapper.vm.isColumnSortable(1)).to.be.true;
                    wrapper.unmount();
                    wrapper = createGroupedWrapper({sortable: false});
                    expect(wrapper.vm.isColumnSortable(0)).to.be.false;
                });
            });

            describe("getCellTag", () => {
                it("should return th for the row header column of grouped tables", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getCellTag("Merkmal")).to.equal("th");
                    expect(wrapper.vm.getCellTag("2019")).to.equal("td");
                });

                it("should return td without groupBy or for invalid column names", () => {
                    wrapper = createGroupedWrapper();
                    [undefined, null, ""].forEach(columnName => {
                        expect(wrapper.vm.getCellTag(columnName)).to.equal("td");
                    });
                    wrapper.unmount();

                    wrapper = createGroupedWrapper({groupBy: undefined});
                    expect(wrapper.vm.getCellTag("Merkmal")).to.equal("td");
                });
            });

            describe("rowHeaderColumn", () => {
                it("should return the first visible column of the data", () => {
                    wrapper = createGroupedWrapper();
                    expect(wrapper.vm.rowHeaderColumn).to.equal("Merkmal");
                    wrapper.unmount();

                    wrapper = createGroupedWrapper({data: {headers: [{name: "id", index: 0, visible: false}, {name: "Merkmal", index: 1}], items: []}});
                    expect(wrapper.vm.rowHeaderColumn).to.equal("Merkmal");
                });

                it("should return undefined without groupBy or headers", () => {
                    wrapper = createGroupedWrapper({groupBy: undefined});
                    expect(wrapper.vm.rowHeaderColumn).to.be.undefined;
                    wrapper.unmount();

                    wrapper = createGroupedWrapper({data: {headers: [], items: []}});
                    expect(wrapper.vm.rowHeaderColumn).to.be.undefined;
                });
            });

            describe("reordered columns", () => {
                const [rowHeader, firstYear, secondYear] = groupedData.headers;

                it("should keep the selection icon and the button in the row header column", async () => {
                    wrapper = createGroupedWrapper({
                        clickableRows: true,
                        selectedRowHeader: "weiblich",
                        selectionIcon: {icon: "bi-map", label: "Shown on the map"}
                    });
                    await wrapper.setData({draggableHeader: [firstYear, rowHeader, secondYear]});
                    const rows = wrapper.findAll("tr.selected-row-header");

                    expect(rows).to.have.lengthOf(2);
                    rows.forEach(row => {
                        const cells = row.findAll("th, td");

                        expect(cells.map(cell => cell.find("i.bi-map").exists())).to.deep.equal([false, true, false]);
                        expect(cells.map(cell => cell.find("button").exists())).to.deep.equal([false, true, false]);
                        expect(cells[1].element.tagName).to.equal("TH");
                    });
                });

                it("should keep one total row per value of the row header column", async () => {
                    wrapper = createGroupedWrapper({totalProp});
                    await wrapper.setData({showTotalData: true, draggableHeader: [firstYear, rowHeader, secondYear]});

                    expect(wrapper.vm.totalRows).to.deep.equal([[6, "weiblich", 2], [10, "männlich", 12]]);
                    expect(wrapper.findAll("tr.fixed th[scope='row']").map(header => header.text())).to.deep.equal(["weiblich", "männlich"]);
                });

                it("should not show the selection icon if the row header column is hidden", async () => {
                    wrapper = createGroupedWrapper({selectedRowHeader: "weiblich", selectionIcon: {icon: "bi-map", label: "Shown on the map"}});
                    await wrapper.setData({draggableHeader: [firstYear, secondYear]});

                    expect(wrapper.find("tbody i.bi-map").exists()).to.be.false;
                    expect(wrapper.find("th[scope='row']").exists()).to.be.false;
                });
            });

            describe("getGroupedTotalData", () => {
                it("should return one total row per value of the first column", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getGroupedTotalData(totalProp, groupedData)).to.deep.equal([
                        ["weiblich", 6, 2],
                        ["männlich", 10, 12]
                    ]);
                });

                it("should return an empty array for invalid data", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.getGroupedTotalData(totalProp, undefined)).to.deep.equal([]);
                    expect(wrapper.vm.getGroupedTotalData(totalProp, {headers: [], items: []})).to.deep.equal([]);
                    expect(wrapper.vm.getGroupedTotalData(false, groupedData)).to.deep.equal([]);
                });
            });

            describe("editedTable", () => {
                it("should keep the group property of the items", () => {
                    wrapper = createGroupedWrapper();

                    expect(wrapper.vm.editedTable.items.map(item => item.group)).to.deep.equal(["Lübeck", "Lübeck", "Stormarn", "Stormarn"]);
                });

                it("should not add the group property without groupBy", () => {
                    wrapper = createGroupedWrapper({groupBy: undefined});

                    expect(wrapper.vm.editedTable.items.some(item => "group" in item)).to.be.false;
                });
            });
        });
        describe("selectColumn", () => {
            const data = {
                headers: [{name: "region", index: 0}, {name: "2020", index: 1}, {name: "2021", index: 2}],
                items: [{region: "Hamburg", 2020: 1, 2021: 2}]
            };

            it("should preserve the selected column without emitting an update on mount or remount", async () => {
                const props = {data, selectMode: "column", selectedColumn: "2021"};

                wrapper = createWrapper(props);
                await wrapper.vm.$nextTick();
                expect(wrapper.find("th.selected").text()).to.equal("2021");
                expect(wrapper.emitted("update:selectedColumn")).to.be.undefined;

                wrapper.unmount();
                wrapper = createWrapper(props);
                await wrapper.vm.$nextTick();
                expect(wrapper.find("th.selected").text()).to.equal("2021");
                expect(wrapper.emitted("update:selectedColumn")).to.be.undefined;
            });

            it("should request the first selectable column on mount if no selection is provided", () => {
                wrapper = createWrapper({data, selectMode: "column"});

                expect(wrapper.emitted("update:selectedColumn")).to.deep.equal([["2020"]]);
            });

            it("should emit a clicked column and wait for the parent to update the selection", async () => {
                wrapper = createWrapper({data, selectMode: "column", selectedColumn: "2020"});
                await wrapper.vm.$nextTick();
                await wrapper.findAll("th")[2].trigger("click");

                expect(wrapper.emitted("update:selectedColumn")).to.deep.equal([["2021"]]);
                expect(wrapper.find("th.selected").text()).to.equal("2020");

                await wrapper.setProps({selectedColumn: "2021"});

                expect(wrapper.find("th.selected").text()).to.equal("2021");
                expect(wrapper.vm.getClassForSelectedColumn(2)).to.equal("selected");
                expect(wrapper.vm.getClassForSelectedColumn(1)).to.equal("");
                expect(wrapper.emitted("update:selectedColumn")).to.have.lengthOf(1);
            });

            it("should not emit for the first column, missing columns or disabled column selection", async () => {
                wrapper = createWrapper({data, selectMode: "column", selectedColumn: "2021"});
                wrapper.vm.selectColumn(data.headers[0], 0);
                wrapper.vm.selectColumn(undefined, 1);
                await wrapper.setProps({selectMode: false});
                wrapper.vm.selectColumn("2020", 1);

                expect(wrapper.emitted("update:selectedColumn")).to.be.undefined;
            });
        });
        describe("lazyRows", () => {
            const scrollIntoView = sinon.spy(),
                originalScrollIntoView = Element.prototype.scrollIntoView;
            let originalObserver, observers;

            const data = {
                headers: [{name: "foo", index: 0}, {name: "bar", index: 1}],
                items: Array.from({length: 450}, (_, index) => ({id: `row-${index}`, foo: index, bar: index}))
            };

            /**
             * Counts the rendered rows without the row marking the end.
             * @returns {Number} The number of rows.
             */
            function countRows () {
                return wrapper.findAll("tbody tr").length - (wrapper.vm.hasMoreRows ? 1 : 0);
            }

            beforeEach(() => {
                originalObserver = globalThis.IntersectionObserver;
                observers = [];
                globalThis.IntersectionObserver = function IntersectionObserver (callback) {
                    const observer = {callback, observe: sinon.spy(), unobserve: sinon.spy(), disconnect: sinon.spy()};

                    observers.push(observer);
                    return observer;
                };
            });
            afterEach(() => {
                wrapper.unmount();
                wrapper = null;
                scrollIntoView.resetHistory();
                Element.prototype.scrollIntoView = originalScrollIntoView;
                globalThis.IntersectionObserver = originalObserver;
            });

            it("should render all rows and not observe anything by default", async () => {
                wrapper = createWrapper({data});
                await wrapper.vm.$nextTick();

                expect(countRows()).to.equal(450);
                expect(observers).to.have.lengthOf(0);
            });
            it("should render the first rows and add further rows at the end of the table", async () => {
                wrapper = createWrapper({data, lazyRows: true});
                await wrapper.vm.$nextTick();
                expect(countRows()).to.equal(200);

                observers.at(-1).callback([{isIntersecting: true}]);
                await wrapper.vm.$nextTick();
                expect(countRows()).to.equal(400);

                observers.at(-1).callback([{isIntersecting: true}]);
                await wrapper.vm.$nextTick();
                expect(countRows()).to.equal(450);
                expect(wrapper.vm.hasMoreRows).to.be.false;
                expect(observers.at(-1).disconnect.calledOnce).to.be.true;
            });
            it("should render the rows up to a selected row", async () => {
                wrapper = createWrapper({data, lazyRows: true});
                await wrapper.setProps({selectedRowIds: ["row-300"]});

                expect(wrapper.find("tr.selected-table-row").exists()).to.be.true;
                expect(countRows()).to.equal(450);
            });
            it("should not render further rows for unknown or already rendered selected rows", async () => {
                wrapper = createWrapper({data, lazyRows: true});
                await wrapper.setProps({selectedRowIds: ["unknown"]});
                expect(countRows()).to.equal(200);

                await wrapper.setProps({selectedRowIds: ["row-1"]});
                expect(countRows()).to.equal(200);

                await wrapper.setProps({selectedRowIds: []});
                expect(countRows()).to.equal(200);
            });
            it("should render all rows if the total is shown", async () => {
                wrapper = createWrapper({data, lazyRows: true, totalProp: {enabled: true, rowTitle: true}});
                Element.prototype.scrollIntoView = scrollIntoView;
                wrapper.vm.toggleShowTotalData(false);
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.hasMoreRows).to.be.false;
                expect(scrollIntoView.calledOnce).to.be.true;
            });
            it("should start with the first rows again if the data changes", async () => {
                wrapper = createWrapper({data, lazyRows: true});
                wrapper.vm.renderRows(450);
                await wrapper.setProps({data: {...data, items: [...data.items]}});

                expect(countRows()).to.equal(200);
            });
            it("should not render less rows and ignore the count without lazy rows", () => {
                wrapper = createWrapper({data, lazyRows: true});
                wrapper.vm.renderRows(10);
                expect(wrapper.vm.renderedRowCount).to.equal(200);
                wrapper.unmount();

                wrapper = createWrapper({data});
                wrapper.vm.renderRows(400);
                expect(wrapper.vm.renderedRowCount).to.equal(200);
            });
            it("should not fail for empty data", async () => {
                wrapper = createWrapper({data: {headers: [], items: []}, lazyRows: true, selectedRowIds: ["row-1"]});
                await wrapper.vm.$nextTick();

                expect(wrapper.vm.hasMoreRows).to.be.false;
                expect(observers).to.have.lengthOf(0);
            });
        });
        describe("selectRow", () => {
            it("should neither emit nor select if rows are not selectable or clickable", () => {
                wrapper = createWrapper();
                wrapper.vm.selectRow({foo: "bar"});

                expect(wrapper.emitted("rowSelected")).to.be.undefined;
                expect(wrapper.vm.selectedRow).to.equal("");
            });
            it("should select the row and emit rowSelected in the select mode row", () => {
                const row = {foo: "bar"};

                wrapper = createWrapper({selectMode: "row", runSelectRowOnMount: false});
                wrapper.vm.selectRow(row);

                expect(wrapper.emitted("rowSelected")).to.deep.equal([[row]]);
                expect(wrapper.vm.selectedRow).to.deep.equal(row);
            });
            it("should emit rowSelected without selecting the row for clickable rows in another select mode", () => {
                const row = {foo: "bar"};

                wrapper = createWrapper({selectMode: "column", clickableRows: true});
                wrapper.vm.selectRow(row);

                expect(wrapper.emitted("rowSelected")).to.deep.equal([[row]]);
                expect(wrapper.vm.selectedRow).to.equal("");
            });
        });

        describe("scrollToSelectedRow", () => {
            it("should scroll smoothly to the selected row and center it", () => {
                const scrollSpy = sinon.spy();

                wrapper = createWrapper();
                sinon.stub(wrapper.vm.$refs.table, "querySelector").returns({scrollIntoView: scrollSpy});
                wrapper.vm.scrollToSelectedRow();

                expect(wrapper.vm.$refs.table.querySelector.calledOnceWith("tbody > tr.selected-table-row")).to.be.true;
                expect(scrollSpy.calledOnceWith({behavior: "smooth", block: "center"})).to.be.true;
            });
            it("should not throw if no row is selected", () => {
                wrapper = createWrapper();
                sinon.stub(wrapper.vm.$refs.table, "querySelector").returns(null);

                expect(() => wrapper.vm.scrollToSelectedRow()).not.to.throw();
            });
            it("should scroll to the selected row when the selected row ids change", async () => {
                wrapper = createWrapper();
                await wrapper.vm.$nextTick();
                const scrollStub = sinon.stub(wrapper.vm, "scrollToSelectedRow");

                await wrapper.setProps({selectedRowIds: ["row-1"]});
                await wrapper.vm.$nextTick();

                expect(scrollStub.calledOnce).to.be.true;
            });
            it("should scroll to the selected row on mount, e.g. for a table opened in a modal", async () => {
                const scrollSpy = sinon.spy(TableComponent.methods, "scrollToSelectedRow");

                wrapper = createWrapper({
                    data: {headers: [{name: "foo", index: 0}], items: [{id: "row-1", foo: "first row"}]},
                    selectedRowIds: ["row-1"]
                });
                expect(scrollSpy.notCalled).to.be.true;
                await wrapper.vm.$nextTick();

                expect(scrollSpy.calledOnce).to.be.true;
                expect(wrapper.find("tr.selected-table-row").exists()).to.be.true;
                scrollSpy.restore();
            });
        });

        describe("getClassForSelectedColumn", () => {
            it("should return an empty string", async () => {
                wrapper = createWrapper({
                    data: {
                        headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                        items: [
                            {foo: "Total", bar: 1, buz: 1},
                            {foo: "Total", bar: 2, buz: 2},
                            {foo: "Total", bar: 3, buz: 3}
                        ]
                    }
                });

                await wrapper.vm.$nextTick();
                expect(wrapper.vm.getClassForSelectedColumn(0)).to.be.equal("");
            });
            it("should return an string containing 'selected'", async () => {
                // eslint-disable-next-line no-shadow
                const wrapper = shallowMount(TableComponent, {
                    props: {
                        data: {
                            headers: [{name: "foo", index: 0}, {name: "bar", index: 1}, {name: "buz", index: 2}],
                            items: [
                                {foo: "Total", bar: 1, buz: 1},
                                {foo: "Total", bar: 2, buz: 2},
                                {foo: "Total", bar: 3, buz: 3}
                            ]
                        }
                    },
                    global: {
                        plugins: [store, pinia]
                    }
                });

                await wrapper.vm.$nextTick();
                await wrapper.setProps({selectedColumn: "foo"});
                expect(wrapper.vm.getClassForSelectedColumn(0)).to.be.equal("selected");
            });
        });
        describe("fullView", () => {
            let layerPillsMock, footerMock, tableRowMock;

            beforeEach(() => {
                layerPillsMock = {style: {display: ""}};
                footerMock = {style: {display: ""}};
                tableRowMock = {
                    classList: {
                        add: sinon.stub(),
                        remove: sinon.stub()
                    },
                    cells: [
                        {classList: {add: sinon.stub(), remove: sinon.stub()}},
                        {classList: {add: sinon.stub(), remove: sinon.stub()}}
                    ]
                };

                sinon.stub(document, "getElementById").callsFake((id) => {
                    if (id === "layer-pills") {
                        return layerPillsMock;
                    }
                    if (id === "module-portal-footer") {
                        return footerMock;
                    }
                    return null;
                });

                wrapper = shallowMount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {
                            headers: ["foo"],
                            items: [["bar"]]
                        },
                        fullViewEnabled: true
                    }
                });

                Object.defineProperty(wrapper.vm.$refs, "headerRow", {
                    value: tableRowMock,
                    configurable: true
                });
            });
            it("should hide footer on switch to fullView", () => {
                const fullViewSpy = sinon.spy(wrapper.vm, "fullView"),
                    footer = document.getElementById("module-portal-footer");

                wrapper.vm.fullView();

                expect(fullViewSpy.calledOnce).to.be.true;
                expect(footer.style.display).to.equal("none");
                expect(wrapper.vm.fullViewActivated).to.be.true;
            });
            it("should hide layerPills on switch to fullView", () => {
                const fullViewSpy = sinon.spy(wrapper.vm, "fullView"),
                    layerPills = document.getElementById("layer-pills");

                wrapper.vm.fullView();

                expect(fullViewSpy.calledOnce).to.be.true;
                expect(layerPills.style.display).to.equal("none");
                expect(wrapper.vm.fullViewActivated).to.be.true;
            });
            it("should show footer and layerPills after two fullView() calls", async () => {
                const fullViewSpy = sinon.spy(wrapper.vm, "fullView"),
                    layerPills = document.getElementById("layer-pills"),
                    footer = document.getElementById("module-portal-footer");

                wrapper.vm.fullView();

                await wrapper.vm.$nextTick();

                wrapper.vm.fullView();

                expect(fullViewSpy.calledTwice).to.be.true;
                expect(layerPills.style.display).to.equal("");
                expect(footer.style.display).to.equal("");
                expect(wrapper.vm.fullViewActivated).to.be.false;
            });
            describe("fullscreen DOM manipulation", () => {
                beforeEach(async () => {
                    wrapper.unmount();
                    wrapper = shallowMount(TableComponent, {
                        global: {
                            plugins: [store, pinia]
                        },
                        props: {
                            data: {
                                headers: [{name: "foo", index: 0}, {name: "bar", index: 1}],
                                items: [{foo: "a", bar: "b"}]
                            },
                            fullViewEnabled: true
                        }
                    });
                    await wrapper.vm.$nextTick();
                });

                it("should change classes of the table-Cells when fullView() is executed", () => {
                    const headerRow = wrapper.vm.$refs.headerRow;

                    wrapper.vm.fullView();

                    Array.from(headerRow.cells).forEach((cell) => {
                        expect(cell.classList.contains("fixedWidth")).to.be.false;
                    });

                    expect(headerRow.classList.contains("fullscreen-tr")).to.be.true;

                });
                it("should add 'fullscreen-tr' class to tableRow when clientWidth is <= 1280", () => {

                    sinon.stub(document.body, "clientWidth").value(1280);

                    const headerRow = wrapper.vm.$refs.headerRow;

                    wrapper.vm.fullView();

                    expect(headerRow.classList.contains("fullscreen-tr")).to.be.true;
                });
            });
            it("should call setCurrentMenuWidth with correct arguments when fullView is activated", () => {
                const setCurrentMenuWidthStub = sinon.stub(wrapper.vm, "setCurrentMenuWidth");

                wrapper.vm.fullView();

                expect(setCurrentMenuWidthStub.calledOnce).to.be.true;
                expect(setCurrentMenuWidthStub.calledWith({
                    type: secondaryMenu,
                    attributes: {width: 95}
                })).to.be.true;
            });
            it("should reset everything if fullView was active and then gets called with unmounted=true", async () => {
                sinon.stub(document.body, "clientWidth").value(1280);
                const fullViewSpy = sinon.spy(wrapper.vm, "fullView"),
                    layerPills = document.getElementById("layer-pills"),
                    footer = document.getElementById("module-portal-footer"),
                    setCurrentMenuWidthStub = sinon.stub(wrapper.vm, "setCurrentMenuWidth"),
                    toggleMenuStub = sinon.stub(wrapper.vm, "toggleMenu");

                wrapper.vm.fullView();

                await wrapper.vm.$nextTick();

                wrapper.vm.fullView(true);

                expect(setCurrentMenuWidthStub.calledTwice).to.be.true;
                expect(setCurrentMenuWidthStub.getCall(1).args[0]).to.deep.equal({
                    type: secondaryMenu,
                    attributes: {width: 25}
                });
                expect(layerPills.style.display).to.equal("");
                expect(footer.style.display).to.equal("");
                expect(fullViewSpy.calledTwice).to.be.true;
                expect(toggleMenuStub.calledOnce).to.be.true;
            });
            it("should render the full view button when fullViewEnabled is true", () => {
                const flatButton = wrapper.findComponent({name: "FlatButton"});

                expect(flatButton.exists()).to.be.true;
            });
            it("should not render the full view button when fullViewEnabled is false", async () => {
                await wrapper.setProps({fullViewEnabled: false});

                const flatButton = wrapper.findComponent({name: "FlatButton"});

                expect(flatButton.exists()).to.be.false;
            });
        });
        describe("isFixedRow", () => {
            it("should match only the row id", () => {
                wrapper = createWrapper({
                    data: {headers: [{name: "region", index: 0}, {name: "value", index: 1}], items: []},
                    fixedRow: {name: "Reference"}
                });

                expect(wrapper.vm.isFixedRow({id: "Reference", region: "Other"})).to.be.true;
                expect(wrapper.vm.isFixedRow({id: "other-id", region: "Other", value: "Reference"})).to.be.false;
                expect(wrapper.vm.isFixedRow({region: "Reference"})).to.be.false;
            });
            it("should reject invalid rows and missing reference or column names", async () => {
                wrapper = createWrapper({
                    data: {headers: [{name: "region", index: 0}], items: []},
                    fixedRow: {name: "Reference"}
                });

                expect(wrapper.vm.isFixedRow(undefined)).to.be.false;
                expect(wrapper.vm.isFixedRow(null)).to.be.false;
                expect(wrapper.vm.isFixedRow({})).to.be.false;
                await wrapper.setProps({fixedRow: {}});
                expect(wrapper.vm.isFixedRow({id: "Reference"})).to.be.false;
            });
        });
        describe("getFixedRowTitle", () => {
            it("should return undefined", () => {
                wrapper = createWrapper();
                const title = wrapper.vm.getFixedRowTitle("origin");

                expect(title).to.be.undefined;
            });

            it("should return the title", async () => {
                wrapper = mount(TableComponent, {
                    global: {
                        plugins: [store, pinia]
                    },
                    props: {
                        data: {
                            headers: [{name: "foo", index: 0}]
                        },
                        fixedRow: {
                            name: "column",
                            title: "title"
                        },
                        enableSettings: true
                    }
                });
                const title = wrapper.vm.getFixedRowTitle("column");

                expect(title).to.be.equal("title");
            });
        });
    });
});
