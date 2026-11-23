<script>
/**
 * @import { StatisticDashboardLevel } from "../types/typesStatisticDashboard"
 * @import Chart from "chart.js/auto"
 * @import {Plugin} from "chart.js"
 */

import AlertMessage from "../../../../addons/cosi/shared/modules/alerts/components/AlertMessage.vue";
import {and as andFilter, equalTo as equalToFilter, or as orFilter} from "ol/format/filter.js";
import {CanceledError} from "axios";
import ChartProcessor from "../js/chartProcessor.js";
import {colorbrewer} from "../js/colorbrewer.js";
import {convertColor} from "@shared/js/utils/convertColor.js";
import dayjs from "dayjs";
import debounce from "@shared/js/utils/debounce.js";
import DropdownAutocomplete from "@shared/modules/dropdown/components/DropdownAutocomplete.vue";
import FeaturesHandler from "../js/handleFeatures.js";
import FetchDataHandler from "../js/fetchData.js";
import {GeoJSON} from "ol/format.js";
import getFeature from "@shared/js/api/wfs/getFeature.js";
import getGroupedSpecificsTableData from "../js/getGroupedSpecificsTableData.js";
import getNumberFormat from "@shared/js/utils/getNumberFormat.js";
import getOAFFeature from "@shared/js/api/oaf/getOAFFeature.js";
import getTimestepsMerged from "../js/getTimestepsMerged.js";
import GridComponent from "./StatisticGridComponent.vue";
import IconButton from "@shared/modules/buttons/components/IconButton.vue";
import isNumber from "@shared/js/utils/isNumber.js";
import isObject from "@shared/js/utils/isObject.js";
import LegendComponent from "./StatisticDashboardLegend.vue";
import {mapActions, mapGetters} from "vuex";
import {mapActions as mapPiniaActions, mapState, mapWritableState} from "pinia";
import {markRaw} from "vue";
import ModalItem from "@shared/modules/modals/components/ModalItem.vue";
import observeVisibility from "@shared/js/utils/observeVisibility.js";
import Overlay from "ol/Overlay.js";
import {pointerMove, singleClick} from "ol/events/condition.js";
import {rawLayerList} from "@masterportal/masterportalapi/src/index.js";
import RelativeStatistics from "../js/relativeStatistics.js";
import Select from "ol/interaction/Select.js";
import SpinnerItem from "@shared/modules/spinner/components/SpinnerItem.vue";
import StatisticDashboardControls from "./StatisticDashboardControls.vue";
import StatisticDashboardDataSelection from "./StatisticDashboardDataSelection.vue";
import StatisticDashboardMapSettings from "./StatisticDashboardMapSettings.vue";
import TableComponent from "@shared/modules/table/components/TableComponent.vue";
import thousandsSeparator from "@shared/js/utils/thousandsSeparator.js";
import {useStatisticDashboardStore} from "../store/statisticDashboardStore.js";
import warnMissingSpecifics from "../js/warnMissingSpecifics.js";
import WFS from "ol/format/WFS.js";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";

const filterMap = {
    "Or": "OR",
    "And": "AND",
    "PropertyIsEqualTo": "=",
    "PropertyIsNotEqualTo": "<>",
    "PropertyIsLessThan": "<",
    "PropertyIsLessThanOrEqualTo": "<=",
    "PropertyIsGreaterThan": ">",
    "PropertyIsGreaterThanOrEqualTo": ">="
};
const maxOafFilterLength = 2000,
      limitedChartBaseHeight = 400,
      limitedChartBarHeight = 45;

export default {
    name: "StatisticDashboard",
    components: {
        AlertMessage,
        DropdownAutocomplete,
        GridComponent,
        IconButton,
        LegendComponent,
        SpinnerItem,
        StatisticDashboardControls,
        StatisticDashboardDataSelection,
        ModalItem,
        StatisticDashboardMapSettings,
        TableComponent
    },
    data () {
        return {
            abortController: new AbortController(),
            tableData: [],
            chosenTableData: [],
            testFixedData: {
                items: []
            },
            selectMode: "column",
            regionColumnName: "Gebiet",
            showHeader: true,
            sortable: true,
            loadedFilterData: false,
            regions: [],
            allRegions: [],
            selectedLevelRegionNameAttribute: [],
            dates: [],
            sortedRows: [],
            currentChart: {},
            chartCounts: 0,
            showGrid: false,
            referenceFeatures: {},
            selectedColumn: undefined,
            selectedMapStatisticName: undefined,
            isStyleIdUpdateScheduled: false,
            legendValue: [],
            showNoLegendData: false,
            showLimitView: false,
            selectedFilteredRegions: [],
            diagramType: undefined,
            sideMenuWidth: undefined,
            canvasSize: undefined,
            statisticsData: undefined,
            chartData: undefined,
            noDataInColumn: undefined,
            featureWithoutValue: false,
            referenceSubTitle: "",
            fixedColumn: undefined,
            fixedRow: undefined,
            exportTableData: {},
            clickInteraction: null,
            highlightRegions: true,
            highlightedRegion: null,
            hoverInteraction: null,
            showTableModal: false,
            overlay: null,
            maxDecimalPlaces: 2,
            showMapLabels: true,
            showMapTooltips: true,
            specificOption: "total",
            manualValueRange: false,
            valueRangeMinimum: 0,
            valueRangeMaximum: 100,
            selectedSpecificRegion: null,
            showTotalOfChosenStatistic: false,
            statisticNameOfChart: [],
            specificsChartName: ""
        };
    },
    computed: {
        ...mapState(useStatisticDashboardStore, [
            "categories",
            "selectedStatistics",
            "selectedRegionsValues",
            "selectedDatesValues",
            "selectedLevel",
            "specificStatisticKeys"
        ]),
        ...mapWritableState(useStatisticDashboardStore, [
            "selectedStatisticsKeys",
            "selectedRegions",
            "showDifference",
            "timeStepsFilter",
            "selectedDates",
            "data",
            "chartTableToggle",
            "chosenStatisticName",
            "selectedReferenceData",
            "flattenedRegions",
            "numberOfClasses",
            "allowPositiveNegativeClasses",
            "classificationMode",
            "decimalPlaces",
            "stepValues",
            "legendData",
            "selectedLevelName",
            "showAggregatedView",
            "minNumberOfClasses",
            "maxNumberOfClasses",
            "selectableColorPalettes",
            "selectedColorPaletteIndex",
            "colorPalette",
            "opacity",
            "colorScheme",
            "lineLimit",
            "barLimit",
            "initialLimitedRegionCount",
            "levelTitle",
            "subtitle",
            "addTotalCount",
            "referenceData",
            "selectedCategories",
            "selectedSpecificsTags",
            "selectedReferenceValueTag",
            "isFeatureLoaded",
            "downloadFilename",
            "valueDisplay",
            "statisticDescriptions"
        ]),
        .../** @type {Record<string, any>} */
            (mapGetters("Maps", ["projection"])),

        /**
         * Checks if all filter settings are set.
         * @returns {boolean} true if all filter settings are set, false otherwise.
         */
        areAllFilterSettingsSet () {
            return this.selectedRegions.length > 0 &&
                this.selectedDates.length > 0 &&
                this.selectedStatisticsKeys.length > 0;
        },
        /**
         * Gets the statistics data for the currently chosen statistic name.
         * If a region is selected as reference, it filters out that region from the statistics data.
         * @returns {Object} The statistics data for the chosen statistic name.
         */
        statisticForStepValues () {
            if (!isObject(this.statisticsData?.[this.mapStatisticName])) {
                return {};
            }
            if (this.selectedReferenceData?.type === "region") {
                return Object.fromEntries(Object.entries(this.statisticsData[this.mapStatisticName])
                    .filter(([regionName]) => regionName !== this.selectedReferenceData.value)
                );
            }
            return this.statisticsData[this.mapStatisticName];
        },

        /**
         * Gets the name of the statistic shown on the map.
         * This is the specific statistic selected in the table of the specific statistics, otherwise the default statistic.
         * @returns {String} The name of the statistic shown on the map.
         */
        mapStatisticName () {
            return this.selectedMapStatisticName ?? this.defaultMapStatisticName;
        },

        /**
         * Gets the name of the statistic shown on the map if none is selected in the table.
         * If the specifics are grouped by region, this is the first specific statistic with data, otherwise the chosen statistic.
         * @returns {String} The name of the default statistic.
         */
        defaultMapStatisticName () {
            const firstSpecific = this.isSpecificsRegionGrid
                ? this.specificsChartNames.find(name => isObject(this.statisticsData?.[name]))
                : undefined;

            return firstSpecific ?? this.chosenStatisticName;
        },

        /**
         * Gets the subtitle of the table modal, which names the chosen specific option.
         * @returns {String} The subtitle or an empty string if no specific option is chosen.
         */
        tableModalSubtitle () {
            if (typeof this.specificOption !== "string" || this.specificOption === "" || this.specificOption === "total") {
                return "";
            }
            return this.$t("common:modules.statisticDashboard.tableModalSubtitle", {specific: this.specificOption});
        },

        /**
         * Gets the ids of the table rows to highlight, which are the rows of the clicked region.
         * @returns {String[]} The ids of the highlighted rows, empty if no region is highlighted.
         */
        selectedTableRowIds () {
            if (!this.highlightRegions || typeof this.highlightedRegion !== "string") {
                return [];
            }
            return [this.highlightedRegion];
        },
        /**
         * Gets the statistic names to redraw in the current chart view.
         * @returns {String[]} The statistic names.
         */
        statisticsForChartUpdate () {
            return this.showGrid && !this.isSpecificsRegionGrid
                ? this.selectedStatisticsNames
                : this.statisticNameOfChart;
        },
        /**
         * Gets the names of the selected statistics.
         * @returns {String[]} The names.
         */
        selectedStatisticsNames () {
            return Object.values(this.selectedStatistics).map(statistic => statistic?.name);
        },

        /**
         * Checks if the chart should be shown.
         * @returns {Boolean} true if it should shows the chart, false otherwise.
         */
        showChart () {
            return this.chartTableToggle === "chart";
        },
        /**
         * Checks if the table should be shown.
         * @returns {Boolean} true if it should shows the table, false otherwise.
         */
        showTable () {
            return this.chartTableToggle === "table";
        },
        /**
         * Checks if the difference mode is on with specific statistic.
         * @returns {Boolean} true if the difference mode is on with sepecific statistic.
         */
        differenceWithSpecific () {
            return isObject(this.selectedReferenceData) && (typeof this.specificOption === "string" && this.specificOption !== "total");
        },
        /**
         * Checks if the map settings should be shown.
         * @returns {Boolean} true if it should shows the map settings, false otherwise.
         */
        showMap () {
            return this.chartTableToggle === "map";
        },

        /**
         * Gets the selected statistic matching the chosen statistic name.
         * @returns {Object|undefined} The chosen statistic, undefined if none is chosen.
         */
        chosenStatistic () {
            return Object.values(this.selectedStatistics).find(({name}) => name === this.chosenStatisticName);
        },

        /**
         * Gets the active specifics tags of the chosen statistic in the order of the button group.
         * @returns {String[]} The active specifics tags, empty if none is active.
         */
        activeSpecificTags () {
            const activeTags = this.selectedSpecificsTags[this.chosenStatistic?.key] ?? [];

            return Object.keys(this.chosenStatistic?.specifics ?? {}).filter(tag => activeTags.includes(tag));
        },

        /**
         * Gets the specific option that is active by default: the first active specifics tag of the chosen statistic in the order of the button group.
         * @returns {String} The first active specifics tag, "total" if no tag is active.
         */
        defaultSpecificOption () {
            return this.activeSpecificTags[0] ?? "total";
        },

        /**
         * Gets the default specific option together with the chosen statistic name it belongs to.
         * @returns {Object} The chosen statistic name and its default specific option.
         */
        defaultSpecificOptionOfStatistic () {
            return {statisticName: this.chosenStatisticName, option: this.defaultSpecificOption};
        },

        /**
         * Gets the names of the selected specific statistics of the chosen statistic for the chosen specific option.
         * @returns {String[]} The names, empty if the total statistic is shown.
         */
        specificsChartNames () {
            const keys = this.chosenStatistic?.specifics?.[this.specificOption] ?? [],
                  showRelative = this.valueDisplay === "relative";

            return keys
                .filter(key => key in this.selectedStatistics && RelativeStatistics.isRelativeStatisticKey(key, this.selectedStatistics) === showRelative)
                .map(key => this.selectedStatistics[key].name);
        },

        /**
         * Gets the table data of the specific statistics for the chosen specific option.
         * @returns {Object[]} The table data, empty for the total option or if there are no specific statistics.
         */
        specificsTableData () {
            if (this.specificOption === "total") {
                return [];
            }
            if (this.isSpecificsRegionGrid) {
                return this.groupedSpecificsTableData;
            }
            return this.getSpecificsTableData(this.statisticsData, this.specificsChartNames);
        },

        /**
         * Gets the name of the first column of the table grouped by region, which shows the specific statistics.
         * @returns {String} The column name.
         */
        groupedSpecificsTitleColumn () {
            return this.$t("common:modules.statisticDashboard.regionBySpecific", {specific: this.specificOption});
        },

        /**
         * Gets the table data of the chosen specific statistics, grouped by region with one row per specific statistic.
         * @returns {Object[]} The grouped table data, empty if there are no specific statistics.
         */
        groupedSpecificsTableData () {
            const tableData = getGroupedSpecificsTableData(
                this.getSpecificsChartData(this.statisticsData, this.specificsChartNames),
                this.groupedSpecificsTitleColumn,
                this.regionColumnName
            );

            return tableData ? [tableData] : [];
        },

        /**
         * Checks if the table of the specific statistics is shown instead of the regular table.
         * @returns {Boolean} true if the specifics table is shown.
         */
        isSpecificsTable () {
            return this.specificsTableData.length > 0;
        },

        /**
         * Checks if the table of the specific statistics grouped by region is shown.
         * @returns {Boolean} true if the grouped table is shown.
         */
        isGroupedSpecificsTable () {
            return this.isSpecificsTable && this.isSpecificsRegionGrid;
        },

        /**
         * Gets the table data to display, either the specifics table data or the chosen table data.
         * @returns {Object[]} The table data.
         */
        activeTableData () {
            return this.isSpecificsTable ? this.specificsTableData : this.chosenTableData;
        },

        /**
         * Gets the key prefix of the table, forcing a rerender when the specific option or the value display changes.
         * @returns {String} The key prefix.
         */
        tableKeyPrefix () {
            return this.isSpecificsTable ? `specifics-${this.specificOption}-${this.valueDisplay}` : "statistic";
        },

        /**
         * Gets the export data of the specifics table grouped by region.
         * @returns {Array[]|Boolean} The rows of the csv for the grouped specifics table, false otherwise to export the table as displayed.
         */
        specificsExportData () {
            if (!this.isSpecificsRegionGrid) {
                return false;
            }
            return this.getSpecificsExportData(this.getSpecificsChartData(this.statisticsData, this.specificsChartNames));
        },

        /**
         * Gets the table props which mark the statistic and the date shown on the map in the table grouped by region.
         * @returns {Object} The props for the table component, empty if the table is not grouped.
         */
        groupedTableSelection () {
            if (!this.isGroupedSpecificsTable) {
                return {};
            }
            return {
                selectedRowHeader: this.mapStatisticName,
                selectionIcon: {icon: "bi-map", label: this.$t("common:modules.statisticDashboard.shownOnMap")}
            };
        },

        /**
         * Gets the table props which differ between the specifics table and the regular table.
         * @returns {Object} The props for the table component.
         */
        tableBindings () {
            if (this.isSpecificsTable) {
                return {
                    ...this.groupedTableSelection,
                    lazyRows: true,
                    title: this.chosenStatisticName,
                    groupBy: this.isSpecificsRegionGrid ? this.regionColumnName : "",
                    exportData: this.specificsExportData,
                    totalProp: this.getTotalProp(this.addTotalCount && this.valueDisplay !== "relative"),
                    selectedColumn: this.isSpecificsRegionGrid ? this.selectedColumn : this.selectedMapStatisticName,
                    selectMode: this.selectMode
                };
            }
            return {
                title: this.tableData.length <= 1 && this.referenceSubTitle === "" ? this.chosenStatisticName : "",
                exportData: this.exportTableData,
                fixedColumnWithOrder: this.fixedColumn,
                fixedRow: this.fixedRow,
                fixedBottomData: this.testFixedData,
                totalProp: this.getTotalProp(this.addTotalCount),
                selectedColumn: this.selectedColumn,
                selectMode: this.selectMode
            };
        },

        /**
         * Checks if the chart is rendered as line chart, which is the case for at least two selected dates.
         * @returns {Boolean} true for a line chart, false for a bar chart.
         */
        isLineChart () {
            return this.selectedDatesValues.length >= 2;
        },

        /**
         * Checks that both value range bounds are finite numbers in ascending order.
         * @returns {boolean} Whether the value range is valid.
         */
        isValueRangeValid () {
            return Number.isFinite(this.valueRangeMinimum) &&
                Number.isFinite(this.valueRangeMaximum) &&
                this.valueRangeMinimum < this.valueRangeMaximum;
        },

        /**
         * Gets the colors of the bars in difference mode.
         * @returns {String[]|undefined} The rgba strings for negative and positive values, undefined if the color scheme has no difference colors.
         */
        differenceChartColors () {
            return this.colorScheme.differenceCharts?.map(color => convertColor(color, "rgbaString"));
        },

        /**
         * Checks whether specifics are displayed in a grid by region.
         * @returns {Boolean} True if multiple dates and regions are selected.
         */
        isSpecificsRegionGrid () {
            return this.specificsChartNames.length > 0 && this.isLineChart && this.selectedRegionsValues.length > 1;
        }
    },
    watch: {
        /**
         * Updates the map when another statistic is shown on it.
         * If the statistic has no data, e.g. in the overview of all statistics, the style is updated so that the regions are no longer colored.
         * @param {String} statisticName The name of the statistic shown on the map.
         * @returns {void}
         */
        mapStatisticName (statisticName) {
            if (!this.layer) {
                return;
            }
            if (isObject(this.statisticsData?.[statisticName])) {
                this.updateMapStatistic();
                return;
            }
            this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
        },
        /**
         * Shows the default statistic on the map again when the specifics are switched to or from the grid by region.
         * @returns {void}
         */
        isSpecificsRegionGrid () {
            this.resetMapStatistic();
        },
        /**
         * Shows the default statistic on the map again when the shown specific statistics change, e.g. by switching between absolute and relative values.
         * @returns {void}
         */
        specificsChartNames () {
            this.resetMapStatistic();
        },
        selectedReferenceData (val) {
            if (this.selectedRegionsValues.length && this.selectedDates.length) {
                this.checkFilterSettings(this.selectedRegionsValues, this.selectedDatesValues, val);
            }
        },
        /**
         * Watches for changes in selected dates and calls checkFilterSettings.
         * @returns {void}
         */
        selectedDates () {
            this.checkFilterSettings(this.selectedRegionsValues, this.selectedDatesValues, this.selectedReferenceData);
        },
        /**
         * Watches for changes in selected region values and calls checkFilterSettings.
         * @returns {void}
         */
        selectedRegionsValues () {
            if (this.flattenedRegions?.length) {
                this.flattenedRegions[this.flattenedRegions.length - 1].selectedValues = this.selectedRegions;
            }

            if (this.showLimitView) {
                this.removeDeselectedFilteredRegions();
            }
            if (!this.selectedRegionsValues.includes(this.highlightedRegion)) {
                this.highlightedRegion = null;
            }
            this.checkFilterSettings(this.selectedRegionsValues, this.selectedDatesValues, this.selectedReferenceData);
        },
        /**
         * Watches for changes in selected statistic keys and calls checkFilterSettings.
         * @returns {void}
         */
        selectedStatisticsKeys () {
            this.checkFilterSettings(this.selectedRegionsValues, this.selectedDatesValues, this.selectedReferenceData);
        },
        /**
         Creates an overview and updates a chart when the overview is left.
         * @returns {void}
         */
        showGrid () {
            if (this.showGrid || !this.areAllFilterSettingsSet || this.isSpecificsRegionGrid) {
                return;
            }

            this.$nextTick(() => {
                this.stepValues = FeaturesHandler.getStepValue(
                    this.statisticForStepValues,
                    this.numberOfClasses,
                    this.selectedColumn,
                    this.classificationMode,
                    this.allowPositiveNegativeClasses,
                    this.decimalPlaces
                );
                this.handleChartData(
                    this.statisticNameOfChart,
                    this.selectedRegionsValues,
                    this.selectedDatesValues,
                    this.chartData,
                    this.selectedReferenceData?.type,
                    this.specificsChartNames
                );
            });
        },
        /**
         * Updates the table and the chart data when the chosen statistic name changes.
         * If the statistic is chosen by clicking its chart in the overview, the total statistic is shown as in the overview chart.
         * @param {String} statisticName - The new value of `chosenStatisticName`.
         */
        chosenStatisticName (statisticName) {
            this.selectedMapStatisticName = undefined;
            this.specificOption = this.showTotalOfChosenStatistic ? "total" : this.defaultSpecificOption;
            this.showTotalOfChosenStatistic = false;
            this.statisticNameOfChart = [statisticName];
            this.$nextTick(() => {
                this.chosenTableData = this.getTableData(this.statisticsData, statisticName);
                if (!this.statisticsData) {
                    return;
                }
                this.stepValues = FeaturesHandler.getStepValue(
                    this.statisticForStepValues,
                    this.numberOfClasses,
                    this.selectedColumn,
                    this.classificationMode,
                    this.allowPositiveNegativeClasses,
                    this.decimalPlaces
                );
                this.handleChartData(
                    this.statisticNameOfChart,
                    this.selectedRegionsValues,
                    this.selectedDatesValues,
                    this.chartData,
                    this.selectedReferenceData?.type,
                    this.specificsChartNames
                );
            });
        },
        /**
         * Activates the first specifics tag of the chosen statistic if the active specifics tags change.
         * A change of the chosen statistic is handled by the watcher of `chosenStatisticName`.
         * @param {Object} current The chosen statistic name and its new default specific option.
         * @param {Object} previous The previous chosen statistic name and default specific option.
         * @returns {void}
         */
        defaultSpecificOptionOfStatistic (current, previous) {
            if (current.statisticName === previous.statisticName && current.option !== previous.option) {
                this.specificOption = current.option;
            }
        },
        /**
         * Switches to the first active specifics tag if the tag of the chosen specific option is deactivated.
         * Done here and not only in the controls, because the controls are not mounted while the data is reloaded.
         * @param {String[]} tags The active specifics tags of the chosen statistic.
         * @returns {void}
         */
        activeSpecificTags (tags) {
            if (this.specificOption !== "total" && !tags.includes(this.specificOption)) {
                this.specificOption = this.defaultSpecificOption;
            }
        },
        /**
         * Adjusts the chosen statistic name and filtered regions based on the new selection.
         * @param {string[]} val The new value of `selectedStatisticsNames`.
         */
        selectedStatisticsNames (val) {
            if (val.length && !val.includes(this.chosenStatisticName)) {
                this.chosenStatisticName = val[0];
                this.selectedFilteredRegions = this.selectedFilteredRegions.filter(name => this.selectedRegionsValues.includes(name));
            }

            if (!val.length) {
                this.chosenTableData = [];
                this.chosenStatisticName = "";
            }
        },
        legendData: {
            handler (val) {
                this.legendValue = FeaturesHandler.getLegendValue(val, this.decimalPlaces, this.featureWithoutValue);
            },
            deep: true
        },

        classificationMode (val) {
            if (val === "custom") {
                return;
            }
            this.stepValues = FeaturesHandler.getStepValue(
                this.statisticForStepValues,
                this.numberOfClasses,
                this.selectedColumn,
                val,
                this.allowPositiveNegativeClasses,
                this.decimalPlaces
            );
            this.colorPalette = this.createColorPalette();
        },

        allowPositiveNegativeClasses (val) {
            this.stepValues = FeaturesHandler.getStepValue(
                this.statisticForStepValues,
                this.numberOfClasses,
                this.selectedColumn,
                this.classificationMode,
                val,
                this.decimalPlaces
            );
        },

        numberOfClasses (val, oldVal) {
            if (this.classificationMode === "custom" && val > oldVal) {
                return;
            }
            else if (this.classificationMode === "custom") {
                this.stepValues = this.stepValues.slice(0, val);
                return;
            }
            this.stepValues = FeaturesHandler.getStepValue(
                this.statisticForStepValues,
                val,
                this.selectedColumn,
                this.classificationMode,
                this.allowPositiveNegativeClasses,
                this.decimalPlaces
            );
            this.colorPalette = this.createColorPalette();
        },

        selectedColorPaletteIndex () {
            this.colorPalette = this.createColorPalette();
        },

        opacity () {
            this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
        },

        /**
         * Watches for changes in the selected level name. Resets old level and loads the new level data.
         * @returns {void}
         */
        selectedLevelName () {
            this.resetLevel();
            this.initializeData(this.selectedLevel);
        },

        stepValues (val, oldVal) {
            if (val?.length !== oldVal?.length || val.some((value, index) => value !== oldVal[index])) {
                this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
            }
        },

        colorPalette (value, oldValue) {
            if (oldValue.length) {
                this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
            }
        },
        chartTableToggle (val) {
            if (val === "table" && isObject(this.statisticsData) && Object.keys(this.statisticsData).length && this.chosenStatisticName === "") {
                this.chosenTableData = this.getTableData(this.statisticsData, this.chosenStatisticName);
            }
        },
        /**
         * Redraws the map style when the labels are switched on or off.
         * @returns {void}
         */
        showMapLabels () {
            this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
        },
        /**
         * Hides the hover tooltip if tooltips are switched off.
         * @param {Boolean} value true if tooltips should be shown.
         * @returns {void}
         */
        showMapTooltips (value) {
            if (!value) {
                this.overlay?.setPosition(undefined);
                this.clearHoverInfo();
            }
        },
        /**
         * Activates or deactivates the highlighting of clicked regions.
         * @param {Boolean} value true if regions should be highlighted.
         * @returns {void}
         */
        highlightRegions (value) {
            this.clickInteraction?.setActive(value);
            if (!value) {
                this.highlightedRegion = null;
                this.setMapCursor("");
            }
        },
        /**
         * Highlights the clicked region on the map.
         * @returns {void}
         */
        highlightedRegion () {
            this.refreshHighlightOnMap();
        },
        /**
         * Redraws the chart upon change of manual range mode selection.
         * @returns {void}
         */
        manualValueRange () {
            this.updateValueRangeChart();
        },
        /**
         * Redraws the chart with the manual minimum.
         * @returns {void}
         */
        valueRangeMinimum () {
            if (this.manualValueRange && this.isValueRangeValid) {
                this.updateValueRangeChart();
            }
        },
        /**
         * Redraws the chart with the manual maximum.
         * @returns {void}
         */
        valueRangeMaximum () {
            if (this.manualValueRange && this.isValueRangeValid) {
                this.updateValueRangeChart();
            }
        },
        /**
         * Redraws the chart when switching between absolute and relative values.
         * @returns {void}
         */
        valueDisplay () {
            this.redrawChart();
        }
    },
    async created () {
        const isLevelAlreadySelected = Boolean(this.selectedLevelName);

        if (!isLevelAlreadySelected) {
            this.selectedLevelName = this.data[0]?.levelName;
        }
        if (this.showAggregatedView) {
            warnMissingSpecifics(this.data);
        }
        this.layer = await this.addNewLayerIfNotExists({layerName: "statistic-dashboard"});
        this.addHoverInteraction();
        this.addClickInteraction();
        if (isLevelAlreadySelected) {
            this.initializeData(this.selectedLevel);
        }
    },
    deactivated () {
        this.highlightedRegion = null;
        this.refreshHighlightOnMap();
        this.removeHoverInteraction();
        this.removeClickInteraction();
    },
    activated () {
        if (this.layer && !this.hoverInteraction) {
            this.addHoverInteraction();
        }
        if (this.layer && !this.clickInteraction) {
            this.addClickInteraction();
        }
    },
    mounted () {
        if (this.minNumberOfClasses < 2) {
            this.minNumberOfClasses = 2;
        }
        if (this.maxNumberOfClasses < 3 || this.maxNumberOfClasses <= this.minNumberOfClasses) {
            this.maxNumberOfClasses = Math.max(3, this.minNumberOfClasses + 1);
        }
        if (this.numberOfClasses < this.minNumberOfClasses) {
            this.numberOfClasses = this.minNumberOfClasses;
        }
        else if (this.numberOfClasses > this.maxNumberOfClasses) {
            this.numberOfClasses = this.maxNumberOfClasses;
        }
        this.checkFilterSettings(this.selectedRegionsValues, this.selectedDatesValues, this.selectedReferenceData);
        this.statisticNameOfChart = typeof this.chosenStatisticName === "string" && this.chosenStatisticName !== "" ? [this.chosenStatisticName] : this.selectedStatisticsNames;
    },
    beforeUnmount () {
        this.removeHoverInteraction();
        this.removeHoverOverlay();
        this.removeClickInteraction();
        this.gridChartObserver?.disconnect();
        this.abortController.abort();
    },
    methods: {
        .../** @type {Record<string, any>} */
            (mapActions("Maps", ["addInteraction", "addNewLayerIfNotExists", "removeInteraction", "zoomToExtent"])),
        ...mapPiniaActions(useMenuStore, ["changeCurrentComponent"]),
        thousandsSeparator,

        /**
         * Downloads the currently rendered chart as a PNG file.
         * @returns {void}
         */
        downloadCurrentChart () {
            const canvas = this.$el.querySelector("canvas");

            canvas.toBlob((blob) => {
                const link = document.createElement("a");

                link.href = URL.createObjectURL(blob);
                link.download = this.generateDownloadName();
                link.click();

                URL.revokeObjectURL(link.href);
            }, "image/png");
        },

        /**
         * Gets the export data of the specific statistics with one row per region and specific statistic and the dates as columns.
         * @param {Object|null} specificsData The prepared data per specific statistic, e.g. {"Einwohner weiblich": {Hamburg: {"2015": 1234}}}.
         * @returns {Array[]} The rows of the csv including the header row, empty if there is no data.
         */
        getSpecificsExportData (specificsData) {
            if (!isObject(specificsData) || !Object.keys(specificsData).length) {
                return [];
            }

            const names = Object.keys(specificsData),
                  regions = Object.keys(specificsData[names[0]]),
                  dates = Object.keys(specificsData[names[0]][regions[0]] ?? {}),
                  header = [
                      this.$t("common:modules.statisticDashboard.label.area"),
                      this.$t("common:modules.statisticDashboard.label.statistic_one"),
                      ...dates
                  ],
                  rows = [];

            regions.forEach(region => {
                names.forEach(name => {
                    rows.push([region, name, ...dates.map(date => specificsData[name][region]?.[date] ?? "")]);
                });
            });

            return [header, ...rows];
        },
        /**
         * Generates a filename based on the chart title and current date.
         * @returns {string} The filename.
         */
        generateDownloadName () {
            const date = dayjs().format("YYYY-MM-DD");
            let title = this.statisticNameOfChart[0];

            if (this.specificsChartNames.length && this.specificsChartName) {
                title = this.specificsChartName;
            }

            if (isObject(this.selectedReferenceData)) {
                if (this.selectedReferenceData.type === "region") {
                    title += ChartProcessor.getDifferenceModeText(this.selectedReferenceData.value);
                }
                else if (this.selectedReferenceData.type === "date") {
                    title += ChartProcessor.getDifferenceModeText(this.selectedReferenceData.value.title);

                }
            }

            return `${title}-${date}.png`;
        },

        /**
         * Redraws the chart of the chosen statistic with the current settings.
         * @returns {void}
         */
        redrawChart () {
            if (this.selectedSpecificRegion && !this.showGrid && this.isSpecificsRegionGrid) {
                this.openSpecificRegionChart(this.selectedSpecificRegion);
                return;
            }

            this.handleChartData(
                this.statisticNameOfChart,
                this.selectedRegionsValues,
                this.selectedDatesValues,
                this.chartData,
                this.selectedReferenceData?.type,
                this.specificsChartNames
            );
        },

        /**
         * Loads the exportable table data by processing the statistics data using the downloadData function.
         * @returns {void}
         */
        loadTableExportData () {
            this.downloadData((data) => {
                if (data) {
                    this.exportTableData = data;
                }
                else {
                    this.exportTableData = {};
                }
            });
        },
        /**
         * Prepares the statistic data for the CSV download.
         * If a single statistic is chosen (chosenStatisticName), only this statistic is exported.
         * If all statistics are shown (chosenStatisticName is "all" or empty), all selected statistics are exported.
         * @param {Function} onsuccess The function which is called when the data is ready to download.
         * @returns {void}
         */
        downloadData (onsuccess) {
            if (typeof onsuccess !== "function") {
                return;
            }

            if (!isObject(this.statisticsData)) {
                onsuccess(null);
                return;
            }

            const csv = {},
                  csvHeader = [""],
                  csvSubHeader = ["Gebiet"],
                  chosenStatistic = this.statisticsData?.[this.chosenStatisticName],
                  statistics = isObject(chosenStatistic) ? {[this.chosenStatisticName]: chosenStatistic} : this.statisticsData;
            let elements = [];

            Object.entries(statistics).forEach(([statisticName, statisticValues]) => {
                const statisticAreaNames = Object.keys(statisticValues),
                      statisticTimeLabels = Object.keys(statisticValues[statisticAreaNames[0]]).reverse(),
                      amount = statisticTimeLabels.length;

                csvSubHeader.push(...statisticTimeLabels);
                for (let i = 0; i < amount; i++) {
                    csvHeader.push(statisticName);
                }
                statisticAreaNames.forEach(statisticAreaName => {
                    if (!Array.isArray(csv[statisticAreaName])) {
                        csv[statisticAreaName] = [];
                    }
                    const statisticTimeValues = Object.values(statisticValues[statisticAreaName]).reverse();

                    csv[statisticAreaName].push(...statisticTimeValues);
                });
            });
            elements = Object.entries(csv).map(([area, values]) => [area, ...values]);

            onsuccess([csvHeader, csvSubHeader, ...elements]);
        },

        /**
         * Gets the unique values for the inputs of the filter for the given level.
         * @param {Object} level The level to get the unique values for.
         * @param {Object} level.mappingFilter The mapping object which holds the configuration of the time attribute and region name attribute.
         * @param {Object} level.timeAttribute The config object for the time attribute.
         * @param {String} level.timeAttribute.attrName The attrName of the time attribute.
         * @param {String} level.timeAttribute.inputFormat The format of the incoming date.
         * @param {String} level.timeAttribute.outputFormat The format in which the date should be displayed to the user.
         * @param {Object} level.regionNameAttribute The config object of the region name attribute.
         * @param {String} level.regionNameAttribute.attrName The attrName of the region name attribute.
         * @returns {Object} An object with the time and region attrName as key and an unique value list as value.
         */
        async getUniqueValuesForLevel (level) {
            if (!isObject(level) || !isObject(level.mappingFilter) || !isObject(level.mappingFilter.timeAttribute) || !isObject(level.mappingFilter.regionNameAttribute)) {
                return {};
            }
            const layerIds = Array.isArray(level.layerId) ? level.layerId : [level.layerId],
                  timeAttribute = level.mappingFilter.timeAttribute.attrName,
                  timeInputFormat = level.mappingFilter.timeAttribute.inputFormat,
                  timeOutputFormat = level.mappingFilter.timeAttribute.outputFormat,
                  regionNameAttributes = level.mappingFilter.regionNameAttribute.attrName,
                  allLayerUniqueValues = await Promise.all(layerIds.map((layerId, index) => {
                      const regionNameAttribute = Array.isArray(regionNameAttributes) ? regionNameAttributes[index] : regionNameAttributes;

                      return FetchDataHandler.getUniqueValues(layerId, [timeAttribute, regionNameAttribute], timeInputFormat, timeOutputFormat);
                  })),
                  uniqueValues = {};

            allLayerUniqueValues.forEach(layerUniqueValues => {
                Object.entries(layerUniqueValues || {}).forEach(([attributeName, values]) => {
                    uniqueValues[attributeName] = {...uniqueValues[attributeName], ...values};
                });
            });

            return uniqueValues;
        },

        /**
         * Get the direction of the bar chart.
         * @param {String[]} regions - The selected regions for the statistic(s).
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @returns {String} horizontal or vertical.
         */
        getChartDirection (regions, differenceMode) {
            const regionsLength = differenceMode === false ? regions.length : regions.length - 1,
                  chartDirectionValue = this.selectedLevel?.chartDirectionValue ? this.selectedLevel?.chartDirectionValue : 5;

            return regionsLength < chartDirectionValue ? "vertical" : "horizontal";
        },

        /**
         * Gets all regions list with all option
         * @param {String[]} regions The regions.
         * @returns {Object[]} All regions
         */
        getAllRegions (regions) {
            const result = [];

            if (!Array.isArray(regions) || !regions.length) {
                return [];
            }

            result.push({value: regions, title: "Alle Gebiete"});

            regions.forEach(region => {
                result.push({value: region, title: region});
            });

            return result;
        },
        /**
         * Sets the sorted rows.
         * @param {Array[]} value - An array of arrays of sorted rows.
         * @returns {void}
         */
        setSortedRows (value) {
            this.sortedRows = value;
        },
        /**
         * Checks if there is a reference value for the regions or dates and merges them.
         * @param {String[]} regions - The selected regions for the statistic(s).
         * @param {String[]} dates - The selected dates for the statistic(s).
         * @param {Object} referenceData - The selected reference data.
         * @returns {void}
         */
        checkFilterSettings (regions, dates, referenceData) {
            if (!this.areAllFilterSettingsSet) {
                this.handleReset();
                return;
            }
            if (!isObject(referenceData)) {
                this.handleFilterSettings(regions, dates, false);
                return;
            }
            const isReferenceRegionSelected = typeof referenceData.value === "string" && regions.includes(referenceData.value),
                  isReferenceDateSelected = isObject(referenceData.value) && dates.includes(referenceData.value.value);

            if (isReferenceRegionSelected || isReferenceDateSelected) {
                // the selectedReferenceData watcher starts a new check without reference
                this.selectedReferenceData = undefined;
                return;
            }
            if (typeof referenceData.value === "string") {
                const regionsWithReference = JSON.parse(JSON.stringify(regions));

                if (!regionsWithReference.includes(referenceData.value)) {
                    regionsWithReference.push(referenceData.value);
                }
                this.handleFilterSettings([...new Set(regionsWithReference)], dates, "region");
            }
            else if (isObject(referenceData.value) && typeof referenceData.value.title === "string") {
                this.handleFilterSettings(regions, [...new Set([...dates, referenceData.value.value])], "date");
            }
        },

        /**
         * Returns the color palette for choropleth map and legend.
         * @returns {Number[][]} - An array of rgb arrays containing the color palette.
         */
        createColorPalette () {
            const key = this.selectableColorPalettes[this.selectedColorPaletteIndex].key,
                  hexPalette = colorbrewer[key][this.numberOfClasses],
                  palette = hexPalette.map(color => convertColor(color, "rgb"));

            return palette;
        },

        /**
         * Updates the features displayed on the map and their styles.
         * @param {String} date - The chosen date from the column.
         * @param {Object} [selectedReferenceData] - The selected reference data.
         * @returns {void}
         */
        updateFeatureStyle (date, selectedReferenceData) {
            const regionNameAttribute = this.getSelectedLevelRegionNameAttributeInDepth(this.selectedLevel?.mappingFilter?.regionNameAttribute).attrName,
                  styleFunction = FeaturesHandler.getStyleFunction(
                      this.statisticsData?.[this.mapStatisticName],
                      this.colorPalette.map(v => [...v, this.opacity]),
                      date,
                      regionNameAttribute,
                      this.stepValues,
                      selectedReferenceData?.type === "region" ? selectedReferenceData.value : null,
                      this.colorScheme.referenceRegion,
                      {showLabels: this.showMapLabels, formatValue: this.formatMapValue}
                  );

            this.layer.setStyle(this.getStyleFunctionWithHighlight(styleFunction, regionNameAttribute));

            this.scheduleStyleIdUpdate();

            if (isObject(this.statisticsData?.[this.mapStatisticName])) {
                this.featureWithoutValue = Object.values(this.statisticsData[this.mapStatisticName]).some(
                    regionValue => !isNumber(regionValue[date])
                );
            }

            this.legendData = {
                "color": this.colorPalette.map(v => [...v, this.opacity]),
                "value": this.stepValues
            };
        },

        /**
         * Updates the style ids of the features in the next tick. Several calls within the same tick are combined to one update.
         * @returns {void}
         */
        scheduleStyleIdUpdate () {
            if (this.isStyleIdUpdateScheduled) {
                return;
            }
            this.isStyleIdUpdateScheduled = true;
            this.$nextTick(() => {
                this.isStyleIdUpdateScheduled = false;
                this.layer?.getSource()?.getFeatures()?.forEach((feature, index) => {
                    if (this.layer.getStyleFunction()?.call(this.layer, feature) !== null) {
                        feature.set("masterportal_attributes", {
                            styleId: index + 1
                        });
                    }
                });
            });
        },

        /**
         * Formats a statistic value for the map label.
         * @param {Number} value The raw value.
         * @returns {String} The formatted value or "-" if there is none.
         */
        formatMapValue (value) {
            if (typeof value !== "number" || isNaN(value)) {
                return "-";
            }
            return getNumberFormat(i18next.language, {maximumFractionDigits: this.maxDecimalPlaces}).format(value);
        },

        /**
         * Updates the created reference tag.
         * @param {String} date the selected date
         * @param {Object} selectedLevel the selected level
         * @param {Object} referenceFeatures the selected region reference
         * @returns {void}
         */
        updateReferenceTag (date, selectedLevel, referenceFeatures) {
            if (typeof date !== "undefined" && isObject(selectedLevel) && isObject(referenceFeatures)) {
                const selectedLevelDateAttribute = this.getSelectedLevelDateAttribute(selectedLevel);

                if (isObject(selectedLevelDateAttribute)) {
                    Object.entries(referenceFeatures).forEach(([key, val]) => {
                        const formattedDate = dayjs(key).format(selectedLevelDateAttribute.outputFormat);

                        if (formattedDate === date) {
                            this.selectedReferenceValueTag = val;
                        }
                    });
                }
            }
        },

        /**
         * Handles the click on a table column.
         * In the table of the specific statistics, which is not grouped by region, the columns are the specific statistics, otherwise the dates.
         * @param {String} columnName - The name of the selected column.
         * @returns {void}
         */
        onColumnSelected (columnName) {
            if (this.isSpecificsTable && !this.isSpecificsRegionGrid) {
                this.setSelectedMapStatistic(columnName);
                return;
            }
            this.setSelectedColumn(columnName);
        },

        /**
         * Shows the given specific statistic on the map for the selected date.
         * @param {String} statisticName - The name of the specific statistic.
         * @returns {void}
         */
        setSelectedMapStatistic (statisticName) {
            this.selectedMapStatisticName = statisticName;
        },

        /**
         * Shows the default statistic on the map again instead of a selected specific statistic.
         * @returns {void}
         */
        resetMapStatistic () {
            this.selectedMapStatisticName = undefined;
        },

        /**
         * Shows the specific statistic of the given row of the table grouped by region on the map.
         * @param {Object|null} row The clicked row or null.
         * @returns {Boolean} true if another statistic is shown on the map, false otherwise.
         */
        selectMapStatisticOfRow (row) {
            const statisticName = row?.[this.groupedSpecificsTitleColumn];

            if (!this.isGroupedSpecificsTable || statisticName === this.mapStatisticName || !this.specificsChartNames.includes(statisticName)) {
                return false;
            }
            this.setSelectedMapStatistic(statisticName);
            return true;
        },

        /**
         * Handles the click on a table row: shows the specific statistic of the row on the map and highlights the region of the row.
         * An already highlighted region stays highlighted if only the statistic is changed.
         * @param {Object|null} row The clicked row or null.
         * @returns {void}
         */
        onRowSelected (row) {
            const isStatisticChanged = this.selectMapStatisticOfRow(row);

            if (isStatisticChanged && row.id === this.highlightedRegion) {
                return;
            }
            this.setHighlightedRegionFromTable(row);
        },

        /**
         * Updates the classification and the style of the map for the statistic shown on the map.
         * @returns {void}
         */
        updateMapStatistic () {
            this.updateMapClassification();
            this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
        },

        /**
         * Set the selected table column.
         * @param {String} value - The selected column (date).
         * @returns {void}
         */
        setSelectedColumn (value) {
            if (this.selectedReferenceData?.type === "region") {
                this.updateReferenceTag(value, this.selectedLevel, this.referenceFeatures);
            }

            this.selectedColumn = value;
            this.updateMapClassification();
        },

        /**
         * Updates the classification of the map for the statistic shown on the map and the selected column.
         * @returns {void}
         */
        updateMapClassification () {
            this.noDataInColumn = undefined;

            if (this.classificationMode === "custom") {
                this.noDataInColumn =
                    FeaturesHandler.getStatisticValuesByDate(this.statisticsData[this.mapStatisticName], this.selectedColumn).length === 0;
                this.updateFeatureStyle(this.selectedColumn, this.selectedReferenceData);
                return;
            }

            this.stepValues = FeaturesHandler.getStepValue(
                this.statisticForStepValues,
                this.numberOfClasses,
                this.selectedColumn,
                this.classificationMode,
                this.allowPositiveNegativeClasses,
                this.decimalPlaces
            );
        },

        /**
         * Formats the filter expression based on if isDateAttribute is true.
         * @param {String|Number} expression The expression to format.
         * @param {Boolean} isDateAttribute The flag to decide wether formatted as date or not.
         * @returns {String} the formatted expression.
         */
        formatFilterExpression (expression, isDateAttribute) {
            if (typeof expression === "undefined" || typeof isDateAttribute !== "boolean") {
                return expression;
            }
            let formattedExpression = "";

            if (isDateAttribute) {
                formattedExpression = `DATE('${expression}')`;
            }
            else {
                formattedExpression = typeof expression === "string" ? `'${expression}'` : `${expression}`;
            }
            return formattedExpression;
        },
        /**
         * Parses an existing ol filter into an OAF filter string.
         * @param {ol/format/Filter} filter The filter to parse.
         * @returns {String} The parsed oaf filter string.
         */
        parseOLFilterToOAF (filter) {
            if (!filter || !isObject(filterMap)) {
                return "";
            }
            const operator = filterMap[filter?.tagName_],
                  dateAttributeName = this.getSelectedLevelDateAttribute(this.selectedLevel)?.attrName;
            let parsedFilter = "";

            if (!Array.isArray(filter?.conditions)) {
                if (filter?.expression && filter?.propertyName && operator) {
                    return `${filter.propertyName} ${operator} ${this.formatFilterExpression(filter.expression, filter.propertyName === dateAttributeName)}`;
                }
                return parsedFilter;
            }
            filter.conditions.forEach((condition, idx) => {
                if (Object.prototype.hasOwnProperty.call(condition, "conditions")) {
                    parsedFilter += `(${this.parseOLFilterToOAF(condition, filterMap)})`;
                    if (idx < filter.conditions.length - 1) {
                        parsedFilter += ` ${operator} `;
                    }
                    return;
                }
                parsedFilter += `${condition.propertyName} ${filterMap[condition.tagName_]} `;
                parsedFilter += this.formatFilterExpression(condition.expression, condition.propertyName === dateAttributeName);
                if (idx < filter.conditions.length - 1) {
                    parsedFilter += ` ${operator} `;
                }
            });
            return parsedFilter;
        },

        /**
         * Splits the regions into chunks whose url encoded OAF filter does not exceed the given length.
         * @param {String[]} regions - The regions to split.
         * @param {String} regionAttrName - The attribute name of the region.
         * @param {Number} maxLength - The maximum url encoded filter length of a chunk.
         * @returns {String[][]} The chunks of regions.
         */
        getRegionChunks (regions, regionAttrName, maxLength) {
            if (!Array.isArray(regions) || typeof regionAttrName !== "string" || typeof maxLength !== "number") {
                return [];
            }
            const chunks = [];
            let currentChunk = [],
                currentLength = 0;

            regions.forEach(region => {
                const regionLength = encodeURIComponent(`${regionAttrName} = '${region}' OR `).length;

                if (currentChunk.length && currentLength + regionLength > maxLength) {
                    chunks.push(currentChunk);
                    currentChunk = [];
                    currentLength = 0;
                }
                currentChunk.push(region);
                currentLength += regionLength;
            });
            if (currentChunk.length) {
                chunks.push(currentChunk);
            }
            return chunks;
        },

        /**
         * Gets the OAF filters to request the given regions and dates.
         * OAF filters are sent as url parameter and servers reject too long urls.
         * That is why a too long filter is split into one filter per chunk of regions.
         * @param {ol/format/Filter} filter - The filter for all regions and dates.
         * @param {String[]} regions - The selected regions for the statistic(s).
         * @param {String[]} dates - The selected dates for the statistic(s).
         * @param {String} regionAttrName - The attribute name of the region.
         * @returns {String[]} The OAF filters, one for each request.
         */
        getOAFFilters (filter, regions, dates, regionAttrName) {
            const oafFilter = this.parseOLFilterToOAF(filter);

            if (encodeURIComponent(oafFilter).length <= maxOafFilterLength) {
                return [oafFilter];
            }
            const dateAttrName = this.getSelectedLevelDateAttribute(this.selectedLevel)?.attrName,
                  dateFilter = dates.length === this.dates.length ? undefined : this.getFilterForList(dates, dateAttrName),
                  maxRegionFilterLength = maxOafFilterLength - encodeURIComponent(this.parseOLFilterToOAF(dateFilter)).length;

            return this.getRegionChunks(regions, regionAttrName, maxRegionFilterLength).map(chunk => {
                const regionFilter = this.getFilterForList(chunk, regionAttrName);

                return this.parseOLFilterToOAF(dateFilter ? andFilter(dateFilter, regionFilter) : regionFilter);
            });
        },

        /**
         * Fetches the features of the given OAF layer with one request for each filter.
         * @param {Object} layer - The raw OAF layer.
         * @param {String[]} filters - The OAF filters.
         * @param {String[]} propertyNames - The properties to request.
         * @returns {Promise<Object[]>} The features of all requests.
         */
        async fetchOAFFeatures (layer, filters, propertyNames) {
            const features = await Promise.all(filters.map(filter => getOAFFeature.getOAFFeatureGet(
                layer.url,
                layer.collection,
                {
                    signal: this.abortController.signal,
                    filter,
                    filterCrs: this.selectedLevel.oafRequestCRS,
                    crs: this.selectedLevel.oafRequestCRS,
                    propertyNames,
                    limit: 10000,
                    skipGeometry: true
                }
            )));

            return features.flat();
        },

        /**
         * Handles the filter settings and starts a POST request based on given settings.
         * @param {String[]} regions - The selected regions for the statistic(s).
         * @param {String[]} dates - The selected dates for the statistic(s).
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @returns {void}
         */
        async handleFilterSettings (regions, dates, differenceMode) {
            if (!this.selectedLevel) {
                return;
            }
            this.handleReset();
            this.isFeatureLoaded = false;

            for (const [index, layerId] of this.selectedLevel.layerId.entries()) {
                const selectedLayer = this.getRawLayerByLayerId(layerId),
                      selectedLayerGfiAttributes = selectedLayer.gfiAttributes,
                      selectedStatistics = Object.values(this.selectedStatistics).filter(statistic => Object.prototype.hasOwnProperty.call(selectedLayerGfiAttributes || {}, statistic.key)),
                      statsKeys = selectedStatistics.map(statistic => statistic.key),
                      selectedLevelRegionNameAttribute = this.getSelectedLevelRegionNameAttributeInDepth(this.selectedLevel.mappingFilter.regionNameAttribute),
                      selectedLevelDateAttribute = this.getSelectedLevelDateAttribute(this.selectedLevel),
                      payload = {
                          featureTypes: [selectedLayer.featureType],
                          featureNS: selectedLayer.featureNS,
                          srsName: this.projection.getCode(),
                          propertyNames: [...statsKeys, selectedLevelRegionNameAttribute.attrName[index], selectedLevelDateAttribute.attrName, this.selectedLevel.geometryAttribute[index]],
                          filter: this.getFilter(regions, dates, selectedLevelRegionNameAttribute.attrName[index])
                      };

                let response = null,
                    statFeatures = [];

                if (selectedLayer.typ === "WFS") {
                    response = await getFeature.getFeaturePOST(selectedLayer.url, payload, error => {
                        console.error(error);
                    });
                    const loadedFeatures = new WFS().readFeatures(response);

                    this.layer.getSource().addFeatures(loadedFeatures);
                    statFeatures = new GeoJSON().writeFeaturesObject(loadedFeatures).features;
                }
                else if (selectedLayer.typ === "OAF") {
                    payload.propertyNames.splice(payload.propertyNames.indexOf(this.selectedLevel.geometryAttribute[index]), 1);
                    try {
                        statFeatures = await this.fetchOAFFeatures(
                            selectedLayer,
                            this.getOAFFilters(payload.filter, regions, dates, selectedLevelRegionNameAttribute.attrName[index]),
                            payload.propertyNames
                        );
                    }
                    catch (error) {
                        if (!(error instanceof CanceledError)) {
                            console.error(error);
                        }
                        return;
                    }
                }
                this.statisticsData = Object.assign({}, this.statisticsData, this.prepareStatisticsData(statFeatures, statsKeys, regions, dates, selectedLevelDateAttribute, selectedLevelRegionNameAttribute.attrName[index], differenceMode));
                if (typeof differenceMode === "string") {
                    this.chartData = this.getChartDataOutOfDifference(statFeatures, statsKeys, regions, dates, selectedLevelDateAttribute, selectedLevelRegionNameAttribute.attrName[index], differenceMode);
                }
                else {
                    this.chartData = this.statisticsData;
                }
            }

            if (differenceMode) {
                this.referenceFeatures = {};
            }
            this.isFeatureLoaded = true;
            this.prepareData(regions, dates, differenceMode);
        },

        /**
         * Gets the column (date title) to show on the map. Keeps the current column if it is one of the given dates, otherwise the first date is used.
         * @param {String|undefined} column The currently selected column.
         * @param {String[]} dates The values of the selected dates.
         * @returns {String|undefined} The column to show, undefined if no date is given.
         */
        getSelectedColumnOfDates (column, dates) {
            const titles = (Array.isArray(dates) ? dates : [])
                .map(date => this.timeStepsFilter.find(({value}) => value === date)?.title)
                .filter(title => typeof title === "string");

            return titles.includes(column) ? column : titles[0];
        },

        /**
         * Prepares and sets the data.
         * @param {String[]} regions - The regions of the statistic wanted.
         * @param {String[]} dates - The dates of the statistic wanted.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') otherwise false.
         * @returns {void}
         */
        async prepareData (regions, dates, differenceMode) {
            this.tableData = this.getTableData(this.statisticsData);
            this.chosenTableData = this.getTableData(this.statisticsData, this.chosenStatisticName);
            this.chartCounts = this.selectedStatisticsNames.length;

            this.handleChartData(this.statisticNameOfChart, regions, dates, this.chartData, differenceMode, this.specificsChartNames);

            this.selectedColumn = this.getSelectedColumnOfDates(this.selectedColumn, dates);
            if (this.selectedStatisticsNames.length && this.classificationMode !== "custom") {
                this.stepValues = FeaturesHandler.getStepValue(
                    this.statisticForStepValues,
                    this.numberOfClasses,
                    this.selectedColumn,
                    this.classificationMode,
                    this.allowPositiveNegativeClasses,
                    this.decimalPlaces
                );
                this.colorPalette = this.createColorPalette();
            }
            else if (this.selectedStatisticsNames.length) {
                this.updateFeatureStyle(
                    this.selectedColumn,
                    this.selectedReferenceData);
            }
            this.showNoLegendData = !this.selectedStatisticsNames.length;
            if (this.selectedColumn) {
                this.$nextTick(() => {
                    this.updateReferenceTag(this.selectedColumn, this.selectedLevel, this.referenceFeatures);
                });
            }
        },
        /**
         * Adds a hover interaction to the map to display info overlay when hovering over a feature.
         * @returns {void}
         */
        addHoverInteraction () {
            const map = mapCollection.getMap("2D"),
                  debouncedUpdateInfo = debounce(feature => {
                      this.updateHoverInfo(feature);
                  }, 200),
                  debouncedClearInfo = debounce(() => {
                      this.overlay?.setPosition(undefined);
                      this.clearHoverInfo();
                  }, 200);

            if (!map || !this.$refs.hoverInfoOverlay) {
                return;
            }

            if (!this.overlay) {
                this.overlay = markRaw(new Overlay({
                    element: this.$refs.hoverInfoOverlay,
                    positioning: "bottom-left",
                    stopEvent: false,
                    offset: [10, 10]
                }));
                map.addOverlay(this.overlay);
            }

            this.hoverInteraction = new Select({
                condition: pointerMove,
                layers: [this.layer],
                style: null
            });

            this.addInteraction(this.hoverInteraction);

            this.hoverInteraction.on("select", (event) => {
                const feature = event.selected[0];

                this.updateMapCursor(feature);
                if (!this.showMapTooltips) {
                    return;
                }
                if (feature) {
                    this.overlay.setPosition(event.mapBrowserEvent.coordinate);
                    debouncedUpdateInfo(feature);
                }
                else {
                    debouncedClearInfo();
                }
            });
        },
        /**
         * Adds a click interaction to the map to highlight the clicked region on the map and in the table.
         * @returns {void}
         */
        addClickInteraction () {
            this.clickInteraction = new Select({
                condition: singleClick,
                layers: [this.layer],
                style: null
            });
            this.clickInteraction.setActive(this.highlightRegions);
            this.addInteraction(this.clickInteraction);

            this.clickInteraction.on("select", (event) => {
                const feature = event.selected[0];

                event.target.getFeatures().clear();
                this.setHighlightedRegionFromMap(feature);
            });
        },
        /**
         * Removes the click interaction from the map.
         * @returns {void}
         */
        removeClickInteraction () {
            this.removeInteraction(this.clickInteraction);
            this.clickInteraction = null;
        },
        /**
         * Shows a pointer cursor while hovering a region of the statistic layer, if regions can be highlighted.
         * @param {ol/Feature|undefined} feature The hovered feature or undefined if no region is hovered.
         * @returns {void}
         */
        updateMapCursor (feature) {
            this.setMapCursor(this.highlightRegions && feature ? "pointer" : "");
        },
        /**
         * Sets the cursor of the 2D map.
         * @param {String} cursor The css cursor value, an empty string resets it.
         * @returns {void}
         */
        setMapCursor (cursor) {
            const target = mapCollection.getMap("2D")?.getTargetElement();

            if (target) {
                target.style.cursor = cursor;
            }
        },
        /**
         * Toggles the highlighted region: an already highlighted region is reset, otherwise the given region is highlighted.
         * @param {String|undefined|null} region The clicked region.
         * @returns {void}
         */
        toggleHighlightedRegion (region) {
            this.highlightedRegion = typeof region === "string" && region !== this.highlightedRegion ? region : null;
        },
        /**
         * Sets the highlighted region from the clicked feature on the map.
         * @param {ol/Feature|undefined} feature The clicked feature or undefined if nothing was clicked.
         * @returns {void}
         */
        setHighlightedRegionFromMap (feature) {
            if (!this.highlightRegions) {
                return;
            }
            this.toggleHighlightedRegion(FeaturesHandler.getRegionOfFeature(feature, this.getRegionNameKeys()));
        },
        /**
         * Gets the keys of the region name attribute of the selected level.
         * @returns {String[]|String|undefined} The region name keys.
         */
        getRegionNameKeys () {
            return this.getSelectedLevelRegionNameAttributeInDepth(this.selectedLevel?.mappingFilter?.regionNameAttribute).attrName;
        },
        /**
         * Sets the highlighted region from the clicked table row and centers the map on it.
         * @param {Object|null} row The clicked row or null.
         * @returns {void}
         */
        setHighlightedRegionFromTable (row) {
            if (!this.highlightRegions) {
                return;
            }
            this.toggleHighlightedRegion(row?.id);
            this.centerMapOnRegion(this.highlightedRegion);
        },
        /**
         * Moves the map with an animation to the feature of the given region without zooming in.
         * The map only zooms out if the region does not fit into the current view.
         * @param {String|null} region The region name.
         * @returns {void}
         */
        centerMapOnRegion (region) {
            const extent = this.getFeatureOfRegion(region)?.getGeometry()?.getExtent();

            if (!extent) {
                return;
            }
            this.zoomToExtent({extent, options: {maxZoom: mapCollection.getMapView("2D").getZoom()}});
        },
        /**
         * Gets the feature of the given region from the statistic layer.
         * @param {String|null} region The region name.
         * @returns {ol/Feature|undefined} The feature or undefined if not found.
         */
        getFeatureOfRegion (region) {
            if (typeof region !== "string") {
                return undefined;
            }
            const regionKeys = this.getRegionNameKeys();

            return this.layer?.getSource()?.getFeatures()
                .find(feat => FeaturesHandler.getRegionOfFeature(feat, regionKeys) === region);
        },
        /**
         * Wraps the given style function, so that the feature of the highlighted region gets an emphasized stroke.
         * @param {Function} styleFunction The style function of the statistic layer.
         * @param {String[]|String} regionNameAttribute The keys to the region in the feature.
         * @returns {Function} The style function including the highlight.
         */
        getStyleFunctionWithHighlight (styleFunction, regionNameAttribute) {
            return (feature, resolution) => {
                const style = styleFunction(feature, resolution);

                return FeaturesHandler.getRegionOfFeature(feature, regionNameAttribute) === this.highlightedRegion
                    ? FeaturesHandler.createHighlightStyle(style)
                    : style;
            };
        },
        /**
         * Rerenders the statistic layer, so that its style function applies the highlight of the current region.
         * @returns {void}
         */
        refreshHighlightOnMap () {
            this.layer?.changed();
        },

        /**
         * Removes the hover interaction from the map and hides the info overlay.
         * The overlay stays on the map to be reused, because ol-cesium keeps observing its element after the overlay is removed.
         * @returns {void}
         */
        removeHoverInteraction () {
            this.setMapCursor("");
            if (this.hoverInteraction) {
                this.removeInteraction(this.hoverInteraction);
                this.hoverInteraction = null;
            }
            this.overlay?.setPosition(undefined);
            this.clearHoverInfo();
        },
        /**
         * Removes the info overlay from the map.
         * @returns {void}
         */
        removeHoverOverlay () {
            if (this.overlay) {
                this.overlay.getMap()?.removeOverlay(this.overlay);
                this.overlay = null;
            }
        },
        /**
         * Updates the hover overlay to show the region name and one statistic value.
         * @param {ol/Feature} feature - The hovered feature.
         * @returns {void}
         */
        updateHoverInfo (feature) {
            if (!feature || typeof feature.get !== "function") {
                this.clearHoverInfo();
                return;
            }

            const {selectedLevel, statisticsData, mapStatisticName, selectedColumn, $refs, getSelectedLevelRegionNameAttributeInDepth, maxDecimalPlaces} = this,
                  regionNameAttribute = getSelectedLevelRegionNameAttributeInDepth(selectedLevel?.mappingFilter?.regionNameAttribute).attrName,
                  region = feature.get(regionNameAttribute),
                  statName = mapStatisticName,
                  statisticData = statisticsData?.[statName],
                  rawValue = statisticData?.[region]?.[selectedColumn],
                  groupSeparator = Intl.NumberFormat(i18next.language).formatToParts(1000.1).find(part => part.type === "group").value,
                  decimalSeparator = Intl.NumberFormat(i18next.language).formatToParts(1000.1).find(part => part.type === "decimal").value,
                  overlayEl = $refs.hoverInfoOverlay,
                  titleEl = document.createElement("strong"),
                  lineEl = document.createElement("div"),
                  labelEl = document.createElement("span"),
                  valueEl = document.createElement("span");

            let formattedValue = rawValue;

            if (typeof rawValue === "number" || (typeof rawValue === "string" && (/^[\d.,]+$/).test(rawValue))) {
                if (typeof maxDecimalPlaces === "number" && !isNaN(rawValue)) {
                    formattedValue = Number(parseFloat(rawValue).toFixed(maxDecimalPlaces));
                }
                formattedValue = thousandsSeparator(formattedValue, groupSeparator, decimalSeparator, true);
            }

            if (!region) {
                this.clearHoverInfo();
                return;
            }

            if (!overlayEl) {
                return;
            }

            overlayEl.innerHTML = "";
            overlayEl.style.display = "block";

            titleEl.textContent = region;
            labelEl.textContent = `${statName}:`;
            valueEl.textContent = formattedValue ?? "Keine Daten vorhanden!";

            lineEl.appendChild(labelEl);
            lineEl.appendChild(valueEl);

            overlayEl.appendChild(titleEl);
            overlayEl.appendChild(lineEl);
        },
        /**
         * Clears the hover overlay content and hides it.
         * @returns {void}
         */
        clearHoverInfo () {
            if (this.$refs.hoverInfoOverlay) {
                this.$refs.hoverInfoOverlay.style.display = "none";
                this.$refs.hoverInfoOverlay.innerHTML = "";
            }
        },
        /**
         * Handles chart data and resets the showGrid property.
         * @param {String[]} filteredStatistics The statistics.
         * @param {String[]} regions The regions.
         * @param {String[]} dates The dates.
         * @param {Object} preparedData The prepared data.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @param {String[]} specificsChartNames The names of the specific charts to handle.
         * @returns {void}
         */
        handleChartData (filteredStatistics, regions, dates, preparedData, differenceMode, specificsChartNames) {
            const directionBarChart = this.getChartDirection(regions, differenceMode);

            this.manualValueRange = false;
            this.destroySpecificsGridCharts();

            if (filteredStatistics.length > 1) {
                this.prepareGridCharts(filteredStatistics, preparedData, directionBarChart, differenceMode, this.isLineChart);
            }

            else if (specificsChartNames?.length > 0) {
                const specificsData = this.getSpecificsChartData(preparedData, this.specificsChartNames);

                if (specificsData && this.isSpecificsRegionGrid) {
                    this.prepareSpecificsGridCharts(specificsData, this.selectedRegionsValues);
                    return;
                }

                this.showGrid = false;
                this.$nextTick(() => {
                    this.prepareSpecificsChart(specificsData, directionBarChart);
                });
            }

            else if ((regions.length >= 1 || this.showLimitView) && preparedData?.[filteredStatistics[0]]) {
                if (this.isLineChart) {
                    this.$nextTick(() => {
                        this.prepareChartData(filteredStatistics[0], preparedData[filteredStatistics[0]], undefined, "line", undefined, differenceMode);
                    });
                    return;
                }
                this.$nextTick(() => {
                    this.prepareChartData(filteredStatistics[0], preparedData[filteredStatistics[0]], undefined, "bar", directionBarChart, differenceMode);
                });
            }
        },
        /**
         * Prepares the charts for the grid and also creates canvas elements for each chart to render on.
         * @param {String[]} filteredStatistics The statistics.
         * @param {Object} preparedData The prepared data.
         * @param {String[]} direction - Direction of bar chart.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @param {Boolean} renderAsLine Flag to render line charts. Default is false.
         * @returns {void}
         */
        prepareGridCharts (filteredStatistics, preparedData, direction, differenceMode, renderAsLine = false) {
            this.chartCounts = filteredStatistics.length;
            this.destroyChartsByPrefix("specifics-region-");
            this.showGrid = true;

            this.$nextTick(() => {
                filteredStatistics.forEach((statistic, idx) => {
                    const ctx = document.createElement("canvas"),
                          chartContainer = this.$refs[`chart${idx + 1}`];

                    if (!chartContainer) {
                        return;
                    }

                    chartContainer.replaceChildren(ctx);

                    if (renderAsLine) {
                        this.prepareChartData(statistic, preparedData[statistic], ctx, "line", undefined, differenceMode, true);
                        return;
                    }
                    this.prepareChartData(statistic, preparedData[statistic], ctx, "bar", direction, differenceMode, true);
                });
            });
        },
        /**
         * Destroys and removes all charts whose key in currentChart starts with the given prefix.
         * @param {String} prefix The prefix of the chart keys to remove.
         * @returns {void}
         */
        destroyChartsByPrefix (prefix) {
            if (typeof prefix !== "string" || prefix === "") {
                return;
            }
            Object.keys(this.currentChart).forEach(key => {
                if (key.startsWith(prefix)) {
                    this.currentChart[key]?.chart?.destroy();
                    delete this.currentChart[key];
                }
            });
        },
        /**
         * Prepares the chart and also handles the destruction of previous charts.
         * @param {String} topic The topic of the chart.
         * @param {Object} preparedData The data.
         * @param {HTMLElement} canvas The canvas to render the chart on.
         * @param {String} type The type. Can be bar or line.
         * @param {String} direction The direction of the bar chart.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @param {Boolean} renderSimple true if should be rendered as simple chart because its in the grid. Default is false.
         * @param {Boolean} renderToModal true if chart is rendered in modal. Default is false
         * @returns {void}
         */
        prepareChartData (topic, preparedData, canvas, type, direction, differenceMode, renderSimple = false, renderToModal = false) {
            const canvasTmp = canvas || document.createElement("canvas"),
                  uniqueTopic = renderToModal ? `modal-${topic}` : topic,
                  isDifferenceMode = typeof differenceMode === "string",
                  plugins = renderSimple || renderToModal ? [] : [this.createValueRangePlugin()];

            this.currentChart[uniqueTopic]?.chart?.destroy();

            if (!canvas && this.$refs.chartContainer) {
                if (this.$refs.chartContainer.hasChildNodes()) {
                    this.$refs.chartContainer.childNodes[0].remove();
                }
                this.$refs.chartContainer.style.height = this.getChartContainerHeight(type);
                this.$refs.chartContainer.appendChild(canvasTmp);
            }
            this.diagramType = type;
            this.currentChart[uniqueTopic] = markRaw({});
            if (type === "line") {
                let name = topic;

                if (isDifferenceMode) {
                    const differenceValue = differenceMode === "region" ? this.selectedReferenceData?.value : this.selectedReferenceData?.value?.title;

                    name += ChartProcessor.getDifferenceModeText(differenceValue);
                }

                const lineData = this.applyRegionLimit(preparedData, this.lineLimit, this.initialLimitedRegionCount);

                this.currentChart[uniqueTopic].chart = ChartProcessor.createLineChart(name, lineData, canvasTmp, this.colorScheme.lineCharts, renderSimple, plugins, {highlightZeroLine: isDifferenceMode});
            }
            else if (type === "bar") {
                const barData = this.applyRegionLimit(preparedData, this.barLimit, this.initialLimitedRegionCount);

                if (isDifferenceMode) {
                    const differenceValue = differenceMode === "region" ? this.selectedReferenceData?.value : this.selectedReferenceData?.value?.title;

                    this.currentChart[uniqueTopic].chart = ChartProcessor.createBarChart(topic, barData, direction, canvasTmp, differenceValue, false, renderSimple, this.differenceChartColors, plugins);
                }
                else {
                    this.currentChart[uniqueTopic].chart = ChartProcessor.createBarChart(topic, barData, direction, canvasTmp, differenceMode, false, renderSimple, undefined, plugins);
                }
                if (renderSimple) {
                    this.currentChart[uniqueTopic].chart.canvas.addEventListener("mousemove", (e) => {
                        ChartProcessor.setTooltips(e, this.currentChart[uniqueTopic].chart, direction);
                    });
                    this.currentChart[uniqueTopic].chart.canvas.addEventListener("mouseout", (e) => {
                        ChartProcessor.removeTooltips(e);
                    });
                }
            }
        },

        /**
         * Renders all given specific statistics in one chart, as grouped bars for one date or as lines for several dates.
         * @param {Object} dataByStatistic The prepared data per specific statistic.
         * @param {String} direction The direction of the bar chart.
         * @returns {void}
         */
        prepareSpecificsChart (dataByStatistic, direction, title = this.chosenStatisticName) {
            const chartContainer = this.$refs.chartContainer,
                  canvas = document.createElement("canvas"),
                  asLine = this.isLineChart,
                  name = title !== this.chosenStatisticName ? this.chosenStatisticName + " (nach " + this.specificOption + ") - " + title : this.chosenStatisticName + " (nach " + this.specificOption + ")";

            let differenceValue = false,
                lineName = name;

            if (isObject(this.selectedReferenceData)) {
                if (this.selectedReferenceData?.type === "region") {
                    differenceValue = this.selectedReferenceData?.value;
                }
                else if (this.selectedReferenceData?.type === "date") {
                    differenceValue = this.selectedReferenceData?.value?.title;

                }

                lineName += ChartProcessor.getDifferenceModeText(differenceValue);
            }

            if (!chartContainer || !dataByStatistic) {
                return;
            }

            this.currentChart[title]?.chart?.destroy();

            if (chartContainer.hasChildNodes()) {
                chartContainer.childNodes[0].remove();
            }
            this.diagramType = asLine ? "line" : "bar";

            const chartData = asLine ? dataByStatistic : this.limitSpecificsChartData(dataByStatistic);

            chartContainer.style.height = this.getChartContainerHeight(this.diagramType);
            chartContainer.appendChild(canvas);

            this.currentChart[title] = markRaw({
                chart: asLine
                    ? ChartProcessor.createLineChart(lineName, ChartProcessor.mergeStatisticsForLineChart(chartData), canvas, this.colorScheme.lineCharts, false, [this.createValueRangePlugin()], {valueDisplay: this.valueDisplay, highlightZeroLine: Boolean(differenceValue)}, undefined, true)
                    : ChartProcessor.createGroupedBarChart(name, chartData, direction, canvas, this.colorScheme.lineCharts, differenceValue, [this.createValueRangePlugin()], {valueDisplay: this.valueDisplay})
            });

            this.specificsChartName = name;
        },

        /**
         * Limits the regions of the grouped bar chart to the filtered regions of the limit view, if more regions than the bar limit are selected.
         * Shows the limit view with the same regions as in the total statistic.
         * @param {Object} dataByStatistic The prepared data per specific statistic.
         * @returns {Object} The data per specific statistic, limited to the filtered regions.
         */
        limitSpecificsChartData (dataByStatistic) {
            const regionData = Object.values(dataByStatistic)[0];

            if (!isObject(regionData)) {
                return dataByStatistic;
            }
            this.applyRegionLimit(regionData, this.barLimit, this.initialLimitedRegionCount);
            if (!this.showLimitView) {
                return dataByStatistic;
            }

            return Object.fromEntries(Object.entries(dataByStatistic).map(([statistic, data]) => [statistic, this.pickRegions(data, this.selectedFilteredRegions)]));
        },

        /**
         * Renders one line chart per region with a line per specific statistic.
         * @param {Object} specificsData The prepared data per specific statistic.
         * @param {String[]} regions The regions to display.
         * @returns {void}
         */
        prepareSpecificsGridCharts (specificsData, regions) {
            this.chartCounts = regions.length;
            this.showLimitView = false;
            this.diagramType = "line";
            this.showGrid = true;

            const values = Object.values(specificsData).flatMap(statisticData => regions.flatMap(region => Object.values(statisticData[region] ?? {}))).filter(Number.isFinite),
                  yAxisBounds = values.length ? {suggestedMin: Math.min(0, ...values), suggestedMax: Math.max(0, ...values)} : undefined;

            this.$nextTick(() => {
                const regionByContainer = new Map(regions
                    .map((region, index) => [this.$refs[`chart${index + 1}`], region])
                    .filter(([chartContainer]) => chartContainer));

                this.destroySpecificsGridCharts();
                regionByContainer.forEach((region, chartContainer) => chartContainer.replaceChildren());
                this.gridChartObserver = observeVisibility([...regionByContainer.keys()], chartContainer => {
                    this.renderSpecificsGridChart(chartContainer, regionByContainer.get(chartContainer), specificsData, yAxisBounds);
                }, {rootMargin: "200px"});
            });
        },

        /**
         * Renders the line chart of one region in the grid with a line per specific statistic.
         * @param {HTMLElement} chartContainer The container of the chart.
         * @param {String} region The region to display.
         * @param {Object} specificsData The prepared data per specific statistic.
         * @param {Object} [yAxisBounds] The bounds of the y axis.
         * @returns {void}
         */
        renderSpecificsGridChart (chartContainer, region, specificsData, yAxisBounds) {
            const canvas = document.createElement("canvas"),
                  regionData = Object.fromEntries(
                      Object.entries(specificsData)
                          .filter(([, data]) => isObject(data[region]))
                          .map(([statistic, data]) => [statistic, data[region]])
                  );

            chartContainer.replaceChildren(canvas);
            this.currentChart[`specifics-region-${region}`] = markRaw({
                chart: ChartProcessor.createLineChart(region, regionData, canvas, this.colorScheme.lineCharts, true, [this.createValueRangePlugin()], {highlightZeroLine: isObject(this.selectedReferenceData)}, yAxisBounds, true)
            });
        },

        /**
         * Destroys the charts of the grid by region and stops rendering further charts.
         * @returns {void}
         */
        destroySpecificsGridCharts () {
            this.gridChartObserver?.disconnect();
            Object.entries(this.currentChart).forEach(([key, chartEntry]) => {
                if (key.startsWith("specifics-region-")) {
                    chartEntry.chart?.destroy();
                    delete this.currentChart[key];
                }
            });
        },

        /**
         * Applies the region limit to the chart data and updates the limit view accordingly.
         * If more regions than the limit are given, the limit view is shown and the data is limited to the regions selected in it.
         * When the limit view is opened, the first regions up to the given count are selected.
         * Otherwise the limit view is hidden.
         * @param {Object} data The data per region.
         * @param {Number|null} limit The number of regions from which the chart is limited, null for no limit.
         * @param {Number} initialCount The number of regions filtered initially.
         * @returns {Object} The limited data or the given data if the chart is not limited.
         */
        applyRegionLimit (data, limit, initialCount) {
            if (limit === null || !isObject(data) || Object.keys(data).length <= limit) {
                this.showLimitView = false;
                return data;
            }
            if (!this.showLimitView) {
                this.selectedFilteredRegions = Object.keys(data).slice(0, initialCount);
                this.canvasSize = undefined;
                this.showLimitView = true;
            }
            return this.pickRegions(data, this.selectedFilteredRegions);
        },
        /**
         * Sets the regions selected in the limit view and redraws the chart with them.
         * @param {String[]} regions The selected regions.
         * @returns {void}
         */
        addSelectedFilteredRegions (regions) {
            this.selectedFilteredRegions = regions;

            if (this.diagramType === "bar") {
                this.updateChartSize();
            }
            this.handleChartData(this.statisticsForChartUpdate, this.selectedFilteredRegions, this.selectedDatesValues, this.chartData, this.selectedReferenceData?.type, this.specificsChartNames);
        },
        /**
         * Increases the canvas size by the bar height for each selected region exceeding the bar limit.
         * @returns {void}
         */
        updateChartSize () {
            const exceedingBars = this.selectedFilteredRegions.length - this.barLimit;

            this.canvasSize = exceedingBars > 0 ? exceedingBars * limitedChartBarHeight + limitedChartBaseHeight + "px" : undefined;
        },
        /**
         * Gets the height of the chart container, which is enlarged for a limited bar chart with more regions than the bar limit.
         * @param {String} type The type of the chart, bar or line.
         * @returns {String} The enlarged height or an empty string for the default height.
         */
        getChartContainerHeight (type) {
            return type === "bar" && this.showLimitView && typeof this.canvasSize === "string" ? this.canvasSize : "";
        },
        /**
         * Picks the data of the given regions in the order of the regions.
         * @param {Object} data The data per region.
         * @param {String[]} regions The regions to pick.
         * @returns {Object} The data of the given regions that exist in the data.
         */
        pickRegions (data, regions) {
            return Object.fromEntries(regions.filter(region => Object.hasOwn(data, region)).map(region => [region, data[region]]));
        },
        /**
         * Removes the regions from the limit view that are no longer selected in the filter.
         * @returns {void}
         */
        removeDeselectedFilteredRegions () {
            this.selectedFilteredRegions = this.selectedFilteredRegions.filter(name => this.selectedRegionsValues.includes(name));
        },
        /**
         * Gets the filter based on given regions and dates array.
         * Gets an Or Filter if one of them has more than one entry.
         * Gets an And Filter if both of them has entries.
         * Gets an EqualTo Filter if one of them has only one entry.
         * @param {String[]} regions The regions.
         * @param {String[]} dates The dates.
         * @param {String} regionAttrName The attribute name of the region.
         * @returns {ol/format/filter} The filter.
         */
        getFilter (regions, dates, regionAttrName) {
            if (!Array.isArray(regions) || !Array.isArray(dates)) {
                return undefined;
            }
            const dateAttrName = this.getSelectedLevelDateAttribute(this.selectedLevel)?.attrName,
                  tmpFlattenedRegions = [...this.flattenedRegions].reverse(),
                  allRegions = this.flattenedRegions.find(region => !Object.prototype.hasOwnProperty.call(region, "child"))?.values,
                  allRegionValues = allRegions.map(region => isObject(region) ? region.value : region);

            if (regions.length === allRegionValues.length && allRegionValues.every(value => regions.includes(value))) {
                if (dates.length === this.dates.length) {
                    return undefined;
                }
                if (tmpFlattenedRegions.length <= 1) {
                    return this.getFilterForList(dates, dateAttrName);
                }
                // the last level is skipped, its selection may lack a requested reference region
                const partlySelectedRegion = tmpFlattenedRegions.slice(1).find(region => region.selectedValues.length !== region.values.length);

                if (!partlySelectedRegion) {
                    return this.getFilterForList(dates, dateAttrName);
                }
                return andFilter(this.getFilterForList(dates, dateAttrName), this.getFilterForList(partlySelectedRegion.selectedValues.map(selectedValue => selectedValue.title), partlySelectedRegion.attrName[0]));
            }
            else if (dates.length === this.dates.length) {
                return this.getFilterForList(regions, regionAttrName);
            }
            return andFilter(this.getFilterForList(dates, dateAttrName), this.getFilterForList(regions, regionAttrName));
        },
        /**
         * Gets the filter for given list and property.
         * If given list has more than one entry the function returns an
         * Or Filter otherwise an EqualTo Filter.
         * @param {String[]} list The list to create a filter for.
         * @param {String} propertyName The propertyName to create a filter for.
         * @returns {ol/format/filter} The filter.
         */
        getFilterForList (list, propertyName) {
            if (!Array.isArray(list) || typeof propertyName !== "string") {
                return undefined;
            }

            const filterArray = list.map(entry => equalToFilter(propertyName, entry));

            return filterArray.length > 1 ? orFilter(...filterArray) : filterArray[0];
        },

        /**
         * Gets the data for the table from the prepared statistics.
         * @param {Object} statisticsData - Prepared statistical data.
         * @param {undefined|String|String[]} statisticName - The chosen statistic name.
         * @returns {Object[]} Data for table with header and items or empty array.
         */
        getTableData (statisticsData, statisticName = undefined) {
            const headers = [],
                  data = [];

            if (typeof statisticName !== "undefined" && !isObject(statisticsData) || !Object.keys(statisticsData).length) {
                return [];
            }

            if (statisticName === "" && Object.keys(statisticsData).length) {
                this.chosenStatisticName = Object.keys(statisticsData)[0];
            }

            Object.keys(statisticsData).forEach(statData => {
                const items = [];

                if (typeof statisticName === "string" && statisticName !== "" && statData !== statisticName) {
                    return;
                }

                Object.entries(statisticsData[statData]).forEach(([region, years]) => {
                    if (headers.length === 0) {
                        headers.push({name: "Gebiet", index: 0});
                        Object.keys(years).reverse().forEach((year, idx) => {
                            headers.push({name: year, index: idx + 1});
                        });
                    }

                    Object.keys(years).forEach(year => {
                        if (!isNumber(years[year])) {
                            years[year] = "-";
                        }
                    });
                    items.push({id: region, Gebiet: region, ...years});

                });

                data.push({
                    headers,
                    items
                });
            });

            this.$nextTick(() => {
                this.loadTableExportData();
            });

            return data;
        },

        /**
         * Gets the table data for the specific statistics of the chosen statistic.
         * Each row is a combination of region and year, each column is a specific statistic.
         * For a single region and multiple years the rows are labeled "year (region)", otherwise "region (year)".
         * @param {Object} statisticsData The prepared statistics data.
         * @param {String[]} specificsNames The names of the specific statistics shown as columns.
         * @returns {Object[]} The table data with headers and items, or an empty array.
         */
        getSpecificsTableData (statisticsData, specificsNames) {
            if (!isObject(statisticsData) || !Array.isArray(specificsNames)) {
                return [];
            }
            const names = specificsNames.filter(name => isObject(statisticsData[name]));

            if (!names.length) {
                return [];
            }
            const regions = Object.keys(statisticsData[names[0]]),
                  years = Object.keys(statisticsData[names[0]][regions[0]] ?? {}),
                  yearsFirst = regions.length === 1 && years.length > 1,
                  firstColumn = yearsFirst ? i18next.t("common:modules.statisticDashboard.label.year") : i18next.t("common:modules.statisticDashboard.label.area"),
                  headers = [firstColumn, ...names].map((name, index) => ({name, index})),
                  items = [];

            regions.forEach(region => {
                years.forEach(year => {
                    const item = {id: region, [firstColumn]: yearsFirst ? `${year} (${region})` : `${region} (${year})`};

                    names.forEach(name => {
                        const value = statisticsData[name][region]?.[year];

                        item[name] = isNumber(value) ? value : "-";
                    });
                    items.push(item);
                });
            });

            return [{headers, items}];
        },

        /**
         * Prepares the statistical data from the features.
         * @param {ol/Feature[]} features - The features.
         * @param {String[]} statistics - The key to the statistic whose value is being looked for.
         * @param {String[]} regions - The regions of the statistic wanted.
         * @param {String[]} dates - The dates of the statistic wanted.
         * @param {String} dateAttribute - The configured date attribute.
         * @param {String} regionAttribute - The configured region attribute.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @returns {Object} The prepared statistical data.
         */
        prepareStatisticsData (features, statistics, regions, dates, dateAttribute, regionAttribute, differenceMode) {
            if (!this.selectedLevel) {
                return {};
            }
            const regionKey = regionAttribute,
                  dateKey = dateAttribute.attrName,
                  refRegionValues = {},
                  refDateValues = {},
                  data = {};

            if (!differenceMode || typeof differenceMode === "undefined") {
                this.fixedColumn = undefined;
                this.fixedRow = undefined;
            }

            statistics.forEach(statsKey => {
                const stat = this.selectedStatistics[statsKey].name;

                data[stat] = {};
                refRegionValues[stat] = {};
                refDateValues[stat] = {};
                regions.forEach(region => {
                    data[stat][region] = {};
                    dates.forEach(date => {
                        if (date === this.selectedReferenceData?.value?.value || typeof date === "undefined") {
                            return;
                        }
                        const formatedDate = dayjs(date).format(dateAttribute.outputFormat);

                        data[stat][region][formatedDate] = NaN;
                    });
                });
                features.forEach(feature => {
                    const region = feature.properties[regionKey],
                          date = feature.properties[dateKey],
                          formatedDate = dayjs(date).format(dateAttribute.outputFormat),
                          value = parseFloat(feature?.properties[statsKey]);

                    if (differenceMode === "region" && region === this.selectedReferenceData?.value) {
                        refRegionValues[stat][formatedDate] = value;
                        this.fixedRow = {name: this.selectedReferenceData?.value, title: i18next.t("common:modules.statisticDashboard.reference.region")};
                        this.fixedColumn = undefined;
                    }
                    else if (differenceMode === "date" && date === this.selectedReferenceData?.value?.value) {
                        refDateValues[stat][region] = value;
                        this.fixedColumn = {name: this.selectedReferenceData?.value?.title, index: 1, title: i18next.t("common:modules.statisticDashboard.reference.year")};
                        this.fixedRow = undefined;
                    }
                    else {
                        refRegionValues[stat][region] = undefined;
                    }

                    if (data[stat][region]) {
                        data[stat][region][formatedDate] = value;
                    }
                });
            });

            if (differenceMode === "region") {
                for (const stat in data) {
                    for (const region in data[stat]) {
                        for (const date in data[stat][region]) {
                            region !== this.fixedRow?.name ? data[stat][region][date] -= refRegionValues[stat][date] : data[stat][region][date];
                            this.referenceFeatures[date] ??= refRegionValues[stat][date];
                        }
                    }
                }
            }
            if (differenceMode === "date") {
                for (const stat in data) {
                    for (const region in data[stat]) {
                        for (const date in data[stat][region]) {
                            date !== this.fixedColumn.name ? data[stat][region][date] -= refDateValues[stat][region] : data[stat][region][date];
                        }
                    }
                }
            }

            return data;
        },

        /**
         * Prepares the statistical data from the features.
         * @param {ol/Feature[]} features - The features.
         * @param {String[]} statistics - The key to the statistic whose value is being looked for.
         * @param {String[]} regions - The regions of the statistic wanted.
         * @param {String[]} dates - The dates of the statistic wanted.
         * @param {String} dateAttribute - The configured date attribute.
         * @param {String} regionAttribute - The configured region attribute.
         * @param {String|Boolean} differenceMode - Indicates the difference mode('date' or 'region') ohterwise false.
         * @returns {Object} The prepared statistical data.
         */
        getChartDataOutOfDifference (features, statistics, regions, dates, dateAttribute, regionAttribute, differenceMode) {
            const regionKey = regionAttribute,
                  dateKey = dateAttribute.attrName,
                  refRegionValues = {},
                  refDateValues = {},
                  data = {};

            statistics.forEach(statsKey => {
                if (!this.selectedLevel) {
                    return;
                }
                const stat = this.selectedLevel.mappingFilter.statisticsAttributes[statsKey].name;

                data[stat] = {};
                refRegionValues[stat] = {};
                refDateValues[stat] = {};
                regions.forEach(region => {
                    if (region === this.selectedReferenceData?.value) {
                        return;
                    }
                    data[stat][region] = {};
                    dates.forEach(date => {
                        if (date === this.selectedReferenceData?.value?.value || typeof date === "undefined") {
                            return;
                        }
                        const formatedDate = dayjs(date).format(dateAttribute.outputFormat);

                        data[stat][region][formatedDate] = NaN;
                    });
                });
                features.forEach(feature => {
                    const region = feature.properties[regionKey],
                          date = feature.properties[dateKey],
                          formatedDate = dayjs(date).format(dateAttribute.outputFormat),
                          value = parseFloat(feature?.properties[statsKey]);

                    if (differenceMode === "region" && region === this.selectedReferenceData?.value) {
                        refRegionValues[stat][formatedDate] = value;
                    }
                    else if (differenceMode === "date" && date === this.selectedReferenceData?.value?.value) {
                        refDateValues[stat][region] = value;
                    }
                    else if (data[stat][region]) {
                        data[stat][region][formatedDate] = value;
                    }
                });
            });

            if (differenceMode === "region") {
                for (const stat in data) {
                    for (const region in data[stat]) {
                        for (const date in data[stat][region]) {
                            data[stat][region][date] -= refRegionValues[stat][date];
                            this.referenceFeatures[date] ??= refRegionValues[stat][date];
                        }
                    }
                }
            }
            if (differenceMode === "date") {
                for (const stat in data) {
                    for (const region in data[stat]) {
                        for (const date in data[stat][region]) {
                            data[stat][region][date] -= refDateValues[stat][region];
                        }
                    }
                }
            }

            return data;
        },

        /**
         * Gets the currently selected layer by the given level.
         * @param {String} layerId The layer id.
         * @returns {Object} The layer.
         */
        getRawLayerByLayerId (layerId) {
            return rawLayerList.getLayerWhere({id: layerId}) || {};
        },

        /**
         * Gets the region attribute object by the given level.
         * @param {Object} level The level object.
         * @returns {Object} The region attribute object.
         */
        getSelectedLevelRegionNameAttribute (level) {
            return level?.mappingFilter?.regionNameAttribute || {};
        },

        /**
         * Gets the last child object in the region hierarchy.
         * @param {Object} region - The region hierarchy.
         * @returns {Object} The deepest child.
         */
        getSelectedLevelRegionNameAttributeInDepth (region) {
            if (typeof region === "undefined") {
                return {};
            }

            let child;

            if (!Object.prototype.hasOwnProperty.call(region, "child")) {
                child = region;
            }
            if (Object.prototype.hasOwnProperty.call(region, "child")) {
                child = this.getSelectedLevelRegionNameAttributeInDepth(region.child);
            }
            return child;
        },

        /**
         * Gets the date attribute by the given level.
         * @param {Object} level The level object.
         * @returns {Object} The time attribute object.
         */
        getSelectedLevelDateAttribute (level) {
            return level?.mappingFilter?.timeAttribute || {};
        },

        /**
         * Gets the statistic attributes by the given level.
         * @param {Object} level The level object.
         * @returns {Object} The statistics attribute object.
         */
        getSelectedLevelStatisticsAttributes (level) {
            return level?.mappingFilter.statisticsAttributes || {};
        },

        /**
         * Sets the active view (table, chart or map).
         * @param {String} view The view to show: "table", "chart" or "map".
         * @returns {void}
         */
        toggleChartTable (view) {
            this.chartTableToggle = view;
            if (this.chosenStatisticName === "all" && view === "table") {
                this.chosenStatisticName = "";
            }
            this.chartTableToggle = view;
        },

        /**
         * Reset tables and charts.
         * @returns {void}
         */
        handleReset () {
            this.abortController.abort();
            this.abortController = new AbortController();
            this.layer?.setStyle(null);
            this.highlightedRegion = null;
            this.tableData = [];
            this.gridChartObserver?.disconnect();

            Object.values(this.currentChart).forEach(({chart}) => {
                chart?.destroy();
            });

            if (this.$refs.chartContainer && this.$refs.chartContainer.hasChildNodes()) {
                this.$refs.chartContainer.childNodes[0].remove();
            }

            this.currentChart = {};
            this.showGrid = false;
            this.legendValue = [];
            this.showNoLegendData = false;
            this.showLimitView = false;
            this.diagramType = undefined;
            this.selectedFilteredRegions = [];
            this.chosenTableData = [];
            this.statisticsData = undefined;
            this.canvasSize = undefined;
        },

        /**
         * Loads the descriptions of the statistics of the given level from the schema of its collections.
         * The result is only stored if the level is still selected when the request is finished.
         * @param {StatisticDashboardLevel} level - The level to load the descriptions for.
         * @returns {Promise<void>}
         */
        async loadStatisticDescriptions (level) {
            this.statisticDescriptions = {};
            const descriptions = await FetchDataHandler.getStatisticDescriptions(level?.layerId);

            if (this.selectedLevelName === level?.levelName) {
                this.statisticDescriptions = descriptions;
            }
        },

        /**
         * Initializes the data from selected level.
         * @param {StatisticDashboardLevel} selectedLevel - The selected level object
         * @returns {void}
         */
        async initializeData (selectedLevel) {
            if (!isObject(selectedLevel)) {
                return;
            }

            this.levelTitle = selectedLevel.levelTitle
                ?? this.getRawLayerByLayerId(selectedLevel.layerId?.[0])?.datasets?.[0]?.md_name;
            this.loadStatisticDescriptions(selectedLevel);

            const uniqueValues = await this.getUniqueValuesForLevel(selectedLevel),
                  selectedLevelDateAttribute = this.getSelectedLevelDateAttribute(selectedLevel);

            this.selectedLevelRegionNameAttribute = this.getSelectedLevelRegionNameAttribute(selectedLevel);
            if (uniqueValues[this.selectedLevelRegionNameAttribute?.attrName?.[0]] && uniqueValues[selectedLevelDateAttribute?.attrName]) {
                this.regions = Object.keys(uniqueValues[this.selectedLevelRegionNameAttribute.attrName[0]]).sort((a, b) => b - a);
                this.selectedLevelRegionNameAttribute.values = this.regions.map(val => {
                    return {
                        value: val,
                        title: val
                    };
                });
                this.allRegions = this.getAllRegions(this.regions);
                this.dates = Object.keys(uniqueValues[selectedLevelDateAttribute.attrName]);
                this.timeStepsFilter = getTimestepsMerged(selectedLevel?.timeStepsFilter, uniqueValues[selectedLevelDateAttribute.attrName], selectedLevelDateAttribute.inputFormat, selectedLevelDateAttribute.outputFormat);
            }

            this.loadedFilterData = true;

            if (!this.flattenedRegions.length) {
                this.flattenRegionHierarchy(this.selectedLevelRegionNameAttribute);
            }
            this.referenceData = {
                "date": getTimestepsMerged(undefined, uniqueValues[selectedLevelDateAttribute?.attrName], selectedLevelDateAttribute?.inputFormat, selectedLevelDateAttribute?.outputFormat),
                "region": await this.getRegionsOptionsForLastChild()
            };
            this.prepareLayer();
        },

        /**
         * Fetches the region options for the last child in the flattened region hierarchy.
         * @returns {Promise<string[]>} The list of options for the region dropdown.
         */
        async getRegionsOptionsForLastChild () {
            if (!this.flattenedRegions.length) {
                return [];
            }
            const lastChild = this.flattenedRegions.at(-1),
                  selectedLayers = this.selectedLevel?.layerId?.map(id => rawLayerList.getLayerWhere({id})).filter(isObject);

            if (lastChild?.values?.length) {
                return lastChild.values.map(region => region.value);
            }
            if (!Array.isArray(selectedLayers)) {
                return [];
            }
            const uniqueObject = Object.assign({}, ...await Promise.all(selectedLayers.map(
                selectedLayer => getOAFFeature.getUniqueValuesByScheme(selectedLayer.url, selectedLayer.collection, [lastChild.attrName])
            )));

            return !isObject(uniqueObject[lastChild.attrName]) ? [] : Object.keys(uniqueObject[lastChild.attrName]);
        },

        /**
         * Prepares the layer by fetching features from the OAF endpoint and adding them to the layer source.
         * @returns {void}
         */
        async prepareLayer () {
            if (!Array.isArray(this.selectedLevel?.layerId) || this.getRawLayerByLayerId(this.selectedLevel.layerId[0])?.typ === "WFS") {
                return;
            }

            this.layer.getSource().clear();
            this.layer.setStyle(null);

            await Promise.all(this.selectedLevel.layerId.map(async (layerId, index) => {
                const regionKey = this.getSelectedLevelRegionNameAttributeInDepth(
                          this.selectedLevel.mappingFilter.regionNameAttribute
                      ).attrName?.[index],
                      rawLayer = this.getRawLayerByLayerId(layerId),
                      featureStream = getOAFFeature.getOAFFeatureStream(`${rawLayer.url}/collections/${rawLayer.collection}/items`, {
                          crs: this.selectedLevel.oafRequestCRS,
                          properties: `${regionKey},${this.selectedLevel.geometryAttribute[index]}`,
                          ...this.selectedLevel.geomRequestParams
                      }),
                      features = [];

                for await (const feature of featureStream) {
                    features.push(feature);
                }
                this.layer.getSource().addFeatures(features);
            }));
        },

        /**
         * For the template flats the region hierarchy into a list of objects.
         * In addition, the attributes 'values' and 'selectedValues' are set on the region objects.
         * @param {Object} regions - Represents the hierarchy of the regions.
         * @returns {void}
         */
        flattenRegionHierarchy (region) {
            region.selectedValues = [];
            region.loadingDataCounter = 0;
            this.flattenedRegions.push(region);

            if (Object.prototype.hasOwnProperty.call(region, "child")) {
                region.child.values = [];
                this.flattenRegionHierarchy(region.child);
            }
        },
        /**
         * Resets to the original status
         * @returns {void}
         */
        resetLevel () {
            this.selectedMapStatisticName = undefined;
            this.loadedFilterData = false;
            this.regions = [];
            this.allRegions = [];
            this.dates = [];
            this.timeStepsFilter = [];
            this.showLimitView = false;
            this.diagramType = undefined;
            this.selectedFilteredRegions = [];
            this.flattenedRegions = [];
            this.selectedCategories = [];
            this.showDifference = false;
            this.selectedStatisticsKeys = [];
            this.selectedSpecificsTags = {};
            this.selectedRegions = [];
            this.selectedDates = [];
            this.selectedReferenceData = undefined;
            this.handleReset();
        },

        /**
         * Gets the total prop.
         * @param {Boolean} addTotalCount - if the total count should be added.
         * @returns {Object} the total props for table component.
         */
        getTotalProp (addTotalCount) {
            return {
                enabled: addTotalCount,
                rowTitle: true,
                hintText: this.$t("common:modules.statisticDashboard.totalHint")
            };
        },

        /**
         * Resets all the filter
         * @returns {void}
         */
        resetAll () {
            this.selectedCategories = [];
            this.selectedStatisticsKeys = [];
            this.selectedSpecificsTags = {};
            this.selectedRegions = [];
            this.selectedDates = [];
            this.selectedReferenceData = undefined;
            this.showDifference = false;
            this.flattenedRegions = [];
            this.flattenRegionHierarchy(this.selectedLevelRegionNameAttribute);
            this.handleReset();
        },

        /**
         * Sets the subtitle of table.
         * @param {String} val - the subtile of table.
         * @returns {void}
         */
        setTableSubtitle (val) {
            this.referenceSubTitle = val;
        },
        /**
         * Shows the total statistic for the statistic chosen by clicking its chart in the overview.
         * @returns {void}
         */
        handleSelectStatisticChart () {
            this.showTotalOfChosenStatistic = true;
        },
        /**
         * Handles the grid view.
         * @param {Boolean} showGrid - true if the grid should show.
         * @returns {void}
         */
        handleGrid (showGrid) {
            if (!showGrid) {
                this.showGrid = false;
                return;
            }

            if (this.selectedSpecificRegion) {
                this.currentChart[this.selectedSpecificRegion]?.chart?.destroy();
                delete this.currentChart[this.selectedSpecificRegion];
                this.selectedSpecificRegion = null;
            }
            else {
                this.chosenStatisticName = "all";
            }

            this.showGrid = true;
            this.$nextTick(() => {
                this.handleChartData(
                    this.isSpecificsRegionGrid ? this.statisticNameOfChart : this.selectedStatisticsNames,
                    this.selectedRegionsValues,
                    this.selectedDatesValues,
                    this.chartData,
                    this.selectedReferenceData?.type,
                    this.specificsChartNames
                );
            });
        },

        /**
         * Returns the value axis id of a chart.
         * @param {Chart} chart The chart.
         * @returns {"x"|"y"} "x" for horizontal bar charts, otherwise "y".
         */
        getValueAxis (chart) {
            return chart.config.options?.indexAxis === "y" ? "x" : "y";
        },

        /**
         * Returns the manual bound of the value range if the manual mode is active and the range is valid.
         * @param {"min"|"max"} bound Either "min" or "max".
         * @returns {number|undefined} The bound or undefined to let the chart calculate it.
         */
        getManualValueRangeBound (bound) {
            if (!this.manualValueRange || !this.isValueRangeValid) {
                return undefined;
            }
            return bound === "min" ? this.valueRangeMinimum : this.valueRangeMaximum;
        },

        /**
         * Creates the chart plugin which applies the manual value range and synchronizes the calculated range.
         * @returns {Plugin} The chart.js plugin.
         */
        createValueRangePlugin () {
            return {
                id: "statistic-dashboard-value-range",
                beforeInit: chart => {
                    const scaleOptions = chart.config.options?.scales?.[this.getValueAxis(chart)];

                    if (!scaleOptions) {
                        return;
                    }
                    scaleOptions.min = () => this.getManualValueRangeBound("min");
                    scaleOptions.max = () => this.getManualValueRangeBound("max");
                },
                afterUpdate: chart => {
                    if (!this.manualValueRange) {
                        const valueScale = chart.scales[this.getValueAxis(chart)];

                        this.valueRangeMinimum = valueScale.min;
                        this.valueRangeMaximum = valueScale.max;
                    }
                }
            };
        },

        /**
         * Updates the charts using the value range plugin to apply the current value range.
         * In the specifics grid all region charts are updated, otherwise only the displayed main chart.
         * @returns {void}
         */
        updateValueRangeChart () {
            if (this.showGrid && this.isSpecificsRegionGrid) {
                Object.entries(this.currentChart)
                    .filter(([key]) => key.startsWith("specifics-region-"))
                    .forEach(([, entry]) => entry.chart?.update());
                return;
            }
            const canvas = this.$refs.chartContainer?.firstElementChild,
                  chart = canvas && Object.values(this.currentChart).find(entry => entry.chart?.canvas === canvas
                      && entry.chart?.config.plugins?.some(plugin => plugin.id === "statistic-dashboard-value-range"))?.chart;

            chart?.update();
        },

        /**
         * Gets the prepared data of the specific statistics to show together in one chart.
         * @param {Object} preparedData The prepared data.
         * @param {Array} specificsChartNames - the names of the specific statistics to include in the chart.
         * @returns {Object|null} The prepared data per specific statistic or null if the chart shows the chosen statistic itself.
         */
        getSpecificsChartData (preparedData, specificsChartNames) {
            const data = Object.fromEntries(specificsChartNames
                .filter(name => isObject(preparedData?.[name]))
                .map(name => [name, preparedData[name]]));

            return Object.keys(data).length ? data : null;
        },

        /**
         * Prepares the chart data for the chosen specific option.
         * @param {String} sign The value of the chosen option, "total" or a specifics tag.
         * @returns {void}
         */
        updateSpecificOption (sign) {
            this.specificOption = sign;
            if (sign === "total" && this.showGrid) {
                this.showGrid = false;
            }
            else {
                this.redrawChart();
            }
        },
        /**
         * Opens the detailed specifics chart for the selected region.
         * @param {String} region The region to display.
         * @returns {void}
         */
        openSpecificRegionChart (region) {
            const specificsData = this.getSpecificsChartData(
                      this.chartData,
                      this.specificsChartNames
                  ),
                  regionData = Object.fromEntries(
                      Object.entries(specificsData ?? {})
                          .filter(([, data]) => isObject(data[region]))
                          .map(([statistic, data]) => [
                              statistic,
                              {[region]: data[region]}
                          ])
                  );

            if (!Object.keys(regionData).length) {
                return;
            }

            this.manualValueRange = false;
            this.destroySpecificsGridCharts();

            this.selectedSpecificRegion = region;
            this.showGrid = false;

            this.$nextTick(() => {
                this.prepareSpecificsChart(
                    regionData,
                    this.getChartDirection([region], this.selectedReferenceData?.type),
                    region
                );
            });
        }
    }
};
</script>

<template lang="html">
    <div id="statistic-dashboard">
        <h5 class="mb-3">
            {{ $t(levelTitle ?? subtitle) }}
        </h5>
        <div
            v-if="!loadedFilterData"
            class="text-center"
        >
            <SpinnerItem />
        </div>
        <StatisticDashboardDataSelection
            class="mb-3"
            @reset-all="resetAll"
        />
        <div
            v-if="!areAllFilterSettingsSet"
            class="row justify-content-center my-3"
        >
            <div
                class="col col-md-9 d-flex align-items-center justify-content-center mt-2 alert alert-secondary info-text"
                role="alert"
            >
                <i class="bi bi-info-circle me-4" />
                {{ $t("common:modules.statisticDashboard.infoTextNoData") }}
            </div>
        </div>
        <div
            v-if="!isFeatureLoaded && areAllFilterSettingsSet"
            class="statistic-dashboard-loading d-flex flex-column align-items-center my-4"
        >
            <SpinnerItem />
            <span class="mt-2">
                {{ $t('common:modules.statisticDashboard.loadingData') }}
            </span>
        </div>
        <template v-if="isFeatureLoaded && areAllFilterSettingsSet">
            <StatisticDashboardControls
                v-model:manual-value-range="manualValueRange"
                v-model:value-range-minimum="valueRangeMinimum"
                v-model:value-range-maximum="valueRangeMaximum"
                :is-value-range-valid="isValueRangeValid"
                class="mb-3"
                :specific-option="specificOption"
                :is-specifics-region-grid="isSpecificsRegionGrid"
                :show-grid="showGrid"
                @show-chart-table="toggleChartTable"
                @set-table-subtitle="setTableSubtitle"
                @show-charts-in-grid="handleGrid"
                @update-specific-option="updateSpecificOption"
            />
            <div v-show="showTable && !differenceWithSpecific">
                <div
                    v-if="!isSpecificsTable && tableData.length === 1 && referenceSubTitle !== ''"
                    class="statistic-name col col-auto mb-3 text-center"
                >
                    <span>{{ chosenStatisticName }}</span>
                    <span class="text-center">
                        <span> - {{ $t('common:modules.statisticDashboard.reference.difference') }}</span>
                        <br>
                        <span class="statistic-name-subtitle col col-auto">{{ referenceSubTitle }}</span>
                    </span>
                </div>
                <TableComponent
                    v-for="(data, index) in activeTableData"
                    :key="`${tableKeyPrefix}-${index}`"
                    v-bind="tableBindings"
                    :export-file-name="downloadFilename"
                    :downloadable="true"
                    :data="data"
                    :show-header="showHeader"
                    :dynamic-column-table="true"
                    :font-size="'small'"
                    :sortable="sortable"
                    :enable-settings="true"
                    :max-decimal-places="maxDecimalPlaces"
                    :compact-actions="true"
                    :modal-view-enabled="true"
                    :selected-row-ids="selectedTableRowIds"
                    :clickable-rows="highlightRegions || isGroupedSpecificsTable"
                    sort-by-numeric-value
                    @set-sorted-rows="setSortedRows"
                    @update:selected-column="onColumnSelected"
                    @row-selected="onRowSelected"
                    @group-selected="setHighlightedRegionFromTable"
                    @toggle-modal-view="showTableModal = true"
                />
                <ModalItem
                    :show-modal="showTableModal"
                    modal-inner-wrapper-style="width: 90vw;"
                    @modal-hid="showTableModal = false"
                >
                    <template #header>
                        <div class="table-modal-header">
                            <h4 class="mb-0">
                                {{ chosenStatisticName }}
                            </h4>
                            <span v-if="tableModalSubtitle !== ''">
                                {{ tableModalSubtitle }}
                            </span>
                            <span v-if="referenceSubTitle !== ''">
                                {{ $t('common:modules.statisticDashboard.reference.difference') }} - {{ referenceSubTitle }}
                            </span>
                        </div>
                    </template>
                    <template v-if="showTableModal">
                        <TableComponent
                            v-for="(data, index) in activeTableData"
                            :key="`modal-${tableKeyPrefix}-${index}`"
                            v-bind="tableBindings"
                            :title="false"
                            :export-file-name="downloadFilename"
                            :downloadable="true"
                            :data="data"
                            :show-header="showHeader"
                            :dynamic-column-table="true"
                            :font-size="'small'"
                            :sortable="sortable"
                            :enable-settings="true"
                            :max-decimal-places="maxDecimalPlaces"
                            :compact-actions="true"
                            :modal-view-enabled="true"
                            :modal-view-opened="true"
                            :selected-row-ids="selectedTableRowIds"
                            :clickable-rows="isGroupedSpecificsTable"
                            sort-by-numeric-value
                            @set-sorted-rows="setSortedRows"
                            @update:selected-column="onColumnSelected"
                            @row-selected="selectMapStatisticOfRow"
                            @toggle-modal-view="showTableModal = false"
                        />
                    </template>
                </ModalItem>
            </div>
            <div
                v-if="showTable && differenceWithSpecific"
                class="mt-2"
            >
                <AlertMessage
                    :text="$t('common:modules.statisticDashboard.label.differenceWithSpecific')"
                    type="info"
                />
            </div>
            <div
                v-show="showChart"
                class="position-relative"
            >
                <div
                    v-if="showLimitView"
                    class="filtered-areas"
                >
                    <div class="row justify-content-center my-3">
                        <div
                            class="col col-md-9 d-flex align-items-center justify-content-center mt-2 alert alert-secondary info-text"
                            role="alert"
                        >
                            <i class="bi bi-info-circle me-4" />
                            {{ $t("common:modules.statisticDashboard.infoText") }}
                        </div>
                    </div>
                    <div class="row justify-content-center mb-4 mx-4">
                        <label
                            class="col-form-label-sm"
                            for="statistic-dashboard-limit-regions"
                        >
                            {{ $t("common:modules.statisticDashboard.label.area") }}
                        </label>
                        <DropdownAutocomplete
                            id="statistic-dashboard-limit-regions"
                            class="mb-2"
                            :label="$t('common:modules.statisticDashboard.reference.placeholder')"
                            :items="selectedRegionsValues"
                            :max-chip-count="3"
                            multiple
                            sortable
                            selected-first
                            :model-value="selectedFilteredRegions"
                            @update:model-value="addSelectedFilteredRegions"
                        />
                    </div>
                </div>
                <div
                    v-if="!showGrid"
                    class="position-absolute donwload-icon end-0 mt-2 me-2"
                >
                    <IconButton
                        :aria="$t('common:modules.statisticDashboard.downloadDiagram')"
                        icon="bi bi-download"
                        :interaction="() => downloadCurrentChart()"
                        :class-array="['btn-light', 'mb-0']"
                    />
                </div>
                <div
                    v-if="!showGrid"
                    ref="chartContainer"
                    class="chart-container"
                />
                <GridComponent
                    v-else
                    :key="isSpecificsRegionGrid ? 'region-grid' : 'statistic-grid'"
                    :charts-count="chartCounts"
                    :titles="isSpecificsRegionGrid ? selectedRegionsValues : selectedStatisticsNames"
                    :region-charts="isSpecificsRegionGrid"
                    @select-statistic-chart="handleSelectStatisticChart"
                    @show-charts-in-grid="handleGrid"
                    @select-region-chart="openSpecificRegionChart"
                >
                    <template
                        #chartContainers="props"
                    >
                        <div
                            :id="'chart' + props.chartId"
                            :ref="'chart' + props.chartId"
                        />
                    </template>
                </GridComponent>
            </div>
            <template v-if="showMap">
                <StatisticDashboardMapSettings
                    v-model:highlight-regions="highlightRegions"
                    v-model:show-labels="showMapLabels"
                    v-model:show-tooltips="showMapTooltips"
                    class="mb-4"
                />
                <hr class="mt-5 mb-3 mx-2">
                <h5 class="mb-2">
                    {{ $t('common:modules.statisticDashboard.legend.legend') }}
                </h5>
                <div v-if="chosenStatisticName !== 'all'">
                    <div class="mb-2">
                        {{ mapStatisticName }} - {{ selectedColumn }}
                    </div>
                    <div class="row mb-2 ms-2">
                        <div
                            v-for="legendObj in legendValue"
                            :key="legendObj.name"
                            class="row layer"
                        >
                            <div class="col">
                                <img
                                    :alt="legendObj.name"
                                    :src="legendObj.graphic"
                                    class="legend-img col-3 col-xs px-0 py-0 left"
                                >
                                <span
                                    class="col col-xs legend-names px-0 ms-1"
                                >
                                    {{ legendObj.name }}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                <div
                    v-else
                    class="mt-2"
                >
                    <AlertMessage
                        :text="$t('common:modules.statisticDashboard.legend.noLegend')"
                        type="info"
                    />
                </div>
                <hr class="mt-5 mb-3 mx-2">
                <LegendComponent
                    v-if="chosenStatisticName !== 'all'"
                    class="mt-3"
                />
            </template>
        </template>
        <div
            id="tooltip"
            ref="hoverInfoOverlay"
            class="hover-overlay"
        />
    </div>
</template>

<style lang="scss" scoped>

.table-modal-header {
    display: flex;
    flex-direction: column;
    padding: 1rem 1rem 0;
}

.hover-overlay {
    position: absolute;
    display: none;
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid #ddd;
    padding: 8px 12px;
    border-radius: 6px;
    pointer-events: none;
    white-space: nowrap;
    font-size: 13px;
    color: #333;
    z-index: 9999;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transition: opacity 0.2s ease;
  }

hr {
    clear: both;
}

.btn-pb {
    padding-bottom: 2px;
}

img {
    width: 30px;
}
.more-statistics {
    display: none;
}
.legend-names {
    font-size: 12px;
}
.legend-img {
    border-radius: 50%;
    width: 25px;
}
.info-text {
    font-size: $font_size_sm;
    margin-top: 15px;
}
.chart-container {
    min-height: 60vh;

}
.btn-light {
    background: $light_grey;
        &:hover {
            background: $light_blue;
    }
        &:active {
            background: $dark_blue
    }
}

.statistic-name {
    font-family: $font_family_accent;
    font-size: $font_size_big;
}

.statistic-name-subtitle {
    font-family: $font_family_accent;
    font-size: $font_size_sm;
    display: block;
}

.donwload-icon {
    top: -10px;
}
</style>
