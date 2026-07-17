import {createStore} from "vuex";
import {shallowMount} from "@vue/test-utils";
import MenuFolder from "@modules/menu/components/MenuFolder.vue";
import MenuContainerBodyRootItems from "@modules/menu/components/MenuContainerBodyRootItems.vue";
import {expect} from "chai";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

describe("src/modules/menu/MenuFolder.vue", () => {
    let store,
        wrapper,
        currentFolderPath;

    beforeEach(() => {
        currentFolderPath = [mainMenu, "sections", 0, 13];
        store = createStore({
            modules: {
                Menu: {
                    namespaced: true,
                    getters: {
                        currentComponentName: () => () => "currentComponentName",
                        currentFolderPath: () => () => currentFolderPath
                    }
                }
            }
        });
    });


    afterEach(() => {
        if (typeof wrapper !== "undefined") {
            wrapper.unmount();
        }
    });

    it("renders MenuContainerBodyRootItems in mainMenu", () => {
        wrapper = shallowMount(MenuFolder, {global: {
            plugins: [store]
        }, propsData: {side: mainMenu}
        });

        expect(wrapper.findComponent(MenuContainerBodyRootItems).exists()).to.be.true;
        expect(wrapper.find("menu-container-body-root-items-stub").attributes("idappendix")).to.be.equals(mainMenu);
        expect(wrapper.find("menu-container-body-root-items-stub").attributes("path")).to.be.equals(currentFolderPath.join(",") + ",elements");
    });

    it("renders MenuContainerBodyRootItems in secondaryMenu", () => {
        wrapper = shallowMount(MenuFolder, {global: {
            plugins: [store]
        }, propsData: {side: secondaryMenu}
        });

        expect(wrapper.findComponent(MenuContainerBodyRootItems).exists()).to.be.true;
        expect(wrapper.find("menu-container-body-root-items-stub").attributes("idappendix")).to.be.equals(secondaryMenu);
        expect(wrapper.find("menu-container-body-root-items-stub").attributes("path")).to.be.equals(currentFolderPath.join(",") + ",elements");
    });
});
