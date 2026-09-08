<script>
import LayerTree from "../../layerTree/components/LayerTree.vue";
import MenuContainerBodyRootItems from "./MenuContainerBodyRootItems.vue";
import {mapState} from "pinia";
import {useMenuStore} from "../menu-store/menuStore.js";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

/**
 * Renders the root/home view of the menu, displaying the layer tree (for mainMenu) and menu sections.
 * Serves as the default view displayed by MenuContainerBody when no active tool or module is selected.
 * @module modules/MenuContainerBodyRoot
 * @vue-prop {String} side - The side in which the menu component is being rendered.
 * @vue-computed {Object} menu - The menu configuration for the given menu.
 */
export default {
    name: "MenuContainerBodyRoot",
    components: {
        LayerTree,
        MenuContainerBodyRootItems
    },
    props: {
        /** Defines in which menu the component is being rendered */
        side: {
            type: String,
            default: mainMenu,
            validator: value => value === mainMenu || value === secondaryMenu
        }
    },
    computed: {
        ...mapState(useMenuStore, [
            "mainMenu",
            "secondaryMenu",
            "sectionHasItems",
            "titleBySide"
        ]),

        /**
         * @returns {Object} Menu configuration for the given menu.
         */
        menu () {
            return this.side === mainMenu ? this.mainMenu : this.secondaryMenu;
        },
        /**
         * @returns {Boolean} True if the menu is the main menu.
         */
        isMainMenu () {
            return this.side === mainMenu;
        }
    },
    methods: {
        /**
         * Returns the path for a section inside the menu this component is rendered in.
         * @param {Number} sectionIndex Index inside of a section of a menu.
         * @returns {Array} Contains the path for a section.
         */
        path (sectionIndex) {
            return [this.side, "sections", sectionIndex];
        }
    }
};
</script>

<template>
    <div
        :id="'mp-body-root-'+side"
    >
        <LayerTree v-if="isMainMenu" />
        <template
            v-for="(_, key) in menu.sections"
            :key="key"
        >
            <template v-if="sectionHasItems(side, key)">
                <MenuContainerBodyRootItems
                    :id-appendix="side"
                    :side="side"
                    :path="path(key)"
                />
                <hr>
            </template>
        </template>
    </div>
</template>

<style lang="scss" scoped>


</style>
