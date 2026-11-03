import idxProvider from "@shared/js/utils/idx.js";
import changeCase from "@shared/js/utils/changeCase.js";
import store from "@appstore/index.js";

export default {
/**
 * Returns the current component for a menu side.
 * @param {MenuState} state Local state.
 * @returns {function(string): Object} Function returning the current component for the given menu side.
 */
    currentComponent: state => side => {
        return state[side].navigation.currentComponent;
    },

    /**
     * Returns the name of the currently visible component.
     * @param {MenuState} state Local state.
     * @returns {function(string): string} Function returning the component name for the given menu side.
     */
    currentComponentName: state => side => {
        const currentComponent = state[side]?.navigation.currentComponent;
        let name = {};

        switch (currentComponent.type) {
            case "root":
                name = i18next.t("common:modules.menu.name");
                break;
            default:
                name = currentComponent.props !== undefined && currentComponent.props.name
                    ? i18next.t(currentComponent.props.name)
                    : currentComponent.type;
                break;
        }

        return name;
    },

    /**
     * Returns the current folder path for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): (string|undefined)} Function returning the folder path for the given menu side.
     */
    currentFolderPath: state => side => {
        return state[side].navigation.currentComponent.props.path;
    },

    /**
     * Returns the current menu width for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): string} Function returning the width for the given menu side.
     */
    currentMenuWidth: state => side => {
        return state[side].width;
    },
    /**
     * Checks whether a module should be deactivated.
     * @returns {function(string): boolean} Function checking whether the given module should be deactivated.
     */
    deactivateModule: state => type => {
        if (store.getters[`Modules/${changeCase.upperFirst(type)}/hasMouseMapInteractions`]
            && changeCase.upperFirst(type) !== state.activeModuleMouseMapInteractions
        ) {
            return true;
        }

        return false;
    },

    /**
     * Checks whether a menu is expanded.
     * @param {MenuState} state Local state.
     * @returns {function(string): boolean} Function returning whether the given menu side is expanded.
     */
    expanded: state => side => {
        return state[side].expanded;
    },

    /**
     * Checks whether the main menu is expanded.
     * @param {MenuState} state Local state.
     * @returns {boolean} Whether the main menu is expanded.
     */
    mainExpanded: state => {
        return state.mainMenu.expanded;
    },

    /**
     * Returns the title of the main menu.
     * @param {MenuState} state Local state.
     * @returns {Object|null} Title of the main menu or null.
     */
    mainTitle: state => {
        return state.mainMenu.title;
    },

    /**
     * Returns the toggle button icon of the main menu.
     * @param {MenuState} state Local state.
     * @returns {string} Icon used to toggle the main menu.
     */
    mainToggleButtonIcon: state => {
        return state.mainMenu.toggleButtonIcon;
    },

    /**
     * Returns the text for backward menu navigation.
     * @param {MenuState} state Local state.
     * @returns {function(string): (string|boolean)} Function returning the previous navigation entry text or false for the given menu side.
     */
    previousNavigationEntryText: state => side => {
        const previousEntry = state[side].navigation.history.length !== 0
            ? state[side].navigation.history.slice(-1)[0]
            : "";
        let previousEntryText = false;

        if (previousEntry !== "") {
            switch (previousEntry.type) {
                case "root": {
                    previousEntryText = i18next.t("common:modules.menu.name");
                    break;
                }
                default: {
                    previousEntryText = previousEntry.props !== undefined && previousEntry.props.name
                        ? i18next.t(previousEntry.props.name)
                        : previousEntry.type;
                    break;
                }
            }
        }

        return previousEntryText;
    },

    /**
     * Returns the navigation history for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): Array} Function returning the navigation history for the given menu side.
     */
    navigationHistory: state => side => {
        return state[side].navigation.history;
    },

    /**
     * Checks whether the secondary menu is expanded.
     * @param {MenuState} state Local state.
     * @returns {boolean} Whether the secondary menu is expanded.
     */
    secondaryExpanded: state => {
        return state.secondaryMenu.expanded;
    },

    /**
     * Returns the title of the secondary menu.
     * @param {MenuState} state Local state.
     * @returns {Object|null} Title of the secondary menu or null.
     */
    secondaryTitle: state => {
        return state.secondaryMenu.title;
    },

    /**
     * Returns the toggle button icon of the secondary menu.
     * @param {MenuState} state Local state.
     * @returns {string} Icon used to toggle the secondary menu.
     */
    secondaryToggleButtonIcon: state => {
        return state.secondaryMenu.toggleButtonIcon;
    },

    /**
     * Returns the menu section for the given path.
     * @param {MenuState} state Local state.
     * @returns {function(Array): (Object|null)} Function returning the section for the given path or null if not found.
     */
    section: state => path => {
        if (path && state[path[0]]) {
            const section = idxProvider.idx(state, path);

            if (section === idxProvider.badPathSymbol) {
                console.error(`Menu.getters.section: ${idxProvider.badPathSymbol.description} ${path}.`);
                return null;
            }

            return section;
        }

        console.error(`Menu: The given menu ${path[0]} is not configured in the config.json.`);
        return null;
    },

    /**
     * Checks whether a menu section contains items.
     * @param {MenuState} state Local state.
     * @returns {function(string, number): boolean} Function checking whether the given section on the specified menu side contains items.
     */
    sectionHasItems: state => (side, sectionIndex) => {
        const section = state?.[side]?.sections?.[sectionIndex];

        if (Array.isArray(section)) {
            return section.length > 0;
        }

        if (section && Array.isArray(section.elements)) {
            return section.elements.length > 0;
        }

        return false;
    },

    /**
     * Checks whether the description should be shown for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): boolean} Function returning whether the description should be shown for the given menu side.
     */
    showDescription: state => side => {
        return state[side].showDescription;
    },

    /**
     * Returns the title for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): (Object|null)} Function returning the title for the given menu side or null.
     */
    titleBySide: state => side => {
        if (side === "mainMenu" && state.mainMenu.title) {
            return {...state.mainMenu.title, idAppendix: side};
        }

        if (side === "secondaryMenu" && state.secondaryMenu.title) {
            return {...state.secondaryMenu.title, idAppendix: side};
        }

        return null;
    },

    /**
     * Checks whether the header icon should be shown for a menu side.
     * @param {MenuState} state Local state.
     * @returns {function(string): boolean} Function returning whether the header icon should be shown for the given menu side.
     */
    showHeaderIcon: state => side => {
        return state[side]?.showHeaderIcon;
    },
    /**
     * Returns the URL parameters for the menu.
     * @returns {Object} URL parameters for the menu.
     */
    urlParams () {
        const params = {
                main: {
                    currentComponent: this.mainMenu.currentComponent
                },
                secondary: {
                    currentComponent: this.secondaryMenu.currentComponent
                }
            },
            mainAttributes = this.getComponentAttributes(this.mainMenu.currentComponent),
            secondaryAttributes = this.getComponentAttributes(this.secondaryMenu.currentComponent);

        if (mainAttributes) {
            params.main.attributes = mainAttributes;
        }

        if (secondaryAttributes) {
            params.secondary.attributes = secondaryAttributes;
        }

        return params;
    },
    /**
     * Returns the attributes of the given component.
     * @param {string} currentComponent The component name.
     * @returns {Object|undefined} The component attributes, if available.
     */
    getComponentAttributes: () => currentComponent => {
        let moduleAttributes;

        if (currentComponent !== "root") {
            const moduleName = changeCase.upperFirst(currentComponent);

            moduleAttributes = store.getters[`Modules/${moduleName}/urlParams`];

            if (typeof moduleAttributes === "undefined") {
                moduleAttributes = store.state.Modules[moduleName];
            }
        }

        return moduleAttributes;
    },

    /**
     * Returns the menu for the given side.
     * @param {MenuState} state Local state.
     * @returns {function(string): Object} Function returning the menu object for the given side.
     */
    menuBySide: state => side => {
        return state[side];
    },

    /**
     * Checks whether the secondary menu is enabled.
     * @param {MenuState} state Local state.
     * @returns {boolean} Whether the secondary menu is enabled.
     */
    secondaryMenuEnabled: state => {
        const sections = state.secondaryMenu?.sections;

        return Array.isArray(sections) &&
            sections.some(section => {
                return (Array.isArray(section) && section.length > 0) ||
                    (section && Array.isArray(section.elements) && section.elements.length > 0);
            });
    },


    /**
     * Returns the padding for zooming to an extent.
     * The padding is calculated based on the widths of the expanded main and
     * secondary menus, with additional padding to keep the extent away from the map edges.
     * @param {MenuState} state Local state.
     * @returns {Array} Padding values used when zooming to an extent.
     */

    zoomToExtentPadding: state => {
        const mainOffset = state.mainMenu.expanded ? state.currentMainMenuOffsetWidth : 0,
            secondaryOffset = state.secondaryMenu.expanded ? state.currentSecondaryMenuOffsetWidth : 0,
            extraPadding = 20;

        return [
            extraPadding,
            secondaryOffset + extraPadding,
            extraPadding,
            mainOffset + extraPadding
        ];
    },

    /**
     * Returns the menu sections for the given side.
     * @param {MenuState} state Local state.
     * @returns {function(string): Array} Function returning the menu sections for the given side.
     */
    sectionsBySide: state => side => {
        return state[side].sections;
    }
};
