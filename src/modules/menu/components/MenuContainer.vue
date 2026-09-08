<script>
import {mapGetters, mapMutations} from "vuex";
import {mapActions, mapState} from "pinia";
import {useMenuStore} from "../menu-store/menuStore.js";
import MenuContainerBody from "./MenuContainerBody.vue";
import ResizeHandle from "@shared/modules/resize/components/ResizeHandle.vue";
import MenuContainerBodyRootLogo from "./MenuContainerBodyRootLogo.vue";
import SearchBar from "../../searchBar/components/SearchBar.vue";
import {mainMenu as mainMenuSide, secondaryMenu as secondaryMenuSide} from "@shared/js/utils/constants.js";

/**
 * The MenuContainer component is responsible for rendering the menu and its content. It handles the menu's state, including its width, expansion, and the currently displayed component. The component also manages the resizing of the menu and adjusts the visibility of certain elements based on the menu's width.
 * @module modules/MenuContainer
 * @vue-prop {String} side - The side in which the menu component is being rendered.
 * @vue-computed {String} handlePosition - Defines whether the ResizeHandle should be displayed on the right or left side.
 * @vue-computed {Boolean} expanded - Shows if the menu is expanded.
 */
export default {
    name: "MenuContainer",
    components: {
        MenuContainerBody,
        MenuContainerBodyRootLogo,
        ResizeHandle,
        SearchBar
    },
    props: {
        /** Defines in which menu the component is being rendered */
        side: {
            type: String,
            default: mainMenuSide,
            validator: value => value === mainMenuSide || value === secondaryMenuSide
        }
    },
    computed: {
        ...mapGetters([
            "menuFromConfig",
            "isMobile",
            "uiStyle"
        ]),
        ...mapGetters("Modules", ["componentMap"]),
        ...mapState(useMenuStore, [
            "mainMenu",
            "secondaryMenu",
            "currentMenuWidth",
            "mainExpanded",
            "secondaryExpanded",
            "titleBySide",
            "defaultComponent",
            "secondaryMenuEnabled"
        ]),
        /**
         * @returns {Object} Menu configuration for the given menu.
         */
        menu () {
            return this.side === mainMenuSide ? this.mainMenu : this.secondaryMenu;
        },

        /**
         * @returns {Boolean} True if active menu is the secondary menu.
         */
        isSecondaryMenu () {
            return this.side === secondaryMenuSide;
        },

        /**
         * @returns {Object} Returns the currently visible Component.
         */
        currentComponent () {
            let current = this.menu?.navigation?.currentComponent?.type;

            if (current !== "root" && current !== this.defaultComponent) {
                current = this.componentMap[current];
            }

            return current;
        },
        /**
         * @returns {String} Defines whether the ResizeHandle should be displayed on the right or left side depending on the menu this component is rendered in.
         */
        handlePosition () {
            return this.side === mainMenuSide ? "right" : "left";
        },

        expanded () {
            return this.side === mainMenuSide ? this.mainExpanded : this.secondaryExpanded;
        },

        menuInlineStyles () {
            return {
                width: this.expanded ? this.currentMenuWidth(this.side) : "0",
                top: this.isMobile ? this[this.side]?.expandedTop : "0%"
            };
        }
    },
    watch: {
        mainMenu (mainMenu) {
            this.mergeMenuState({menu: mainMenu, side: mainMenuSide});
        },
        secondaryMenu (secondaryMenu) {
            this.mergeMenuState({menu: secondaryMenu, side: secondaryMenuSide});
        },
        isMobile (isMobile) {
            if (isMobile) {
                this.collapseMenues();
                this.setCurrentMenuWidth({type: this.side, attributes: {width: "100%"}});
            }
            else {
                this.setCurrentMenuWidth({type: this.side, attributes: {width: "25%"}});
            }
        }
    },
    created () {
        this.mergeMenuState({menu: this.menuFromConfig(this.side), side: this.side});
        if (this.isMobile) {
            this.collapseMenues();
            this.setCurrentMenuWidth({type: this.side, attributes: {width: "100%"}});
        }
    },
    methods: {
        collapseMenues () {
            const menuStore = useMenuStore();

            menuStore.mainMenu.expanded = false;
            menuStore.secondaryMenu.expanded = false;
        },
        mergeMenuState ({menu, side}) {
            Object.assign(useMenuStore()[side], menu);
        },
        setCurrentMainMenuOffsetWidth (value) {
            useMenuStore().currentMainMenuOffsetWidth = value;
        },
        setCurrentSecondaryMenuWidth (value) {
            useMenuStore().currentSecondaryMenuWidth = value;
        },
        setCurrentSecondaryMenuOffsetWidth (value) {
            useMenuStore().currentSecondaryMenuOffsetWidth = value;
        },
        setCurrentMainMenuWidth (value) {
            useMenuStore().currentMainMenuWidth = value;
        },
        ...mapMutations("Modules/LayerPills", {setLayerPillsHidden: "setHidden"}),
        ...mapActions(useMenuStore, ["clickedMenuElement", "toggleMenu", "closeMenu", "setCurrentMenuWidth"]),

        /**
         * Opens the searchbar module.
         * @returns {void}
         */
        openSearchBar () {
            this.clickedMenuElement({
                name: "common:modules.searchBar.searchResultList",
                side: this.side,
                type: "searchBar"
            });
        },
        /**
         * Keeps track of current menu sizes and triggers function to hide layerPills and Footer with a sufficiently big secondary menu.
         * @param {object} eventData emitted Data from ResizeHandle Event
         */
        onResize (eventData) {
            const menuPercentWidth = eventData.handleElement.offsetWidth / document.documentElement.clientWidth;

            if (this.side === mainMenuSide && this.uiStyle === "DEFAULT") {
                this.setCurrentMainMenuWidth(menuPercentWidth);
                this.setCurrentMainMenuOffsetWidth(eventData.handleElement.offsetWidth);
            }
            if (this.side === secondaryMenuSide && this.uiStyle === "DEFAULT") {
                this.hideElementsForBiggerMenu(menuPercentWidth);
                this.setCurrentSecondaryMenuWidth(menuPercentWidth);
                this.setCurrentSecondaryMenuOffsetWidth(eventData.handleElement.offsetWidth);
            }
        },
        /**
         * Hides or displays layerPills and Footer depending on width of secondary Menu.
         * @param {number} menuPercentWidth the width of the secondary Menu in percent of the viewport.
         */
        hideElementsForBiggerMenu (menuPercentWidth) {
            const hideElementBreakPoint = document.documentElement.clientWidth > 1000 ? 0.7 : 0.5,
                  footer = document.getElementById("module-portal-footer");

            this.setLayerPillsHidden(menuPercentWidth >= hideElementBreakPoint);
            if (footer) {
                footer.style.display = menuPercentWidth > hideElementBreakPoint ? "none" : "";
            }
        },
        /**
         * Triggers when css transition of menu ends to propagate new menu width to the state
         * @param {object} event data-object from the css-transition element
         */
        onTransitionEnd (event) {
            const menuPercentWidth = event.target.offsetWidth / document.documentElement.clientWidth;

            if (event.propertyName === "width") {
                if (event.target.id.includes("secondary")) {
                    this.setCurrentSecondaryMenuWidth(menuPercentWidth);
                    this.setCurrentSecondaryMenuOffsetWidth(event.target.offsetWidth);
                }
                else if (event.target.id.includes("main")) {
                    this.setCurrentMainMenuWidth(menuPercentWidth);
                    this.setCurrentMainMenuOffsetWidth(event.target.offsetWidth);
                }
            }
        }
    }
};
</script>

<template>
    <div
        :id="'mp-menu-' + side"
        class="mp-menu shadow d-flex"
        :class="[
            'mp-' + side,
            {
                'mp-menu-table': uiStyle === 'TABLE',
                'mp-secondaryMenu-expanded': secondaryExpanded && isSecondaryMenu,
                hidden: !secondaryMenuEnabled && isSecondaryMenu
            }
        ]"
        tabindex="-1"
        :style="menuInlineStyles"
        :aria-label="titleBySide(side) ? titleBySide(side).text : null"
        @transitionend="onTransitionEnd"
    >
        <div
            :id="'mp-header-' + side"
            class="mp-menu-header"
            :class="
                {'mp-menu-header-collapsed': !expanded}
            "
        >
            <button
                :id="'mp-menu-header-close-button-' + side"
                type="button"
                class="btn-close p-2 mp-menu-header-close-button"
                :aria-label="$t('common:modules.menu.ariaLabelClose')"
                @click="closeMenu(side)"
            />
            <div
                v-if="(currentComponent ==='root') && titleBySide(side)"
                :id="'mp-subHeader-' + side"
                class="mp-menu-subHeader"
                :class="
                    {'mp-menu-subHeader-collapsed': !expanded}
                "
            >
                <MenuContainerBodyRootLogo
                    class="mb-5 mt-4"
                    v-bind="titleBySide(side)"
                />
                <SearchBar
                    :click-action="openSearchBar"
                />
            </div>
        </div>
        <MenuContainerBody
            :side="side"
        />
        <ResizeHandle
            v-if="!isMobile"
            :id="'mp-resize-handle-' + side"
            class="mp-menu-container-handle"
            :handle-position="handlePosition"
            :min-width="0"
            :max-width="0.95"
            :side="side"
            @resizing="onResize"
        >
            &#8942;
        </ResizeHandle>
    </div>
</template>

<style lang="scss">

.mp-menu {
    height: 100%;
    position: fixed;
    background-color: $menu-background-color;
    transition: width 0.3s ease;
    z-index: 4;
    flex-direction: column;

    &.hidden {
        display: none;
    }
}

.mp-mainMenu {
    left: 0px;
}

.mp-secondaryMenu {
    border-radius: 15px 15px 0 0;
    height: 0;
    position: absolute;
    top: 100%;
    transition: top 0.3s ease;
    &-expanded {
        height: 100%;
    }
}


.mp-menu-header{
    display: flex;
    &-collapsed {
        padding: 0;
        display: none;
    }

    .mp-menu-subHeader{
        display: flex;
        flex-direction: column;
        align-items: stretch;
        font-size: $font-size-base;
        padding: $padding $padding 0 $padding;
        width:100%;

        &-collapsed {
            padding: 0;
            display: none;
        }
    }
}

.mp-menu-header-close-button {
    display: block;
    position: absolute;
    right: 10px;
    top: 10px;
    z-index: 1;
}


@include media-breakpoint-up(sm)  {
    .mp-menu {
        top: 0px;
        min-width: 0%;
        flex-grow: 0;
        flex-shrink: 0;
        position: absolute;
    }

    .mp-mainMenu {
        left: 0;
        overflow-x: hidden;
    }

    .mp-secondaryMenu {
       border-radius: 0;
       right:0;
       width: unset;
       transition: width 0.3s ease;
    }

    .mp-menu-container-handle {
        display: flex;
        width: 9px;
        align-items: center;
        justify-content: center;
        top: 0rem;
        font-size: 2rem;

        &:hover {
            background-color: $light_grey_active;
        }
    }
}

@include media-breakpoint-up(md) {
    .mp-menu {
        position: relative;
    }

    .mp-menu-header-close-button {
        display: none;
    }
}

.mp-menu-table {
    height: 200px;
    position: fixed;
    left: calc(50% - 200px);
    top: calc(100% - 250px);
}
</style>
