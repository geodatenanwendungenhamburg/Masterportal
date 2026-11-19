import {nextTick} from "vue";
import {openSecuredPopup} from "@shared/js/utils/openSecuredPopup.js";
import changeCase from "@shared/js/utils/changeCase.js";
import {getPiniaModuleStore, isPiniaModule} from "../../modules-store/piniaModules.js";
import store from "@appstore/index.js";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

/**
 * Switches the current component to root.
 * @param {Object} state The menu state.
 * @param {string} side The menu side (mainMenu or secondaryMenu).
 * @returns {void}
 */
function switchToRoot (state, side) {
    state[side].navigation.currentComponent = {props: [], type: "root"};
    state[side].navigation.history = [];
    state[side].currentComponent = "root";
}

/**
 * Switches to the previous component in the menu navigation history.
 * @param {Object} state The menu state.
 * @param {string} side The menu side (mainMenu or secondaryMenu).
 * @returns {void}
 */
function switchToPreviousComponent (state, side) {
    const lastComponent = state[side].navigation.history.slice(-1)[0];

    if (lastComponent?.type) {
        state[side].navigation.currentComponent = {
            type: lastComponent.type,
            props: lastComponent.props
        };
        state[side].currentComponent = lastComponent.type;
    }

    state[side].navigation.history.pop();
}


/**
 * Sets the current component.
 * @param {Object} state The menu state.
 * @param {Object} payload The component parameters.
 * @param {string} payload.type The component type.
 * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
 * @param {Object} payload.props The component props.
 * @returns {void}
 */
function setCurrentComponent (state, {type, side, props}) {
    const history = state[side].navigation.history;


    history.push(state[side].navigation.currentComponent);

    let lastComponent = history[history.length - 1];

    if (lastComponent.type === "getFeatureInfo" && lastComponent.props?.name === "none") {
        history.pop();

        if (history.length > 1) {
            lastComponent = history[history.length - 1];

            if (lastComponent.type === type) {
                history.pop();
            }
        }
    }


    state[side].navigation.currentComponent = {type, props};
    state[side].currentComponent = type;
}

export default {
/**
 * Activates the current component in the menu by side.
 * @param {Object} payload The payload.
 * @param {Object} payload.currentComponent The current component.
 * @param {string} payload.type The type of the current component.
 * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
 * @returns {void}
 */
    activateCurrentComponent ({currentComponent, type, side}) {
        const lowerType = changeCase.lowerFirst(type),
            name = isPiniaModule(lowerType)
                ? getPiniaModuleStore(lowerType)().name
                : store.getters[`Modules/${type}/name`];

        this[side].expanded = true;
        this.changeCurrentComponent({
            type: currentComponent.type,
            side: side,
            props: {
                name
            }
        });
    },

    /**
     * Changes the currently shown component.
     * @param {Object} payload The payload.
     * @param {string} payload.type The component type.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @param {Object} payload.props The props of the current component.
     * @returns {void}
     */
    changeCurrentComponent ({type, side, props}) {
        const currentType = this[side].navigation.currentComponent.type,
            currentProps = this[side].navigation.currentComponent.props;

        if (props?.closeOppositeMenu) {
            const oppositeSide = side === mainMenu ? secondaryMenu : mainMenu;

            if (this[oppositeSide].expanded) {
                this[oppositeSide].expanded = false;
            }
        }

        if (currentType !== type || currentType === "folder" && type === "folder" || currentType === "layerSelection" && type === "layerSelection") {
            setCurrentComponent(this, {type, side, props});
            this.handleModulesConfiguredMultipleTimes({type, props});
            this.changeCurrentMouseMapInteractionsComponent({type, side});
        }
        else if (props?.name !== currentProps?.name) {
            this[side].navigation.currentComponent.props = props;
        }
    },
    /**
     * Switches to the previous component in the menu navigation history.
     * @param {string} side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    switchToPreviousComponent (side) {
        switchToPreviousComponent(this, side);
    },

    /**
     * Updates the module state when multiple modules of the same type are configured.
     * @param {Object} payload The payload.
     * @param {string} payload.type The component type.
     * @param {Object} payload.props The component properties.
     * @returns {void}
     */
    handleModulesConfiguredMultipleTimes ({type, props}) {
        const modulesWithThisType = store.getters.configuredModules.filter(module => module.type === type);

        if (store.state.Modules[changeCase.upperFirst(type)] && modulesWithThisType.length > 1) {
            const uniqueNames = new Set(modulesWithThisType.map(module => module.name));

            if (uniqueNames.size === modulesWithThisType.length) {
                const moduleConfig = modulesWithThisType.find(module => module.name === props.name),
                    newState = Object.assign({}, store.state.Modules[changeCase.upperFirst(type)], moduleConfig);

                newState.name = props.name;
                if (props.description) {
                    newState.description = props.description;
                }
                store.state.Modules[changeCase.upperFirst(type)] = newState;
            }
        }
    },

    /**
     * Changes the current component with mouse map interactions.
     * Only one such component can be active at a time.
     * If another component is activated, the previous one is closed and reset to "root".
     * @param {Object} payload The payload.
     * @param {string} payload.type The component type.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    changeCurrentMouseMapInteractionsComponent ({type, side}) {
        if (type !== this.currentMouseMapInteractionsComponent && store.getters[`Modules/${changeCase.upperFirst(type)}/hasMouseMapInteractions`]) {
            const otherSide = side === "mainMenu" ? "secondaryMenu" : "mainMenu";

            if (this[otherSide].navigation.currentComponent.type === this.currentMouseMapInteractionsComponent) {
                switchToRoot(this, otherSide);
            }

            this.currentMouseMapInteractionsComponent = type;
        }
    },

    /**
     * Resets the component using mouse map interactions to the default component.
     * Only one such component can be active at a time.
     * If another component is active, it is closed and reset to "root".
     * @param {string} side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    resetCurrentMouseMapInteractionsComponent (side) {
        if (this.defaultComponent !== this.currentMouseMapInteractionsComponent) {
            const otherSide = side === "mainMenu" ? "secondaryMenu" : "mainMenu";

            if (this[otherSide].navigation.currentComponent.type === this.currentMouseMapInteractionsComponent) {
                switchToRoot(this, otherSide);
            }

            this.currentMouseMapInteractionsComponent = this.defaultComponent;
        }
    },

    /**
     * Handles a click on a menu element.
     * Adds an entry to the navigation and focuses the first child element if the clicked element is a folder.
     * @param {Object} payload The payload.
     * @param {string} payload.name The name of the element.
     * @param {Array} payload.path The path to the clicked menu element.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @param {string} payload.type The element type.
     * @param {Object} payload.properties The element properties.
     * @returns {void}
     */
    clickedMenuElement ({name, path, side, type, properties}) {
        if (type) {
            if (type === "customMenuElement") {
                if (properties.openURL !== undefined) {
                    openSecuredPopup(properties.openURL, "_blank");
                }
                if (properties.execute !== undefined) {
                    store.dispatch(properties.execute.action, properties.execute.payload);
                }
                if (properties.htmlContent === undefined && properties.pathToContent === undefined) {
                    if (store.getters.isMobile) {
                        this.toggleMenu(side);
                    }
                    return;
                }
            }
            if (type === "folder") {
                nextTick(() => {
                    this.changeCurrentComponent({type: type, side: side, props: {path: path, name: name}});
                });
            }
            else {
                const props = properties ? Object.assign(properties, {name: name}) : {name: name};

                this.changeCurrentComponent({type: type, side: side, props: props});
            }
        }
    },

    /**
     * Closes and resets Menucontainers.
     * @param {String} side secondary or main Menu
     * @returns {void}
     */
    closeMenu (side) {
        if (this.currentComponent(side).type === this.currentMouseMapInteractionsComponent && this.currentComponent(side).type !== this.defaultComponent) {
            this.changeCurrentMouseMapInteractionsComponent({type: this.defaultComponent, side});
        }

        switchToRoot(this, side);
        this.toggleMenu(side);
    },

    /**
     * Navigates back in the menu history and handles search navigation.
     * @param {Object} payload The payload.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    navigateBack ({side}) {
        const actionEvent = store.getters["Modules/SearchBar/currentActionEvent"];

        nextTick(() => {
            if (this.currentComponent(side).type === this.currentMouseMapInteractionsComponent && this.currentComponent(side).type !== this.defaultComponent) {
                this.changeCurrentMouseMapInteractionsComponent({type: this.defaultComponent, side});
            }
            if (this.currentComponent(side).type !== "layerInformation" && store.getters["Modules/SearchBar/showAllResults"] === false || store.getters["Modules/SearchBar/currentSide"] !== side) {
                switchToPreviousComponent(this, side);
            }
            if (this.currentComponent(side).type === "searchBar") {
                if (store.getters["Modules/SearchBar/showAllResults"] === true && store.getters["Modules/SearchBar/currentSide"] === side && actionEvent === "") {
                    this.resetSearchbarNavigation({side: side});
                }
                store.commit("Modules/SearchBar/setPlaceholder", store.getters["Modules/SearchBar/globalPlaceholder"]);
            }
            if (this.currentComponent(side).type === "layerSelection") {
                this.navigateSearchbarInLayerSelection({side: side});
            }
            if (actionEvent !== "" && store.getters["Modules/SearchBar/currentSide"] === side) {
                this.navigateSearchbarActionEventNotInLayerSelection({side: side});
            }
            if (this.currentComponent(side).type === "layerInformation") {
                switchToPreviousComponent(this, side);
            }
        });
    },
    /**
     * Resets the navigation history to root and updates the search bar state.
     * @param {Object} payload The payload.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    resetSearchbarNavigation ({side}) {
        store.commit("Modules/SearchBar/setShowAllResults", false);
        this[side].navigation.currentComponent.props.name = "common:modules.searchBar.searchResultList";
        this[side].navigation.history = [{type: "root", props: []}];
    },

    /**
     * Updates the search bar state when an action event occurs outside layer selection.
     * Resets the current action event.
     * @param {Object} payload The payload.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    navigateSearchbarActionEventNotInLayerSelection ({side}) {
        const actionEvent = store.getters["Modules/SearchBar/currentActionEvent"];

        store.commit("Modules/SearchBar/setShowSearchResultsInTree", false);
        if (actionEvent !== "showInTree" && actionEvent !== "showLayerInfo") {
            this.resetSearchbarNavigation({side: side});
        }
        else {
            store.commit("Modules/SearchBar/setShowAllResults", true);
        }
        store.commit("Modules/SearchBar/setCurrentActionEvent", "");
    },

    /**
     * Updates the search bar state and navigates back within layer selection.
     * Switches to the previous component.
     * @param {Object} payload The payload.
     * @param {string} payload.side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    navigateSearchbarInLayerSelection ({side}) {
        store.commit("Modules/SearchBar/setShowAllResults", false);
        if (this.navigationHistory(side)[1]?.type === "layerSelection" && this.navigationHistory(side)[2]?.type === "layerSelection") {
            store.commit("Modules/SearchBar/setShowSearchResultsInTree", true);
        }
        else {
            store.commit("Modules/SearchBar/setSearchResultsActive", false);
            store.commit("Modules/SearchBar/setShowSearchResultsInTree", false);
            store.dispatch("Modules/LayerSelection/navigateBack", {doNotTrack: true});
        }
        switchToPreviousComponent(this, side);
    },

    /**
     * Resets the menu for the given side.
     * @param {string} side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    resetMenu (side) {
        if (this.currentComponent(side).type === this.currentMouseMapInteractionsComponent && this.currentComponent(side).type !== this.defaultComponent) {
            this.changeCurrentMouseMapInteractionsComponent({type: this.defaultComponent, side});
        }

        if (this.currentComponent(side).type === "layerInformation") {
            store.dispatch("Modules/LayerSelection/reset", null);
        }

        if (this.currentComponent(side).type === "getFeatureInfo" && store.getters["Modules/GetFeatureInfo/menuExpandedBeforeGfi"] === false) {
            this[side].expanded = false;
        }

        switchToRoot(this, side);
    },
    /**
     * Toggles the expanded state of the specified menu.
     * @param {string} side The menu side (mainMenu or secondaryMenu).
     * @returns {void}
     */
    toggleMenu (side) {
        if (side === "mainMenu") {
            if (store.getters.isMobile && this.secondaryMenu.expanded) {
                this.secondaryMenu.expanded = false;
            }
            this.mainMenu.expanded = !this.mainMenu.expanded;
        }
        else if (side === "secondaryMenu") {
            if (store.getters.isMobile && this.mainMenu.expanded) {
                this.mainMenu.expanded = false;
            }
            const footer = document.getElementById("module-portal-footer"),
                layerPills = document.getElementById("layer-pills");

            if (this.secondaryMenu.expanded) {
                if (layerPills) {
                    layerPills.style.display = "";
                }
                if (footer) {
                    footer.style.display = "";
                }
            }
            this.secondaryMenu.expanded = !this.secondaryMenu.expanded;
        }
    },

    /**
     * Update the state attributes of the currentComponent.
     * @param {Object} param store context
     * @param {Object} param.dispatch the dispatch
     * @param {Object} params The params.
     * @param {String} type The type of the current component.
     * @param {Object} attributes The attributes.
     * @returns {void}
     */
    updateComponentState ({type, attributes}) {
        const lowerType = changeCase.lowerFirst(type),
            parsedAttributes = typeof attributes === "object"
                ? attributes
                : JSON.parse(attributes);

        if (isPiniaModule(lowerType)) {
            Object.assign(getPiniaModuleStore(lowerType)(), parsedAttributes);
        }
        else if (store._actions[`Modules/${type}/urlParams`]) {
            store.dispatch(`Modules/${type}/urlParams`, parsedAttributes);
        }
        else {
            Object.assign(store.state.Modules[type], parsedAttributes);
        }
    },
    /**
     * Sets the current menu width.
     * @param {Object} payload The payload.
     * @param {string} payload.type The menu side (mainMenu or secondaryMenu).
     * @param {Object} payload.attributes The menu attributes.
     * @param {number|string} payload.attributes.width The menu width in percent (5–95), or "100%" for mobile devices.
     * @returns {void}
     */

    setCurrentMenuWidth ({type, attributes}) {
        const width = parseFloat(attributes.width);

        if (attributes.width === "100%") {
            this[type].width = "100%";
        }
        else if (width >= 5 && width <= 95) {
            this[type].width = width + "%";
        }
        else {
            console.error(i18next.t("common:modules.menu.widthUrlParamError"));
        }
    }

};
