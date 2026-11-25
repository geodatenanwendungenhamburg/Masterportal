<script>
import {mapGetters} from "vuex";
import draggable from "vuedraggable";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";
import localeCompare from "@shared/js/utils/localeCompare.js";
import FlatButton from "@shared/modules/buttons/components/FlatButton.vue";
import ExportButtonCSV from "@shared/modules/buttons/components/ExportButtonCSV.vue";
import IconButton from "@shared/modules/buttons/components/IconButton.vue";
import isObject from "@shared/js/utils/isObject.js";
import thousandsSeparator from "@shared/js/utils/thousandsSeparator.js";
import {isPhoneNumber, getPhoneNumberAsWebLink} from "@shared/js/utils/isPhoneNumber.js";
import {isWebLink} from "@shared/js/utils/urlHelper.js";
import {isEmailAddress} from "@shared/js/utils/isEmailAddress.js";
import ExportButtonGeoJSON from "@shared/modules/buttons/components/ExportButtonGeoJSON.vue";
import GeoJSON from "ol/format/GeoJSON.js";
import getNumberFormat from "@shared/js/utils/getNumberFormat.js";
import {mapActions, mapState} from "pinia";
import observeVisibility from "@shared/js/utils/observeVisibility.js";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

const lazyRowChunkSize = 200;

/**
 * TableComponent: A variable component to show data in a table.
 * @module shared/modules/table/TableComponent
 * @vue-prop {Array} additionalColumnsForDownload - can be used to provide additional columns for downloading the table data.
 * @vue-prop {Object|Boolean} exportData - can be used to define the csv-data to be exported manually.
 * @vue-prop {Object} data - is the data to be presented in the table.
 * @vue-prop {Boolean} dynamicColumnTable - can be set to true to make the columns of the tableComponent dynamically alterable by the user.
 * @vue-prop {String|Boolean} hits - can be set to display the amount of data entries of the table. The information is put above the table. If filled with a string, said string will be the prefix of the display of entries of the table.
 * @vue-prop {Boolean} showHeader - defaults to true and can be set false to not display the header, thus hiding any information about the columns of the table and only showing raw data.
 * @vue-prop {Boolean} sortable - can be set to true to make the singular columns of the tableComponent sortable.
 * @vue-prop {Boolean} fullViewEnabled - if set to true, a toggle-button will be displayed above the table that can enlarge the menu to 95% viewwidth for better readability of big tables.
 * @vue-prop {Boolean} enableSettings - if set to true, a button is displayed above the table that will open a dropdown menu where the columns of the table can be set to be displayed or hidden, stickied or moved.
 * @vue-prop {Boolean} filterable - if set to true, each column-header will be clickable, revealing a dropdown menu in which you can filter the table to only display the rows with a specific value in said column.
 * @vue-prop {String} fontSize - can be set to small or medium, changing the fontSize of the entire table. Default is medium.
 * @vue-prop {String} title - sets the title of the table, to be displayed above the table.
 * @vue-prop {Boolean} downloadable - if set to true, a button will be displayed that enables a download of the tables data.
 * @vue-prop {Array} downloadFormat - can be used to set the download format, default is csv.
 * @vue-prop {String} exportFileName - sets the name of the downloaded file.
 * @vue-prop {String} id - can be used to set the id of the encapsulating div, default is tableId.
 * @vue-prop {String} tableClass - can be set to use custom classes to the div encapsulating the table.
 * @vue-prop {Object} fixedColumnWithOrder - fixes a column at a given position and disables editing column settings.
 * @vue-prop {Object} fixedRow - fixes the row whose id matches fixedRow.name at the top of the table.
 * @vue-prop {Object} fixedBottomData - can be used for the data only shown in bottom of table.
 * @vue-prop {String|Boolean} selectMode - can be set with "row" or "column" to allow to click a whole row or column in table.
 * @vue-prop {String} selectedColumn - externally selected column name. Emits update:selectedColumn on selection; requests the first selectable column on mount only if no selection is provided.
 * @vue-prop {Object|Boolean} totalProp - can be used to set the total count information of data.
 * @vue-prop {Boolean} sortByNumericValue  - optional, defaults to false. If set to true, data elements are compared by their parsed numeric value when user triggers sorting. By default, they are sorted by their string value.
 * @vue-prop {Boolean} sortAlphanumerical - if set to true, the sorting will be alphanumerical.
 * @vue-prop {String|Number|Boolean} maxDecimalPlaces - if set, this will restrict the entries of the table to a fixed number of decimal digits.
 * @vue-prop {Boolean} removable - if set to true, rows of the tableComponent can be removed from view through a small x left of the row.
 * @vue-prop {String|Number} maxAttributesToShow - limits the amount of attributes shown in the tableComponent, it defaults to 30.
 * @vue-prop {Boolean} runSelectRowOnMount - if set to true, the first row of the table will be selected on mounting of tableComponent. Defaults to true.
 * @vue-prop {Boolean} runSelectOnHover - if set to true, tableComponent emits rowOnHover event on hover over row, only if selectMode is "row".
 * @vue-prop {Object} sorting - can be used to set the sorting of the table externally (e.g. {columnName: street, order: asc}). [order can be origin, desc or asc]
 * @vue-prop {Boolean} manualSorting - if set to true, the sorting of the table is handled externally. Setting this to true requires the sorting prop to be set and the update:sorting event to be handled externally.
 * @vue-prop {Array} selectedRowIds - array of data item ids; rows that match the item.id are styled as selected. The table scrolls smoothly to the selected row when the ids change.
 * @vue-prop {Boolean} clickableRows - if set to true, the rows show a pointer cursor and emit rowSelected on click, independent of selectMode.
 * @vue-prop {String} groupBy - optional name of an item property whose value groups the rows. Each group is rendered with its own group header row, the first column is used as row header, sorting is done by group and the total is calculated per value of the first column.
 * @vue-prop {Boolean} lazyRows - if set to true, only the first rows are rendered and further rows are added when scrolling to the end of the table. Improves the performance of big tables.
 * @vue-prop {String} selectedRowHeader - optional value of the first column in grouped tables. The rows of all groups with this value are styled as selected. The rows matching selectedRowIds are then only marked by their group header.
 * @vue-prop {Object} selectionIcon - optional icon shown in the header of the selected column and in the row headers matching selectedRowHeader, e.g. {icon: "bi-map", label: "Shown on the map"}.
 * @vue-prop {Boolean} modalViewEnabled - if set to true, a button is displayed that emits toggleModalView to open or close the table in a modal.
 * @vue-prop {Boolean} modalViewOpened - if set to true, the modal view button is displayed as close button, e.g. for the table shown inside the modal.
 * @vue-prop {Boolean} compactActions - if set to true, the reset button is displayed as round icon button without text.
 */
export default {
    name: "TableComponent",
    components: {
        Draggable: draggable,
        DropdownAutocomplete,
        FlatButton,
        ExportButtonCSV,
        ExportButtonGeoJSON,
        IconButton
    },
    props: {
        additionalColumnsForDownload: {
            type: Array,
            required: false,
            default () {
                return [];
            }
        },
        exportData: {
            type: [Object, Boolean],
            required: false,
            default: false
        },
        data: {
            type: Object,
            required: true
        },
        dynamicColumnTable: {
            type: Boolean,
            required: false,
            default: false
        },
        hits: {
            type: [String, Boolean],
            required: false,
            default: false
        },
        showHeader: {
            type: Boolean,
            required: false,
            default: true
        },
        sortable: {
            type: Boolean,
            required: false,
            default: false
        },
        fullViewEnabled: {
            type: Boolean,
            required: false,
            default: false
        },
        enableSettings: {
            type: Boolean,
            required: false,
            default: false
        },
        filterable: {
            type: Boolean,
            required: false,
            default: false
        },
        fontSize: {
            type: String,
            required: false,
            default: "medium"
        },
        title: {
            type: [String, Boolean],
            required: false,
            default: false
        },
        downloadable: {
            type: Boolean,
            required: false,
            default: false
        },
        downloadFormat: {
            type: Array,
            required: false,
            default: () => ["csv"]
        },
        exportFileName: {
            type: [String, Boolean],
            required: false,
            default: false
        },
        id: {
            type: String,
            required: false,
            default: "tableId"
        },
        tableClass: {
            type: String,
            required: false,
            default: ""
        },
        fixedColumnWithOrder: {
            type: Object,
            required: false,
            default: undefined
        },
        fixedRow: {
            type: Object,
            required: false,
            default: undefined
        },
        fixedBottomData: {
            type: Object,
            required: false,
            default: undefined
        },
        selectMode: {
            type: [String, Boolean],
            required: false,
            default: false
        },
        selectedColumn: {
            type: String,
            required: false,
            default: undefined
        },
        totalProp: {
            type: [Object, Boolean],
            required: false,
            default: false
        },
        sortByNumericValue: {
            type: Boolean,
            required: false,
            default: false
        },
        sortAlphanumerical: {
            type: Boolean,
            required: false,
            default: false
        },
        maxDecimalPlaces: {
            type: [Number, Boolean],
            required: false,
            default: false
        },
        removable: {
            type: [Number, Boolean],
            required: false,
            default: false
        },
        maxAttributesToShow: {
            type: Number,
            default: 30
        },
        runSelectRowOnMount: {
            type: Boolean,
            required: false,
            default: true
        },
        runSelectOnHover: {
            type: Boolean,
            required: false,
            default: false
        },
        sorting: {
            type: Object,
            required: false,
            default: undefined
        },
        manualSorting: {
            type: Boolean,
            required: false,
            default: false
        },
        selectedRowIds: {
            type: Array,
            required: false,
            default: () => []
        },
        clickableRows: {
            type: Boolean,
            required: false,
            default: false
        },
        groupBy: {
            type: String,
            required: false,
            default: ""
        },
        lazyRows: {
            type: Boolean,
            required: false,
            default: false
        },
        selectedRowHeader: {
            type: String,
            required: false,
            default: ""
        },
        selectionIcon: {
            type: Object,
            required: false,
            default: undefined
        },
        modalViewEnabled: {
            type: Boolean,
            required: false,
            default: false
        },
        modalViewOpened: {
            type: Boolean,
            required: false,
            default: false
        },
        compactActions: {
            type: Boolean,
            required: false,
            default: false
        }
    },
    emits: ["update:selectedColumn", "groupSelected", "rowSelected", "setSortedRows", "removeItem", "rowOnHover", "update:sorting", "toggleModalView"],
    data () {
        return {
            currentSorting: {
                columnName: "",
                order: "origin"
            },
            visibleHeadersIndices: [],
            draggableHeader: [],
            visibleHeaders: [],
            fixedColumn: undefined,
            dropdownSelected: {},
            filterObject: {},
            originFilteredRows: undefined,
            selectedRow: "",
            sortedRows: [],
            showTotal: this.totalProp === true || this.totalProp.enabled,
            showTotalData: false,
            firstColumnName: "",
            showExportDropdown: false,
            exportDropdownRequired: this.downloadFormat.length > 1,
            fullViewActivated: false,
            fixedColumnTitle: undefined,
            fixedRowTitle: undefined,
            renderedRowCount: lazyRowChunkSize
        };
    },
    computed: {
        ...mapState(useMenuStore, ["currentSecondaryMenuWidth", "mainExpanded", "currentMenuWidth"]),
        ...mapGetters("Modules/Language", ["currentLocale"]),

        /**
         * Checks whether the column settings are locked by a fixed column order.
         * @returns {Boolean} Whether column settings are disabled.
         */
        columnSettingsDisabled () {
            return typeof this.fixedColumnWithOrder !== "undefined";
        },
        /**
         * Prepares the table, sorting data for later functionalities like exports and interactions with table data. Also makes sure metadata does not appear in the final table.
         * @returns {Object} The table data.
         */
        editedTable () {
            const table = {
                      headers: [],
                      items: []
                  },
                  items = Object.keys(this.filterObject).length === 0 ? this.data?.items : this.getFilteredRows(this.filterObject, this.data?.items);

            table.headers = this.visibleHeaders;
            if (this.manualSorting) {
                table.items = items;
            }
            else {
                table.items = this.getSortedItems(items, this.actualSorting.columnName, this.actualSorting.order);
            }

            table.items = table.items.filter(item => !this.isFixedRow(item)).map(item => {
                const newItem = {};

                // id is needed to identify the item in the table for zooming
                if (item.id) {
                    newItem.id = item.id;
                }
                // the geom is needed for exporting the table as geojson
                if (item.geom) {
                    newItem.geom = item.geom;
                }
                if (this.isGrouped) {
                    newItem[this.groupBy] = item[this.groupBy];
                }

                this.visibleHeaders.forEach(header => {
                    newItem[header.name] = item[header.name] ?? "";
                });

                return newItem;
            });

            return table;
        },
        /**
         * Gets the row which is shown fixed on top of the table.
         * @returns {Object|undefined} The fixed row or undefined.
         */
        fixedTopData () {
            return this.data?.items?.find(item => this.isFixedRow(item));
        },
        originRows: function () {
            return this.data.items;
        },
        isSorted: function () {
            return this.actualSorting.order !== "origin";
        },
        totalRow () {
            return this.getTotalData(this.totalProp, this.editedTable);
        },
        /**
         * Gets the total rows, one row for ungrouped tables and one row per value of the first column for grouped tables.
         * @returns {Array[]} The total rows.
         */
        totalRows () {
            if (!this.isGrouped) {
                return [this.totalRow];
            }
            return this.getGroupedTotalData(this.totalProp, this.editedTable);
        },
        actualSorting () {
            return this.sorting ?? this.currentSorting;
        },
        /**
         * Checks if the rows are grouped by an item property.
         * @returns {Boolean} true if the rows are grouped.
         */
        isGrouped () {
            return this.groupBy !== "";
        },
        /**
         * Gets the name of the column used as row header in grouped tables. It does not depend on the order in which the user arranges the columns.
         * @returns {String|undefined} The name of the first column of the data, undefined if the table is not grouped.
         */
        rowHeaderColumn () {
            return this.isGrouped ? this.data?.headers?.find(header => header.visible !== false)?.name : undefined;
        },
        /**
         * Gets the rows to render, which are only the first rows for lazy rows.
         * @returns {Object[]} The rows to render.
         */
        renderedItems () {
            return this.hasMoreRows ? this.editedTable.items.slice(0, this.renderedRowCount) : this.editedTable.items;
        },
        /**
         * Checks if there are rows which are not rendered yet.
         * @returns {Boolean} true if further rows can be added.
         */
        hasMoreRows () {
            return this.lazyRows && this.editedTable.items?.length > this.renderedRowCount;
        },
        /**
         * Checks if rows are marked by the value of their first column in a grouped table.
         * @returns {Boolean} true if a row header is selected.
         */
        hasRowHeaderSelection () {
            return this.isGrouped && this.selectedRowHeader !== "";
        },
        /**
         * Gets the colspans of the group header cells. The header is split at the selected column, so that the column is marked continuously.
         * @returns {Object} The colspans of the label, the selected column and the columns behind it, 0 if there is no such cell.
         */
        groupHeaderColspans () {
            const columnCount = this.visibleHeaders?.length ?? 0,
                  removeColumnCount = this.removable ? 1 : 0,
                  selectedIndex = this.visibleHeaders?.findIndex(header => header.name === this.selectedColumn) ?? -1;

            if (selectedIndex < 1) {
                return {label: columnCount + removeColumnCount, selected: 0, rest: 0};
            }
            return {label: selectedIndex + removeColumnCount, selected: 1, rest: columnCount - selectedIndex - 1};
        }
    },
    watch: {
        data: {
            handler () {
                this.renderedRowCount = lazyRowChunkSize;
                this.setupTableData();
                this.$nextTick(() => this.observeRowEnd());
            },
            deep: true
        },

        selectedRowIds () {
            this.renderSelectedRow();
            this.$nextTick(() => this.scrollToSelectedRow());
        },

        draggableHeader: {
            handler (val) {
                this.visibleHeadersIndices = [];
                val?.forEach(header => {
                    if (!this.visibleHeaders.length || this.isHeaderVisible(header.name)) {
                        this.visibleHeadersIndices.push(header.index);
                    }
                });
            },
            deep: true,
            immediate: true
        },

        visibleHeadersIndices: {
            handler (val) {
                if (typeof this.fixedColumnWithOrder !== "undefined") {
                    this.toggleColumnFix(this.fixedColumnWithOrder?.name, this.fixedColumnWithOrder?.index);
                    this.fixedColumn = this.fixedColumnWithOrder?.name;
                    this.fixedColumnTitle = this.fixedColumnWithOrder?.title;
                }
                this.visibleHeaders = this.draggableHeader?.filter(header => val.includes(header.index));
                if (this.fixedColumn && !this.isHeaderVisible(this.fixedColumn)) {
                    this.toggleColumnFix(this.fixedColumn);
                }
                if (!Array.isArray(this.visibleHeaders)) {
                    return;
                }

                const clonedFilterObject = JSON.parse(JSON.stringify(this.filterObject));

                Object.keys(this.filterObject).forEach(filteredColumn => {
                    if (!this.visibleHeaders.some(header => header.name === filteredColumn)) {
                        delete clonedFilterObject[filteredColumn];
                        this.dropdownSelected = {};
                    }
                });
                this.filterObject = clonedFilterObject;
            },
            deep: true,
            immediate: true
        },
        fixedColumnWithOrder: {
            handler (val) {
                if (typeof val === "undefined") {
                    this.resetAll();
                }
            },
            immediate: true
        },
        fixedRow: {
            handler (val) {
                this.fixedRowTitle = val?.title;
                if (typeof val === "undefined") {
                    this.resetAll();
                }
            },
            immediate: true
        },
        filterObject: {
            handler () {
                const filteredRows = this.getFilteredRows(this.filterObject, this.originRows).filter(row => !this.isFixedRow(row));

                this.originFilteredRows = filteredRows;
                if (this.isSorted && !this.manualSorting) {
                    this.editedTable.items = this.getSortedItems(this.originFilteredRows ? this.originFilteredRows : this.editedTable.items, this.actualSorting.columnName, this.actualSorting.order);
                }
                else {
                    this.editedTable.items = filteredRows;
                }
            },
            deep: true
        },
        currentSecondaryMenuWidth: {
            handler () {
                if (this.fullViewActivated && this.currentSecondaryMenuWidth < 0.55) {
                    this.fullView();
                }
            }
        },
        editedTable: {
            handler (val) {
                const items = val?.items;

                val.items = [];
                for (let i = 0; i < items.length; i++) {
                    const newItem = {};

                    if (this.isGrouped) {
                        newItem[this.groupBy] = items[i][this.groupBy];
                    }
                    this.visibleHeaders.forEach(header => {
                        newItem[header.name] = items[i][header.name] ?? "";
                        // add id and geom for export and zoom
                        if (items[i].id) {
                            newItem.id = items[i].id;
                        }
                        if (items[i].geom) {
                            newItem.geom = items[i].geom;
                        }
                    });

                    val.items.push(newItem);
                }
            },
            deep: true
        }
    },
    mounted () {
        this.setupTableData();

        if (this.totalProp !== false && Array.isArray(this.data?.headers)) {
            this.firstColumnName = this.data?.headers[0]?.name;
        }

        if (this.selectMode === "column" && typeof this.selectedColumn === "undefined" && Array.isArray(this.data?.headers)) {
            this.selectColumn(this.data.headers[1], 1);
        }
        else if (this.runSelectRowOnMount && this.selectMode === "row" && Array.isArray(this.data?.items)) {
            this.selectRow(this.data.items[0]);
        }

        this.setFixedReferenceColumnPosition();
        this.renderSelectedRow();
        this.$nextTick(() => {
            this.observeRowEnd();
            this.scrollToSelectedRow();
        });
    },
    unmounted () {
        this.rowEndObserver?.disconnect();
        if (this.fullViewActivated) {
            this.fullView(true);
        }
    },
    methods: {
        isPhoneNumber,
        getPhoneNumberAsWebLink,
        isWebLink,
        isEmailAddress,
        removeVerticalBar (value) {
            return value.replaceAll("|", "<br>");
        },
        thousandsSeparator,

        ...mapActions(useMenuStore, ["toggleMenu", "setCurrentMenuWidth"]),
        /**
         * Returns the decimal or group separator of current locale
         * @param {String} separatorType - The type of the separator 'decimal' or 'group'
         * @returns {String} the decimal or group separator
         */
        getSeparator (separatorType) {
            const numberWithGroupAndDecimalSeparator = 1000.1;

            return getNumberFormat(i18next.language).formatToParts(numberWithGroupAndDecimalSeparator).find(part => part.type === separatorType).value;
        },

        /**
         * Setups the table data. Call it to set fresh and new table.
         * Headers which are set up as not visible are not displayed.
         * @returns {void}
         */
        setupTableData () {
            const visibleHeaders = this.data?.headers?.filter(header => header.visible !== false);

            this.visibleHeaders = visibleHeaders;
            this.draggableHeader = visibleHeaders;
            if (typeof this.fixedColumn !== "undefined") {
                this.fixedColumn = undefined;
            }
        },
        /**
         * Gets the items sorted by column and order.
         * @param {Object[]} items - The items to sort.
         * @param {String} columnToSort - The column name which is sorted.
         * @param {String} order - The order to sort by. Can be origin, desc, asc.
         * @returns {Object[]} the sorted items.
         */
        getSortedItems (items, columnToSort, order) {
            let sorted;

            if (!Array.isArray(items)) {
                return [];
            }
            if (order === "origin") {
                return items;
            }
            if (this.isGrouped) {
                return this.getGroupSortedItems(items, order);
            }

            if (this.sortAlphanumerical) {
                sorted = this.getAlphanumericalSortedItems(items, columnToSort);
            }

            else {
                sorted = [...items].sort((a, b) => {
                    if (typeof a[columnToSort] === "undefined") {
                        return -1;
                    }
                    if (typeof b[columnToSort] === "undefined") {
                        return 1;
                    }
                    if (this.sortByNumericValue) {
                        if (!isNaN(parseFloat(a[columnToSort])) && isNaN(parseFloat(b[columnToSort]))) {
                            return 1;
                        }
                        if (isNaN(parseFloat(a[columnToSort])) && !isNaN(parseFloat(b[columnToSort]))) {
                            return -1;
                        }
                        return parseFloat(a[columnToSort]) - parseFloat(b[columnToSort]);
                    }
                    return localeCompare(a[columnToSort], b[columnToSort], this.currentLocale, {ignorePunctuation: true});
                });
            }
            return order === "asc" ? sorted : sorted.reverse();
        },
        /**
         * Sorts the items by their group and keeps the order of the items within a group.
         * @param {Object[]} items - The items to sort.
         * @param {String} order - The order to sort by. Can be desc or asc.
         * @returns {Object[]} the sorted items.
         */
        getGroupSortedItems (items, order) {
            const direction = order === "asc" ? 1 : -1;

            return [...items].sort((a, b) => direction * localeCompare(a[this.groupBy], b[this.groupBy], this.currentLocale, {ignorePunctuation: true}));
        },
        /**
         * Gets the rows in groups. Ungrouped tables return one group without label containing all rows.
         * @param {Object[]} items - The rows to group.
         * @returns {Object[]} The groups with their label and their rows, each row with the item and its index in the given items.
         */
        getItemGroups (items) {
            if (!Array.isArray(items)) {
                return [];
            }
            if (!this.isGrouped) {
                return [{label: undefined, rows: items.map((item, idx) => ({item, idx}))}];
            }
            const groups = new Map();

            items.forEach((item, idx) => {
                const label = item[this.groupBy];

                if (!groups.has(label)) {
                    groups.set(label, {label, rows: []});
                }
                groups.get(label).rows.push({item, idx});
            });

            return [...groups.values()];
        },
        /**
         * Checks if the given group contains a row selected by selectedRowIds.
         * @param {Object} group - The group with its rows.
         * @returns {Boolean} true if a row of the group is selected.
         */
        isGroupSelected (group) {
            return this.selectedRowIds.length > 0 && Array.isArray(group?.rows)
                && group.rows.some(({item}) => this.selectedRowIds.includes(item?.id));
        },
        /**
         * Selects the group by its first row, if the rows are clickable.
         * @emits groupSelected The first row of the group.
         * @param {Object} group - The group with its rows.
         * @returns {void}
         */
        selectGroup (group) {
            const firstItem = group?.rows?.[0]?.item;

            if (!this.clickableRows || !firstItem) {
                return;
            }
            this.$emit("groupSelected", firstItem);
        },
        /**
         * Checks if the value of the first column of the given row matches selectedRowHeader in a grouped table.
         * @param {Object} item - The row.
         * @returns {Boolean} true if the row header is selected.
         */
        isRowHeaderSelected (item) {
            return this.hasRowHeaderSelection && item?.[this.rowHeaderColumn] === this.selectedRowHeader;
        },
        /**
         * Checks if the whole row is styled as selected.
         * If a row header is selected, the rows matching selectedRowIds are only marked by their group header.
         * @param {Object} item - The row.
         * @returns {Boolean} true if the row is selected.
         */
        isRowSelected (item) {
            return this.selectedRow === this.processedRow(item)
                || !this.hasRowHeaderSelection && this.selectedRowIds.includes(item?.id);
        },
        /**
         * Checks if the cell is rendered as button, so that the clickable rows of grouped tables can be selected by keyboard.
         * @param {String} columnName - The name of the column.
         * @returns {Boolean} true if the cell is a button.
         */
        isRowHeaderButton (columnName) {
            return this.clickableRows && this.getCellTag(columnName) === "th";
        },
        /**
         * Checks if the sort icon is shown for the column with the given index. Grouped tables are only sortable by the first column, which sorts the groups.
         * @param {Number} idx - The index of the column.
         * @returns {Boolean} true if the column is sortable.
         */
        isColumnSortable (idx) {
            return this.sortable && (!this.isGrouped || idx === 0);
        },
        /**
         * Gets the tag of a body cell. The row header column of grouped tables is rendered as row header, regardless of its position.
         * @param {String} columnName - The name of the column.
         * @returns {String} th for row header cells, td otherwise.
         */
        getCellTag (columnName) {
            return this.isGrouped && columnName !== undefined && columnName === this.rowHeaderColumn ? "th" : "td";
        },
        /**
         * Sorts the data alphanumerical.
         * @param {Object} items - The items to sort.
         * @param {Object} columnToSort - The column to sort.
         * @returns {Object} the sorted items.
         */
        getAlphanumericalSortedItems (items, columnToSort) {
            /**
             * Checks if a value is numeric.
             * @param {any} val - The value to check.
             * @returns {boolean} true if the value is numeric, false otherwise.
             */
            function isNumeric (val) {
                return typeof val === "string" && val.trim() !== "" && !isNaN(val);
            }

            const sorted = [...items].sort((a, b) => {
                const va = a[columnToSort],
                      vb = b[columnToSort];

                if (va === null || va === "") {
                    return 1;
                }
                if (vb === null || vb === "") {
                    return -1;
                }

                if (isNumeric(va) && isNumeric(vb)) {
                    return parseFloat(va) - parseFloat(vb);
                }

                if (isNumeric(va)) {
                    return -1;
                }

                if (isNumeric(vb)) {
                    return 1;
                }
                return localeCompare(va, vb, this.currentLocale, {ignorePunctuation: true});
            });

            return sorted;
        },
        /**
         * Gets the rows based on given filter.
         * @param {Object} filter The filter object.
         * @param {Object[]} allRows All rows to filter.
         * @returns {Object[]} the rows who matches the filter object.
         */
        getFilteredRows (filter, allRows) {
            if (!isObject(filter) || !Array.isArray(allRows)) {
                return [];
            }
            return allRows.filter((row) => {
                let filterHit = true,
                    allMatching = true;

                Object.keys(filter).forEach(key => {
                    if (!allMatching) {
                        return;
                    }
                    const filterValue = typeof row[key] === "string" ? filter[key][row[key].toLowerCase()] : false;

                    if (!filterValue) {
                        allMatching = false;
                        filterHit = false;
                    }
                });
                return filterHit;
            });
        },
        /**
         * Gets the unique values for given column name.
         * @param {String} columnName The column name.
         * @param {Object[]} originRows The rows to iterate.
         * @returns {String[]} the unique values.
         */
        getUniqueValuesByColumnName (columnName, originRows) {
            if (typeof columnName !== "string" || !Array.isArray(originRows) || !originRows.length) {
                return [];
            }
            const result = {};

            originRows.forEach(row => {
                if (typeof row[columnName] !== "undefined" && !result[row[columnName]]) {
                    result[row[columnName]] = true;
                }
            });
            return Object.keys(result).sort((a, b) => localeCompare(a, b, this.currentLocale, {ignorePunctuation: true}));
        },
        /**
         * Sets the filter of a column in the filterObject property. Removes the column filter if no option is selected.
         * @param {String[]} selectedOptions The selected options.
         * @param {String} columnName The name of the column.
         * @returns {void}
         */
        setFilter (selectedOptions, columnName) {
            if (!Array.isArray(selectedOptions) || typeof columnName !== "string") {
                return;
            }
            const filterObject = JSON.parse(JSON.stringify(this.filterObject));

            if (selectedOptions.length === 0) {
                delete filterObject[columnName];
            }
            else {
                filterObject[columnName] = Object.fromEntries(selectedOptions.map(option => [String(option).toLowerCase(), true]));
            }
            this.dropdownSelected[columnName] = selectedOptions;
            this.filterObject = filterObject;
        },
        /**
         * Gets the fixed row title.
         * @param {String} val The fixed column name.
         * @returns {String} The fixed row title.
         */
        getFixedRowTitle (val) {
            if (this.fixedRow?.name === val) {
                return this.fixedRow?.title;
            }

            return undefined;
        },
        /**
         * Checks if the given row is the fixed row.
         * @param {Object} row The row.
         * @returns {Boolean} true if the row id equals the name of the fixed row.
         */
        isFixedRow (row) {
            return Boolean(this.fixedRow?.name) && row?.id === this.fixedRow.name;
        },
        /**
         * Gets a specific icon class to the passed order.
         * @param {String} column - The column in which the table is sorted.
         * @returns {String} The icon css class for the given order.
         */
        getIconClassByOrder (column) {
            if (this.actualSorting?.columnName !== column) {
                return "bi-arrow-down-up origin-order";
            }
            if (this.actualSorting.order === "asc") {
                return "bi-arrow-up";
            }
            if (this.actualSorting.order === "desc") {
                return "bi-arrow-down";
            }
            return "bi-arrow-down-up origin-order";
        },
        /**
         * Gets the next sort order.
         * @param {String} order - The order in which the table is sorted.
         * @returns {String} The sort order. Can be origin, desc, asc.
         */
        getNextSortOrder (order) {
            if (order === "origin") {
                return "desc";
            }
            if (order === "desc") {
                return "asc";
            }
            return "origin";
        },
        /**
         * Sets the order and sorts the table by the given column.
         * Sorting by a new column resets the order of the old column.
         * @param {String} columnName - The column to sort by.
         * @returns {void}
         */
        runSorting (columnName) {
            const newSorting = {
                columnName: columnName,
                order: null
            };

            if (newSorting.columnName === this.actualSorting.columnName) {
                newSorting.order = this.getNextSortOrder(this.actualSorting.order);
            }
            else {
                newSorting.order = this.getNextSortOrder("origin");
            }

            this.$emit("update:sorting", newSorting);

            if (typeof this.sorting === "undefined") {
                this.currentSorting = newSorting;
            }
        },
        /**
         * Returns the edited table data for export. Removes possible id fields from data.
         * @returns {Object} The edited table data.
         */
        exportTable (mode = "csv") {
            if (mode === "csv") {
                const tableToExport = this.editedTable.items.map(obj => {
                    const rest = {...obj};

                    delete rest.id;
                    delete rest.geom;
                    delete rest.geometry;
                    return rest;
                });

                this.additionalColumnsForDownload.forEach(column => {
                    if (typeof column?.key === "string" && typeof column?.value === "string") {
                        tableToExport.forEach(item => {
                            item[column.key] = column.value;
                        });
                    }
                });
                return tableToExport;
            }
            else if (mode === "geojson") {
                const geoJsonToExport = {
                    type: "FeatureCollection",
                    features: this.editedTable.items.map(obj => {
                        const geojsonFormat = new GeoJSON({
                                  featureProjection: this.$store.getters["Maps/projection"],
                                  dataProjection: "EPSG:4326"
                              }),
                              geojsonGeom = obj.geom ? geojsonFormat.writeGeometryObject(obj.geom) : undefined,
                              feature = {type: "Feature", id: obj.id, geometry: geojsonGeom, properties: {...obj}};

                        delete feature.properties.id;
                        delete feature.properties.geom;

                        return feature;
                    })
                };

                return JSON.stringify(geoJsonToExport);
            }
            return "";
        },

        /**
         * Check if the header is visible in the table, if the header is hidden, it could not be draggable.
         * @param {String} name - The column name.
         * @returns {Boolean} true if it is visible
         */
        isHeaderVisible (name) {
            if (typeof name !== "string" || !this.visibleHeaders.length) {
                return false;
            }
            return this.visibleHeaders.some(header => header?.name === name);
        },
        /**
         * Resets the table data to original data.
         * @returns {void}
         */
        resetAll () {
            const visibleHeaders = this.data?.headers?.filter(header => header.visible !== false);

            this.visibleHeadersIndices = [];
            visibleHeaders?.forEach(header => {
                this.visibleHeadersIndices.push(header.index);
            });
            this.draggableHeader = visibleHeaders;

            if (!this.sorting) {
                this.currentSorting.order = "origin";
            }
            this.$emit("update:sorting", {columnName: "", order: "origin"});

            if (this.fixedColumn) {
                this.toggleColumnFix(this.fixedColumn);
            }
            this.filterObject = {};
            this.dropdownSelected = {};
        },

        /**
         * Toggles the fixed column.
         * @param {String} columnName The name of the column.
         * @param {Number} [index=0] The index of column.
         * @returns {void}
         */
        toggleColumnFix (columnName, index = 0) {
            if (typeof columnName !== "string"
                || typeof this.draggableHeader.find(header => header.name === columnName) === "undefined") {
                return;
            }
            if (this.fixedColumn === columnName) {
                this.fixedColumn = undefined;
                return;
            }
            this.fixedColumn = columnName;
            this.moveColumnToPlace(columnName, index);
        },

        /**
         * Moves the given column by name to the first place in array.
         * @param {String} columnName The name of the column.
         * @param {Number} [newIndex=0] The new index of column.
         * @returns {void}
         */
        moveColumnToPlace (columnName, newIndex = 0) {
            if (typeof columnName !== "string") {
                return;
            }
            const draggableCopy = JSON.parse(JSON.stringify(this.draggableHeader));
            let oldIndex = null;

            draggableCopy.forEach(draggableElement => {
                if (!isObject(draggableElement)) {
                    return;
                }
                if (draggableElement.name === columnName) {
                    oldIndex = draggableElement.index;
                    draggableElement.index = newIndex;
                }
                else if (oldIndex === null) {
                    draggableElement.index += 1;
                }
            });

            this.draggableHeader = draggableCopy.sort((a, b) => a.index - b.index);
        },

        /**
         * Callback function which decides if the move is allowed to do or not.
         * Returns false if the move goes above the fixated column.
         * @param {Object} evt The event object. See for more info: https://github.com/SortableJS/vue.draggable.next?tab=readme-ov-file#move
         * @returns {Boolean} false to prevent and true to do nothing.
         */
        preventMoveAboveFixedColumn (evt) {
            if (this.fixedColumn && evt?.draggedContext?.futureIndex === 0) {
                return false;
            }
            return true;
        },

        /**
         * Gets the row stringified.
         * @param {Array} row The row.
         * @returns {String} the stringified row.
         */
        getStringifiedRow (row) {
            return row.join("");
        },
        processedRow (row) {
            return Array.isArray(row) ? this.getStringifiedRow(row) : row;
        },
        /**
         * Selects the row.
         * @emits rowSelected The row stringified.
         * @param {Array} row The row as array.
         * @returns {void}
         */
        selectRow (row) {
            if (this.selectMode !== "row" && !this.clickableRows) {
                return;
            }
            const processedRow = this.processedRow(row);

            if (this.selectMode === "row") {
                this.selectedRow = processedRow;
            }
            this.$emit("rowSelected", processedRow);
        },
        selectOnHover (row) {
            if (!this.runSelectOnHover) {
                return;
            }
            this.selectedRow = this.processedRow(row);
            this.$emit("rowOnHover", this.selectedRow);
        },
        /**
         * Adds further rows when the end of the rendered rows becomes visible.
         * @returns {void}
         */
        observeRowEnd () {
            this.rowEndObserver?.disconnect();
            if (!this.$refs.rowEnd) {
                return;
            }
            this.rowEndObserver = observeVisibility([this.$refs.rowEnd], () => {
                this.renderRows(this.renderedRowCount + lazyRowChunkSize);
            }, {root: this.$refs.tableContainer, rootMargin: "100% 0px"});
        },
        /**
         * Renders at least the given number of lazy rows.
         * @param {Number} count The number of rows.
         * @returns {void}
         */
        renderRows (count) {
            if (!this.lazyRows || count <= this.renderedRowCount) {
                return;
            }
            this.renderedRowCount = count;
            this.$nextTick(() => this.observeRowEnd());
        },
        /**
         * Renders the lazy rows up to the first row selected by selectedRowIds.
         * @returns {void}
         */
        renderSelectedRow () {
            if (!this.lazyRows || !this.selectedRowIds.length) {
                return;
            }
            const index = this.editedTable.items?.findIndex(item => this.selectedRowIds.includes(item.id)) ?? -1;

            if (index >= this.renderedRowCount) {
                this.renderRows(index + lazyRowChunkSize);
            }
        },
        /**
         * Scrolls smoothly to the selected row, so that it is centered in the view.
         * @returns {void}
         */
        scrollToSelectedRow () {
            this.$refs.table?.querySelector("tbody > tr.selected-table-row")?.scrollIntoView?.({behavior: "smooth", block: "center"});
        },
        /**
         * Selects the column.
         * @emits update:selectedColumn The selected column name.
         * @param {String} columnName The column name.
         * @param {Number} idx The index of the column.
         * @returns {void}
         */
        selectColumn (columnName, idx) {
            if (this.selectMode !== "column" || !columnName || idx === 0) {
                return;
            }
            const nameOfColumn = isObject(columnName) ? columnName.name : columnName;

            this.$emit("update:selectedColumn", nameOfColumn);
        },

        /**
         * Gets the total data.
         * @param {Object} totalProp The total prop from parent component.
         * @param {Object} data The editedTable data
         * @param {String} [rowTitle] The title of the total row, defaults to the translated total label.
         * @param {String} [titleColumn] The name of the column which shows the row title, defaults to the first column name.
         * @returns {Array} The total data.
         */
        getTotalData (totalProp, data, rowTitle = this.$t("common:shared.modules.table.total"), titleColumn = this.firstColumnName) {
            if (!totalProp || !totalProp?.enabled) {
                return [];
            }

            if (totalProp?.enabled && !totalProp?.rowTitle) {
                // Todos
                return [];
            }

            const totalData = [];

            if (Array.isArray(data?.headers) && Array.isArray(data?.items)) {

                let indexOfFirstColumn = "";

                data.headers.forEach((header, index) => {
                    let value = 0;

                    if (Object.values(header).includes(titleColumn)) {
                        indexOfFirstColumn = index;
                    }

                    if (!header?.name) {
                        return;
                    }
                    data.items.forEach(item => {
                        if (!item[header.name]) {
                            return;
                        }

                        const parsedData = isNaN(parseFloat(item[header.name])) ? 0 : parseFloat(item[header.name]);

                        if (typeof this.maxDecimalPlaces === "number") {
                            value = Number((parsedData + parseFloat(value)).toFixed(this.maxDecimalPlaces));
                        }
                        else {
                            value += parsedData;
                        }
                    });

                    totalData.push(typeof value === "number" && !isNaN(value) ? value : "-");

                });
                indexOfFirstColumn !== "" ? totalData.splice(indexOfFirstColumn, 1, rowTitle) : "";
            }

            return totalData;
        },

        /**
         * Gets the total data of a grouped table, one total row per value of the first column, e.g. per characteristic over all groups.
         * @param {Object} totalProp The total prop from parent component.
         * @param {Object} data The editedTable data.
         * @returns {Array[]} The total rows, empty if there is no data.
         */
        getGroupedTotalData (totalProp, data) {
            if (!Array.isArray(data?.headers) || !Array.isArray(data?.items) || !isObject(data.headers[0])) {
                return [];
            }
            const titleColumn = this.rowHeaderColumn,
                  titles = [...new Set(data.items.map(item => item[titleColumn]))];

            return titles
                .map(title => this.getTotalData(totalProp, {
                    headers: data.headers,
                    items: data.items.filter(item => item[titleColumn] === title)
                }, title, titleColumn))
                .filter(row => row.length > 0);
        },

        /**
         * Toggles the total row.
         * @param {Boolean} val The current flag to show the total row.
         * @returns {void}
         */
        toggleShowTotalData (val) {
            this.showTotalData = !val;
            if (this.showTotalData) {
                this.renderRows(this.editedTable.items?.length ?? 0);
            }
            this.$nextTick(() => {
                if (!val && this.$refs.totalDataRow) {
                    this.$refs.totalDataRow.scrollIntoView({behavior: "smooth"});
                }
            });
        },

        /**
         * Checks if to show hint text.
         * @param {Object} totalProp total prop.
         * @param {Object} showTotalData show total data.
         * @returns {Boolean} the hint text.
         */
        checkTotalHint (totalProp, showTotalData) {
            return typeof totalProp?.hintText === "string" && showTotalData;
        },

        /**
         * Gets the selected class if given columnIdx is selected.
         * @param {Number} columnIdx The column id.
         * @returns {String} the 'selected' class if column is selected, empty string otherwise.
         */
        getClassForSelectedColumn (columnIdx) {
            return isObject(this.visibleHeaders[columnIdx]) && this.selectedColumn === this.visibleHeaders[columnIdx].name ? "selected" : "";
        },
        /**
         * Removes the row with the given index.
         * @param {Number} idx the index of the row
         * @returns {void}
         */
        remove (idx) {
            this.$emit("removeItem", this.originRows[idx].id, this.originRows[idx].idLayer);
        },

        /**
         * Parses given number to match the max decimal places.
         * @param {Number|String} value The value to parse.
         */
        parseDecimalPlaces (value) {
            if (typeof this.maxDecimalPlaces !== "number" || isNaN(value)) {
                return value;
            }
            return Number(parseFloat(value).toFixed(this.maxDecimalPlaces));
        },

        /**
         * Handles export download for selected format
         */
        downloadExport (format) {
            if (format === "csv" && this.$refs.exportCsvButton) {
                const btn = this.$refs.exportCsvButton.$el || this.$refs.exportCsvButton;

                if (btn && typeof btn.click === "function") {
                    btn.click();
                }
            }
            else if (format === "geojson" && this.$refs.exportGeoJsonButton) {
                const btn = this.$refs.exportGeoJsonButton.$el || this.$refs.exportGeoJsonButton;

                if (btn && typeof btn.click === "function") {
                    btn.click();
                }
            }
        },
        /**
         * Expands table to fullscreen view, hides sorting elements, footer and layerPills to make space. Also enlarges the header row of the table on smaller screens.
         * @param {boolean} unmounted True if leaving the tableComponent by navigating back to menu or closing the secondary Menu
         * @returns {void}
         */
        fullView (unmounted = false) {
            const footer = document.getElementById("module-portal-footer"),
                  layerPills = document.getElementById("layer-pills"),
                  tableRow = this.$refs.headerRow,
                  clientWidth = document.body.clientWidth;

            if (!this.fullViewEnabled) {
                return;
            }

            if (this.fullViewActivated) {
                if (!this.mainExpanded) {
                    this.toggleMenu(mainMenu);
                }
                this.setCurrentMenuWidth({type: secondaryMenu, attributes: {width: 25}});
                if (layerPills) {
                    layerPills.style.display = "";
                }
                if (footer) {
                    footer.style.display = "";
                }
                if (!unmounted) {
                    if (clientWidth <= 1280) {
                        tableRow.classList.remove("fullscreen-tr");
                    }
                    for (let i = 0; i < tableRow.cells.length; i++) {
                        tableRow.cells[i].classList.add("fixedWidth");
                    }
                }
                this.fullViewActivated = false;
            }
            else {
                if (this.mainExpanded) {
                    this.toggleMenu(mainMenu);
                }
                if (layerPills) {
                    layerPills.style.display = "none";
                }
                if (footer) {
                    footer.style.display = "none";
                }
                if (clientWidth <= 1280) {
                    tableRow.classList.add("fullscreen-tr");
                }
                this.setCurrentMenuWidth({type: secondaryMenu, attributes: {width: 95}});
                for (let i = 0; i < tableRow.cells.length; i++) {
                    tableRow.cells[i].classList.remove("fixedWidth");
                }
                this.fullViewActivated = true;
            }
        },
        /**
         * Checks if the given value is numeric.
         * @param {string|number} val - The value to check.
         * @returns {boolean} True if the value is numeric, otherwise false.
         */
        isNumeric (val) {
            return typeof val === "number" || (typeof val === "string" && (/^[\d.,]+$/).test(val));
        },
        /**
         * Sets the fixed reference column with a fixed position on left.
         * @returns {void}
         */
        setFixedReferenceColumnPosition () {
            if (document.querySelector(".fixedColumn.reference")) {
                const fixedFirstColumnWidth = document.querySelector(".dynamic-column-table th").clientWidth;

                document.querySelectorAll("table td.fixedColumn.reference:not(.first)").forEach(ele => {
                    ele.style.left = fixedFirstColumnWidth + "px";
                });
                document.querySelector("table th.fixedColumn.reference:not(.first)").style.left = fixedFirstColumnWidth + "px";
            }
        }
    }
};
</script>

<template>
    <div
        v-if="title"
        class="mb-3 text-center title"
        :class="fontSize === 'small' ? 'small-title' : 'fs-4'"
    >
        {{ title }}
    </div>
    <div
        v-if="hits"
        class="row mb-3 hits"
    >
        <div class="col col-md-auto">
            {{ $t(hits) }}
        </div>
        <div class="font-bold text-secondary col col-md ps-0">
            {{ editedTable.items?.length || 0 }}
        </div>
    </div>
    <div
        :id="id"
        class="btn-toolbar sticky-top bg-white d-flex flex-row justify-content-between w-100"
    >
        <div
            class="btn-group"
        >
            <div
                v-if="enableSettings"
                class="btn-group"
            >
                <FlatButton
                    v-if="enableSettings"
                    id="table-settings"
                    aria-label="$t('common:shared.modules.table.settings')"
                    :text="$t('common:shared.modules.table.settings')"
                    :title="$t('common:shared.modules.table.settingsTooltip')"
                    :icon="'bi-gear'"
                    :class="'me-3 rounded-pill'"
                    data-bs-toggle="dropdown"
                    data-bs-auto-close="outside"
                />
                <div
                    class="dropdown-menu p-0 border-0 mt-1"
                    :class="{'table-settings-editable': !columnSettingsDisabled}"
                    @click.stop=""
                >
                    <Draggable
                        v-model="draggableHeader"
                        :disabled="columnSettingsDisabled"
                        group="people"
                        class="dragArea no-list ps-0 m-2"
                        tag="ul"
                        item-key="id"
                        handle=".list-group-item-draggable"
                        :move="preventMoveAboveFixedColumn"
                    >
                        <template #item="{ element }">
                            <li
                                :key="element.index"
                                class="list-group-item d-flex justify-content-between align-items-center p-2 rounded"
                                :class="[
                                    'index+' + element.index,
                                    {'list-group-item-draggable': fixedColumn !== element.name && isHeaderVisible(element.name)},
                                    {'pinnedSelectRow': fixedColumn === element.name}]"
                            >
                                <span
                                    :class="fixedColumn !== element.name && isHeaderVisible(element.name) ? '' : 'invisible'"
                                    class="me-2"
                                >
                                    <i class="bi bi-grip-vertical" />
                                </span>
                                <div class="ms-2 me-auto d-flex form-check">
                                    <input
                                        :id="element.name + element.index"
                                        v-model="visibleHeadersIndices"
                                        :value="element.index"
                                        :disabled="columnSettingsDisabled"
                                        class="me-2 mt-1 form-check-input"
                                        type="checkbox"
                                    >
                                    <label
                                        class="text-nowrap form-check-label"
                                        :for="element.name + element.index"
                                    >
                                        <span
                                            v-if="fixedColumn === element.name && typeof fixedColumnTitle !== 'undefined'"
                                        >
                                            {{ fixedColumnTitle + " " + element.name }}
                                        </span>
                                        <span v-else>
                                            {{ element.name }}
                                        </span>
                                    </label>
                                </div>
                                <div class="d-flex align-items-center">
                                    <span class="me-2">
                                        <IconButton
                                            :class-array="['btn-light', 'pinnedButton', !isHeaderVisible(element.name) ? 'invisible' : '']"
                                            :interaction="() => toggleColumnFix(element.name)"
                                            :icon="fixedColumn !== element.name ? 'bi bi-pin-angle' : 'bi bi-pin-angle-fill'"
                                            :aria="$t('common:shared.modules.table.fixColumnAriaLabel')"
                                            :disabled="columnSettingsDisabled"
                                        />
                                    </span>
                                </div>
                            </li>
                        </template>
                    </Draggable>
                </div>
            </div>
            <div
                v-if="enableSettings && compactActions"
                class="d-flex"
            >
                <button
                    id="table-reset"
                    type="button"
                    class="btn btn-secondary d-flex align-items-center justify-content-center me-3 mb-3 round-button"
                    :title="$t('common:shared.modules.table.resetToolTip')"
                    :aria-label="$t('common:shared.modules.table.reset')"
                    @click="resetAll()"
                >
                    <i class="bi-arrow-counterclockwise" />
                </button>
            </div>
            <div
                v-else-if="enableSettings"
                class="btn-group"
            >
                <FlatButton
                    id="table-reset"
                    aria-label="$t('common:shared.modules.table.reset')"
                    :text="$t('common:shared.modules.table.reset')"
                    :title="$t('common:shared.modules.table.resetToolTip')"
                    :icon="'bi-x-circle'"
                    :class="'me-3 rounded-pill'"
                    :interaction="() => resetAll()"
                />
            </div>
            <div class="btn-toolbar bg-white">
                <FlatButton
                    v-if="fullViewEnabled"
                    id="table-view-full"
                    aria-label="$t('common:shared.modules.table.reset')"
                    :text="fullViewActivated ? $t('common:shared.modules.table.fullscreenViewActive') : $t('common:shared.modules.table.fullscreenView')"
                    :title="fullViewActivated ? $t('common:shared.modules.table.fullscreenViewActiveToolTip') : $t('common:shared.modules.table.fullscreenViewToolTip') "
                    :icon="'bi-fullscreen'"
                    :class="fullViewActivated ? 'active-Fullview me-3 rounded-pill' : 'me-3 me-3 rounded-pill'"
                    :interaction="() => fullView()"
                />
            </div>
            <div class="d-flex justify-content-center align-items-center">
                <button
                    v-if="showTotal"
                    class="btn btn-secondary align-items-center mb-3 total-button"
                    :class="[showTotalData? 'active' : '']"
                    :title="$t('common:shared.modules.table.totalTitle')"
                    @click="toggleShowTotalData(showTotalData)"
                    @keydown.enter="toggleShowTotalData(showTotalData)"
                >
                    <span class="btn-texts">&Sigma;</span>
                </button>
            </div>
        </div>
        <div class="d-flex">
            <button
                v-if="modalViewEnabled"
                id="table-modal-view"
                type="button"
                class="btn btn-secondary d-flex align-items-center justify-content-center me-3 mb-3 round-button"
                :title="modalViewOpened ? $t('common:shared.modules.table.closeModalView') : $t('common:shared.modules.table.openModalView')"
                :aria-label="modalViewOpened ? $t('common:shared.modules.table.closeModalView') : $t('common:shared.modules.table.openModalView')"
                @click="$emit('toggleModalView')"
            >
                <i :class="modalViewOpened ? 'bi-arrows-angle-contract' : 'bi-arrows-angle-expand'" />
            </button>
            <div
                v-if="downloadable"
                class="btn-group"
            >
                <FlatButton
                    v-if="exportDropdownRequired"
                    id="table-download"
                    :text="$t('common:shared.modules.table.download')"
                    :icon="'bi-download'"
                    :class="'me-3 rounded-pill dropdown-toggle'"
                    aria-haspopup="true"
                    :aria-expanded="showExportDropdown ? 'true' : 'false'"
                    @click="showExportDropdown = !showExportDropdown"
                />
                <div
                    v-if="exportDropdownRequired && showExportDropdown"
                    class="export-dropdown-menu"
                >
                    <button
                        v-if="downloadFormat.includes('csv')"
                        class="dropdown-item"
                        @click="downloadExport('csv'); showExportDropdown = false;"
                    >
                        CSV
                    </button>
                    <button
                        v-if="downloadFormat.includes('geojson')"
                        class="dropdown-item"
                        @click="downloadExport('geojson'); showExportDropdown = false;"
                    >
                        GeoJSON
                    </button>
                </div>
                <ExportButtonCSV
                    v-show="!exportDropdownRequired && downloadFormat.includes('csv')"
                    id="table-download-csv"
                    ref="exportCsvButton"
                    :url="false"
                    :data="!exportData ? exportTable('csv') : exportData"
                    :filename="exportFileName"
                    :use-semicolon="true"
                    :title="$t('common:shared.modules.table.download')"
                    :class="'me-3 rounded-pill export-button btn btn-secondary'"
                />
                <ExportButtonGeoJSON
                    v-show="!exportDropdownRequired && downloadFormat.includes('geojson')"
                    id="table-download-geojson"
                    ref="exportGeoJsonButton"
                    :data="exportTable('geojson')"
                    :filename="exportFileName"
                    :title="$t('common:shared.modules.table.download')"
                    :class="'me-3 rounded-pill export-button btn btn-secondary'"
                />
            </div>
        </div>
    </div>
    <div
        ref="tableContainer"
        class="fixed"
        :class="tableClass"
    >
        <table
            ref="table"
            class="table table-sm table-hover rounded-pill"
            :class="[dynamicColumnTable && !filterable ? 'dynamic-column-table' : '']"
        >
            <thead>
                <tr
                    v-if="showHeader"
                    ref="headerRow"
                >
                    <th
                        v-if="removable"
                        class="p-0"
                        :style="{ width: '3rem' }"
                    />
                    <th
                        v-for="(column, idx) in editedTable.headers"
                        v-show="idx < maxAttributesToShow"
                        :key="idx"
                        class="filter-select-box-wrapper fixedWidth"
                        :class="['p-0', fixedColumn === column.name ? 'fixedColumn' : '', typeof fixedColumnTitle !== 'undefined' && idx === 0 ? 'fixedColumn first' : '', selectMode === 'column' && idx > 0 ? 'selectable' : '', selectedColumn === column.name ? 'selected' : '', fontSize === 'medium' ? 'medium-font-size' : '', fontSize === 'small' ? 'small-font-size' : '', typeof fixedColumnTitle !== 'undefined' ? 'reference' : '']"
                        @click="selectColumn(column, idx)"
                    >
                        <div
                            class="d-flex justify-content-between me-3"
                        >
                            <span
                                v-if="filterable"
                                class="filter-dropdown w-100"
                            >
                                <DropdownAutocomplete
                                    :model-value="dropdownSelected[column.name] || []"
                                    :items="getUniqueValuesByColumnName(column.name, data.items)"
                                    :label="column.name"
                                    :multiple="true"
                                    :max-chip-count="1"
                                    density="compact"
                                    hide-details
                                    class="my-1"
                                    @update:model-value="(selectedOptions) => setFilter(selectedOptions, column.name)"
                                />
                            </span>
                            <span
                                v-else
                                class="mx-2 my-3 th-style"
                            >
                                <span
                                    v-if="fixedColumn === column.name && typeof fixedColumnTitle !== 'undefined'"
                                    class="subtitle"
                                >
                                    {{ fixedColumnTitle }}
                                </span>
                                <i
                                    v-if="selectionIcon && selectedColumn === column.name"
                                    class="bi me-2"
                                    :class="selectionIcon.icon"
                                    role="img"
                                    :aria-label="selectionIcon.label"
                                    :title="selectionIcon.label"
                                />
                                {{ column.displayName ? column.displayName : column.name }}
                            </span>
                            <span
                                v-if="isColumnSortable(idx)"
                                class="sortable-icon mt-1"
                                role="button"
                                tabindex="0"
                                :style="{ display: fullViewActivated ? 'none' : ''}"
                                :class="getIconClassByOrder(column.name)"
                                @click.stop="runSorting(column.name)"
                                @keypress.stop="runSorting(column.name)"
                            />
                        </div>
                    </th>
                </tr>
            </thead>
            <tbody v-if="typeof fixedTopData !== 'undefined'">
                <tr
                    class="fixed-row"
                >
                    <td
                        v-for="(entry, columnIdx) in visibleHeaders"
                        :key="'fixed-top-'+columnIdx"
                        class="custom-p-2"
                        :class="[
                            selectMode === 'column' && columnIdx > 0 ? 'selectable' : '',
                            getClassForSelectedColumn(columnIdx), fontSize === 'medium' ? 'medium-font-size' : '',
                            fontSize === 'small' ? 'small-font-size' : '',
                            isNumeric(fixedTopData[entry.name]) ? 'pull-right' : 'pull-left',
                            fixedColumn === entry.name ? 'fixedColumn' : '',
                        ]"
                    >
                        <p>
                            <span
                                v-if="typeof getFixedRowTitle(fixedTopData[entry?.name]) === 'string'"
                                class="subtitle"
                            >
                                {{ getFixedRowTitle(fixedTopData[entry?.name]) }}
                            </span>
                            <template v-if="isNumeric(fixedTopData[entry?.name])">
                                {{ thousandsSeparator(parseDecimalPlaces(fixedTopData[entry?.name]), getSeparator('group'), getSeparator('decimal'), true) }}
                            </template>
                            <template v-else>
                                {{ fixedTopData[entry?.name] }}
                            </template>
                        </p>
                    </td>
                </tr>
            </tbody>
            <tbody
                v-for="(group, groupIdx) in getItemGroups(renderedItems)"
                :key="'group-' + groupIdx"
                :class="[isGrouped ? 'row-group' : '', hasRowHeaderSelection ? 'row-header-selection' : '']"
            >
                <tr
                    v-if="isGrouped"
                    class="group-header-row"
                    :class="[clickableRows ? 'selectable' : '', isGroupSelected(group) ? 'selected-table-row' : '']"
                    @click="selectGroup(group)"
                >
                    <th
                        scope="rowgroup"
                        :colspan="groupHeaderColspans.label"
                        class="custom-p-2 group-header"
                        :class="[fontSize === 'medium' ? 'medium-font-size' : '', fontSize === 'small' ? 'small-font-size' : '']"
                    >
                        {{ group.label }}
                    </th>
                    <td
                        v-if="groupHeaderColspans.selected"
                        class="selected"
                    />
                    <td
                        v-if="groupHeaderColspans.rest"
                        :colspan="groupHeaderColspans.rest"
                    />
                </tr>
                <tr
                    v-for="{item, idx} in group.rows"
                    :key="idx"
                    :class="[selectMode === 'row' || clickableRows ? 'selectable' : '', isRowSelected(item) ? 'selected-table-row' : '', isRowHeaderSelected(item) ? 'selected-row-header' : '']"
                    @click="selectRow(item)"
                    @mouseenter="selectOnHover(item)"
                    @focus="selectOnHover(item)"
                >
                    <td
                        v-if="removable"
                        :class="['p-2', fontSize === 'medium' ? 'medium-font-size' : '', fontSize === 'small' ? 'small-font-size' : '', 'pull-left']"
                        @click.stop
                    >
                        <button
                            class="remove-row"
                            type="button"
                            :title="$t('common:modules.compareFeatures.removeFromList')"
                            @click.stop="remove(idx)"
                            @keydown.enter.stop="remove(idx)"
                        >
                            <i class="bi-x-lg" />
                        </button>
                    </td>
                    <component
                        :is="getCellTag(entry.name)"
                        v-for="(entry, columnIdx) in visibleHeaders"
                        v-show="columnIdx < maxAttributesToShow"
                        :key="columnIdx"
                        :scope="getCellTag(entry.name) === 'th' ? 'row' : undefined"
                        :class="[
                            'custom-p-2',
                            getCellTag(entry.name) === 'th' ? 'row-header' : '',
                            fixedColumn === entry.name ? 'fixedColumn' : '',
                            selectMode === 'column' && columnIdx > 0 ? 'selectable' : '',
                            getClassForSelectedColumn(columnIdx),
                            fontSize === 'medium' ? 'medium-font-size' : '',
                            fontSize === 'small' ? 'small-font-size' : '',
                            isNumeric(item[entry.name]) ? 'pull-right' : 'pull-left',
                            typeof fixedColumnTitle !== 'undefined' ? 'reference' : '',
                            typeof fixedColumnTitle !== 'undefined' && columnIdx === 0 ? 'fixedColumn first' : ''
                        ]"
                    >
                        <i
                            v-if="selectionIcon && getCellTag(entry.name) === 'th' && isRowHeaderSelected(item)"
                            class="bi selection-icon"
                            :class="selectionIcon.icon"
                            role="img"
                            :aria-label="selectionIcon.label"
                            :title="selectionIcon.label"
                        />
                        <template v-if="$slots['cell-' + entry.name]">
                            <slot
                                :name="'cell-' + entry.name"
                                :row="item"
                            />
                        </template>

                        <button
                            v-else-if="isRowHeaderButton(entry.name)"
                            type="button"
                            class="row-header-button"
                            :aria-pressed="isRowHeaderSelected(item) ? 'true' : 'false'"
                        >
                            {{ item[entry.name] }}
                        </button>

                        <template v-else>
                            <p v-if="isWebLink(item[entry.name])">
                                <a
                                    :href="item[entry.name]"
                                    target="_blank"
                                >{{ item[entry.name] }}</a>
                            </p>
                            <p v-else-if="item[entry.name] && typeof item[entry.name] === 'string' && (item[entry.name].toLowerCase() === 'true' || item[entry.name].toLowerCase() === 'yes')">
                                <span>{{ $t('common:modules.compareFeatures.trueFalse.true') }}</span>
                            </p>
                            <p v-else-if="item[entry.name] && typeof item[entry.name] === 'string' && (item[entry.name].toLowerCase() === 'false' || item[entry.name].toLowerCase() === 'no')">
                                <span>{{ $t('common:modules.compareFeatures.trueFalse.false') }}</span>
                            </p>
                            <p v-else-if="isEmailAddress(item[entry.name])">
                                <a :href="`mailto:${item[entry.name]}`">{{ item[entry.name] }}</a>
                            </p>
                            <p v-else-if="isPhoneNumber(item[entry.name])">
                                <a :href="getPhoneNumberAsWebLink(item[entry.name])">{{ item[entry.name] }}</a>
                            </p>
                            <p
                                v-else-if="typeof item[entry.name] === 'string' && item[entry.name].includes('|')"
                            >
                                <span v-html="removeVerticalBar(item[entry.name])" />
                            </p>
                            <p
                                v-else-if="typeof item[entry.name] === 'string' && item[entry.name].includes('<br>')"
                            >
                                <span v-html="item[entry.name]" />
                            </p>
                            <p v-else-if="isNumeric(item[entry.name])">
                                {{ thousandsSeparator(parseDecimalPlaces(item[entry.name]), getSeparator('group'), getSeparator('decimal'), true) }}
                            </p>
                            <p v-else-if="typeof item[entry.name] === 'string'">
                                {{ item[entry.name] || "" }}
                            </p>
                            <p v-else>
                                {{ parseDecimalPlaces(item[entry.name]) }}
                            </p>
                        </template>
                    </component>
                </tr>
            </tbody>
            <tbody
                v-if="hasMoreRows"
                ref="rowEnd"
            >
                <tr>
                    <td :colspan="visibleHeaders.length + (removable ? 1 : 0)" />
                </tr>
            </tbody>
            <tbody
                v-if="showTotalData"
                ref="totalDataRow"
                :class="isGrouped ? 'row-group' : ''"
            >
                <tr
                    v-if="isGrouped"
                    class="group-header-row"
                >
                    <th
                        scope="rowgroup"
                        :colspan="groupHeaderColspans.label"
                        class="custom-p-2 group-header"
                        :class="[fontSize === 'medium' ? 'medium-font-size' : '', fontSize === 'small' ? 'small-font-size' : '']"
                    >
                        {{ $t('common:shared.modules.table.total') }}
                    </th>
                    <td
                        v-if="groupHeaderColspans.selected"
                        class="selected"
                    />
                    <td
                        v-if="groupHeaderColspans.rest"
                        :colspan="groupHeaderColspans.rest"
                    />
                </tr>
                <tr
                    v-for="(totalData, totalIdx) in totalRows"
                    :key="'total-row-' + totalIdx"
                    class="fixed"
                >
                    <component
                        :is="getCellTag(visibleHeaders[index]?.name)"
                        v-for="(entry, index) in totalData"
                        :key="'total-'+index"
                        :scope="getCellTag(visibleHeaders[index]?.name) === 'th' ? 'row' : undefined"
                        :fixed="typeof fixedColumn !== 'undefined'"
                        class="custom-p-2 total"
                        :class="[getCellTag(visibleHeaders[index]?.name) === 'th' ? 'row-header' : '', selectMode === 'column' && index > 0 ? 'selectable' : '', getClassForSelectedColumn(index), typeof entry === 'number' ? 'pull-right' : '']"
                    >
                        {{ typeof entry === 'number' ? thousandsSeparator(entry, getSeparator('group'), getSeparator('decimal'), true) : entry }}
                    </component>
                </tr>
            </tbody>
            <tbody v-if="Array.isArray(fixedBottomData?.items) && fixedBottomData.items.length > 0">
                <tr
                    v-for="(row, idx) in fixedBottomData.items"
                    :key="'fixed-'+idx"
                    :class="[selectMode === 'row' ? 'selectable' : '', selectedRow === processedRow(row) ? 'selected-table-row' : '', 'fixed']"
                >
                    <td
                        v-for="(entry, columnIdx) in row"
                        :key="'fixed-'+columnIdx"
                        class="p-2"
                        :class="[selectMode === 'column' && columnIdx > 0 ? 'selectable' : '', getClassForSelectedColumn(columnIdx), fontSize === 'medium' ? 'medium-font-size' : '', fontSize === 'small' ? 'small-font-size' : '']"
                    >
                        {{ entry }}
                    </td>
                </tr>
            </tbody>
        </table>
        <div
            v-if="checkTotalHint(totalProp, showTotalData)"
            class="hint"
        >
            <div class="row justify-content-center my-3">
                <div
                    class="col col-md-9 d-flex align-items-center justify-content-center mt-2 alert alert-secondary info-text"
                    role="note"
                >
                    <i class="bi bi-info-circle me-4" />
                    {{ totalProp.hintText }}
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>


.dropdown-menu {
    --bs-dropdown-min-width: 25em;
    height: 45vh;
    overflow: auto;
    &.table-settings-editable li {
        cursor: pointer;
        input:hover {
            cursor: pointer;
        }
        .form-check-label {
            cursor: pointer;
        }
        &:hover {
            background: $light_blue;
        }
    }
    li.list-group-item:not(.pinnedSelectRow) label {
        -webkit-user-select: none;
        -ms-user-select: none;
        user-select: none;
    }
}
.active-Fullview {
    --bs-btn-bg:  #151C27;
}
.title {
    font-family: $font_family_accent;
}
.small-title {
    font-size: 16px;
}
.btn-toolbar {
    float: left;
}

.small-font-size {
    font-size: 12px;
}

.medium-font-size {
    font-size: 14px;
}
.custom-p-2 {
    padding: 0.5rem;
}
.pull-left {
    text-align: left;
}
.pull-right {
    text-align: right;
    padding-right: 25px;
}

.fullscreen-tr {
    vertical-align: top;
    height: 64px;
}

table {
    table-layout: auto;
    width: 100%;
    --bs-table-hover-bg: #D6E3FF;
    border-collapse: separate;
    border-spacing: 0;
    tr.fixed-row td{
        position: sticky;
        top: 47px;
        background-color: $white;
        border-top: 1px solid $secondary;
        border-bottom: 1px solid $secondary;
        vertical-align: middle;
        p {
            color: $secondary;
            font-family: "MasterPortalFont Bold";
            .subtitle {
                font-family: "MasterPortalFont";
                font-size: $font_size_sm;
                display: block;
            }
        }
    }
    td {
        word-wrap: break-word;
        white-space: normal;
        &.total:not(.selected) {
            background: $light_blue;
            font-family: "MasterPortalFont Bold";
            color: #3C5F94;
        }
    }
    tbody th {
        position: static;
        z-index: auto;
        background: transparent;
        font-weight: normal;
        white-space: normal;
        &:first-child,
        &:last-child {
            border-radius: 0;
        }
        &.group-header {
            padding-top: 1rem;
        }
        &.row-header {
            padding-left: 1.5rem;
            &:not(.total) {
                font-family: "MasterPortalFont";
            }
        }
        &.total {
            background: $light_blue;
            color: #3C5F94;
        }
    }
    .fixedWidth {
        min-width: 15rem;
    }
    th {
        white-space: nowrap;
        overflow: visible;
        position: sticky;
        top: 0px;
        background: $light_blue;
        font-family: $font_family_accent;
        z-index: 2;
        span.sortable-icon {
            align-content: center;
            cursor: pointer;
        }
        &.selected {
            background-color: $primary;
        }
        &:first-child {
            border-top-left-radius: 5px;
            border-bottom-left-radius: 5px;
        }
        &:last-child {
            border-top-right-radius: 5px;
            border-bottom-right-radius: 5px;
        }
    }
    .th-style {
        display: block;
        min-height: 1rem;
    }
    .fixedColumn, th.fixedColumn {
        position: sticky;
        left: 0;
        background-color: $light_blue;
        z-index: 1;
        &.reference:not(.first) {
            color: $secondary;
            font-family: "MasterPortalFont Bold";
            background-color: $white;
            border-left: 1px solid $secondary;
            border-right: 1px solid $secondary;
            p {
                color: $secondary;
            }
        }
    }
    .fixedColumn {
        &:not(.reference) {
            border-bottom: 1px solid $light_grey_hover;
            border-right: 1px solid $light_grey_hover;
        }
    }
    th.fixedColumn {
        z-index: 3;
        .subtitle {
            font-family: "MasterPortalFont";
            font-size: $font_size_sm;
            display: block;
        }
    }
    td:first-child[fixed=true] {
        position: sticky;
        left: 0;
        background-color: $light_blue;
        z-index: 1;
    }
}

.dynamic-column-table {
    table-layout: inherit;
    th {
        width: fit-content;
        position: sticky;
        span.sortable-icon {
            position: static;
            padding-top: 10px;
        }
    }
}

.fixed {
    max-height: calc(100vh - 225px);
    box-sizing: border-box;
    width: 100%;
    overflow-y: scroll;
}
.tableHeight {
    max-height: 36vh;
}
.pinnedSelectRow {
    background-color: $light_blue;
    & .pinnedButton {
        background-color: $light_blue;
        border: solid $light_blue 1px;
    }
    & .pinnedButton:enabled:hover {
        background-color: $white;
        border-color: $white;
    }
}

.selected,
.selected-table-row {
    background-color: $primary;
    border-bottom: 1px solid $light_grey_hover;

    td {
        background-color: $primary !important;
    }
}

tbody.row-header-selection > tr:not(.selected-table-row) {
    > td.selected {
        background-color: $light_grey;
    }
    &.selected-row-header > th.row-header,
    &.selected-row-header > td.selected {
        background-color: $primary;
    }
}

.selection-icon {
    display: inline-block;
    width: 1.25rem;
    margin-left: -1.25rem;
    + p {
        display: inline;
    }
}

.row-header-button {
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
}

tbody > tr > td {
    transition: background-color 0.4s ease-in-out;
}

tr.selectable > td,
tr.selectable > th {
    cursor: pointer;
}

.total-button {
    -webkit-user-select: none; /* Chrome/Safari */
    -moz-user-select: none; /* Firefox */
    -ms-user-select: none; /* IE10+ */
    -o-user-select: none;
    user-select: none;
    font-size: 18px;
    cursor: pointer;
    border-radius: 36px;
    width: 36px;
    height: 36px;
}

.hint {
    font-size: 12px;
}
.round-button {
    border-radius: 36px;
    width: 36px;
    height: 36px;
    position: relative;
    padding: 0;
    > i {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        line-height: 0;
    }
}

.export-button {
    height: 2.5rem;
    max-width: fit-content;
    padding-right: 1.5rem;
    padding-left: 1rem;
    padding-bottom: 0.5rem;
    margin-bottom: 1rem;
}
.export-dropdown-menu {
    position: absolute !important;
    left: 0;
    top: 100%;
    min-width: 160px;
    width: max-content;
    max-width: 240px;
    background: $white;
    border: 1px solid $light_grey_hover;
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(60, 95, 148, 0.12);
    padding: 0.5em 0;
    z-index: 1000;
    display: block;
    margin-top: 0.25em;
    transition: min-width 0.2s, max-width 0.2s;
    .dropdown-item {
        padding: 0.5em 1.5em;
        font-size: 1rem;
        background: none;
        border: none;
        text-align: left;
        width: 100%;
        cursor: pointer;
        &:hover {
            background: $primary;
        }
    }
}
</style>

<style lang="scss">


.filter-select-box-wrapper {
    border: none;
    .filter-dropdown {
        cursor: pointer;
        .v-field {
            background: $light_blue;
            font-size: $font-size-sm;
        }
    }
}
.remove-row {
        padding: 0;
        border: none;
        background: none;
}
</style>
