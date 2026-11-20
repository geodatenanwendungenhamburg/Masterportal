/** @import { StatisticDashboardLevel } from "../types/typesStatisticDashboard.js" */
/** @import { ReferenceData, SelectedReferenceData } from "../types/internalTypes.js" */
/** @import {DropdownItem} from "@shared/modules/dropdown/types/typesDropdown.js" */

import {defineStore} from "pinia";
import actions from "./actionsStatisticDashboard.js";
import getters from "./gettersStatisticDashboard.js";

/**
 * Statistic dashboard tool state definition.
 * @typedef {Object} StatisticDashboardState
 * @property {String} id Id of the component.
 * @property {String} type The tool type.
 * @property {String} name Displayed as the title. (config-param)
 * @property {String} subtitle Displayed as the subtitle. (config-param)
 * @property {String} icon Icon next to the title. (config-param)
 * @property {String|undefined} levelTitle Displayed as custom title if configured.
 * @property {String} description Displayed as the description text. (config-param)
 * @property {Boolean} renderToWindow If true, the module can be rendered in a window.
 * @property {Boolean} resizableWindow If true, module window can be resized.
 * @property {Boolean} isVisibleInMenu If true, tool is selectable in menu. (config-param)
 * @property {Object} colorScheme The configured color scheme.
 * @property {StatisticDashboardLevel[]} data The configured levels with their data sources. (config-param)
 * @property {Boolean} showAggregatedView If true, only aggregated statistics are offered in the statistics dropdown and their specific statistics can be selected in an accordion. (config-param)
 * @property {Number} specificsChipLimit The number of selected specific statistics shown per aggregated statistic before "show all" is offered. Values below 1 show all. (config-param)
 * @property {Record<string, string[]>} selectedSpecificsTags The selected tags per aggregated statistic key.
 * @property {Record<string, string>} statisticDescriptions The descriptions of the statistics of the selected level per statistic key, loaded from the schema of the OAF collections.
 * @property {ReferenceData} referenceData The reference data used in the statistic dashboard.
 * @property {SelectedReferenceData|undefined} selectedReferenceData The selected reference data.
 * @property {Boolean} showDifference If true, the difference mode switch is active.
 * @property {string|undefined} selectedLevelName The levelName of the selected level. The level itself is provided by getter selectedLevel.
 * @property {string[]} selectedCategories The selected categories.
 * @property {string|undefined} selectedReferenceValueTag The currently selected reference value tag.
 * @property {string[]} selectedStatisticsKeys The keys of the selected statistics.
 * @property {Object[]} flattenedRegions An array in which the region hierarchy is flattened.
 * @property {Object[]} selectedRegions The selected regions.
 * @property {DropdownItem[]} timeStepsFilter The available time steps for filtering.
 * @property {DropdownItem[]} selectedDates The selected dates.
 * @property {String} classificationMode Method of dividing values into classes: "quantiles" or "equalIntervals".
 * @property {Boolean} allowPositiveNegativeClasses If classification may contain classes like "from -1 to 1".
 * @property {Number} decimalPlaces Decimal places for class breaks.
 * @property {Number} minNumberOfClasses Minimum number of classes selectable when editing the legend.
 * @property {Number} maxNumberOfClasses Maximum number of classes selectable when editing the legend.
 * @property {Number} numberOfClasses Current number of classes selected in range.
 * @property {Object[]} selectableColorPalettes Available options for color palettes.
 * @property {String} selectableColorPalettes[].label The label of the color palette option.
 * @property {String} selectableColorPalettes[].key The key of the colorbrewer scheme.
 * @property {Number} selectedColorPaletteIndex Index of chosen color palette option.
 * @property {Number[]} stepValues The values defining the thresholds for classification.
 * @property {Number[][]} colorPalette The current set of colors used for classification.
 * @property {Number} opacity Opacity/alpha-channel of the colors.
 * @property {String} chartTableToggle Active view key (table/chart/map).
 * @property {Object} legendData The legend values with colors and value.
 * @property {Boolean} addTotalCount If true, a row with total count will be inserted in table.
 * @property {Number|null} lineLimit The number of lines from which the line diagram is limited.
 * @property {Number|null} barLimit The number of bars from which the bar diagram is limited.
 * @property {Number} initialLimitedRegionCount The number of regions shown initially in a limited chart.
 * @property {String} downloadFilename The exported file name.
 * @property {String} chosenStatisticName The clicked chosen statistic name.
 * @property {Boolean} isFeatureLoaded If true, the features of layer are loaded.
 * @property {"absolute"|"relative"} valueDisplay Whether the charts show absolute values or relative values in percent.
 * @property {"automatic"|"manual"} yAxisScale Whether the y-axis of the charts is scaled automatically or manually.
 */

export const useStatisticDashboardStore = defineStore("statisticDashboard", {
    /** @returns {StatisticDashboardState} The initial state */
    state: () => ({
        id: "statisticDashboard",
        type: "statisticDashboard",
        name: "common:modules.statisticDashboard.name",
        subtitle: "common:modules.statisticDashboard.headings.mrhstatistics",
        levelTitle: undefined,
        description: "common:modules.statisticDashboard.description",
        icon: "bi-bar-chart-line-fill",
        renderToWindow: false,
        resizableWindow: true,
        isVisibleInMenu: true,
        colorScheme: {},
        data: [],
        showAggregatedView: false,
        specificsChipLimit: 5,
        selectedSpecificsTags: {},
        statisticDescriptions: {},
        referenceData: {date: [], region: []},
        selectedReferenceData: undefined,
        showDifference: false,
        selectedCategories: [],
        selectedReferenceValueTag: undefined,
        selectedRegions: [],
        selectedLevelName: undefined,
        flattenedRegions: [],
        timeStepsFilter: [],
        selectedDates: [],
        selectedStatisticsKeys: [],
        classificationMode: "quantiles",
        allowPositiveNegativeClasses: false,
        decimalPlaces: 1,
        minNumberOfClasses: 3,
        maxNumberOfClasses: 9,
        numberOfClasses: 5,
        selectableColorPalettes: [
            {key: "YlGn", label: "Gelb-Grün"},
            {key: "YlOrRd", label: "Gelb-Rot"},
            {key: "Blues", label: "Blau"},
            {key: "Greys", label: "Grau"},
            {key: "Greens", label: "Grün"},
            {key: "Reds", label: "Rot"},
            {key: "Oranges", label: "Orange"},
            {key: "Purples", label: "Violett"}
        ],
        selectedColorPaletteIndex: 0,
        stepValues: [],
        colorPalette: [],
        opacity: 0.9,
        chartTableToggle: "table",
        legendData: [],
        addTotalCount: false,
        lineLimit: null,
        downloadFilename: "Statistic Dashboard Download",
        barLimit: null,
        initialLimitedRegionCount: 10,
        chosenStatisticName: "",
        isFeatureLoaded: true,
        valueDisplay: "absolute",
        yAxisScale: "automatic"
    }),
    getters,
    actions
});
