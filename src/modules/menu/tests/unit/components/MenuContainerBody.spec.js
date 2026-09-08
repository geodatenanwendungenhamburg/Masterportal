import {createStore} from "vuex";
import {createPinia, setActivePinia} from "pinia";
import {shallowMount} from "@vue/test-utils";
import {expect} from "chai";
import MenuContainerBody from "@modules/menu/components/MenuContainerBody.vue";
import MenuNavigation from "@modules/menu/components/MenuNavigation.vue";
import MenuContainerBodyRoot from "@modules/menu/components/MenuContainerBodyRoot.vue";
import sinon from "sinon";
import {defineAsyncComponent} from "vue";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

describe("src/modules/menu/MenuContainerBody.vue", () => {
    let store,
        pinia,
        menuStore,
        wrapper;

    beforeEach(() => {
        store = createStore({
            modules: {
                Modules: {
                    namespaced: true,
                    modules: {
                        GetFeatureInfo: {
                            namespaced: true,
                            getters: {
                                menuSide: () => secondaryMenu
                            }
                        }
                    },
                    getters: {
                        componentMap: () => {
                            return {
                                type: "type",
                                component: "component"
                            };
                        }
                    }
                }
            },
            actions: {
                initializeModule: () => undefined
            }
        });

        pinia = createPinia();
        setActivePinia(pinia);
        menuStore = useMenuStore();
        menuStore.mainMenu.navigation.currentComponent = {
            type: "type"
        };
        menuStore.secondaryMenu.navigation.currentComponent = {
            type: "type"
        };
    });

    afterEach(() => {
        if (typeof wrapper !== "undefined") {
            wrapper.unmount();
        }
    });

    it("renders the component in mainMenu and it contains the MenuNavigation and not GetFeatureInfo", () => {
        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia]
            },
            props: {side: "mainMenu"}
        });
        const bodyWrapper = wrapper.find("#mp-body-mainMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuNavigation).exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuContainerBodyRoot).exists()).to.be.true;
        expect(bodyWrapper.find("get-feature-info-stub").exists()).to.be.false;
    });

    it("renders the component in secondaryMenu and it contains the MenuNavigation and not displayed GetFeatureInfo", () => {
        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia]
            },
            props: {side: "secondaryMenu"}
        });
        const bodyWrapper = wrapper.find("#mp-body-secondaryMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuNavigation).exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuContainerBodyRoot).exists()).to.be.true;
        expect(bodyWrapper.find("get-feature-info-stub").exists()).to.be.true;
        expect(bodyWrapper.find("get-feature-info-stub").attributes("style")).to.be.equals("display: none;");
        expect(bodyWrapper.find("menu-container-body-root-stub").attributes("style")).to.be.equals("display: none;");
    });

    it("renders the component in mainMenu, currentComponent is root", () => {
        menuStore.mainMenu.navigation.currentComponent = {
            type: "root"
        };

        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia]
            },
            props: {side: "mainMenu"}
        });
        const bodyWrapper = wrapper.find("#mp-body-mainMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuNavigation).exists()).to.be.true;
        expect(bodyWrapper.find("menu-container-body-root-stub").exists()).to.be.true;
        expect(bodyWrapper.find("menu-container-body-root-stub").attributes("side")).to.be.equals(mainMenu);
        expect(bodyWrapper.find("menu-container-body-root-stub").attributes("style")).to.be.undefined;
    });

    it("renders the component in mainMenu, currentComponent is not root or getFeatureInfo", () => {
        menuStore.mainMenu.navigation.currentComponent = {
            type: "component"
        };
        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia],
                stubs: {"keep-alive": false}
            },
            props: {side: "mainMenu"}
        });
        const bodyWrapper = wrapper.find("#mp-body-mainMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuNavigation).exists()).to.be.true;
        expect(bodyWrapper.find("component").exists()).to.be.true;
    });

    it("renders the component in secondaryMenu, currentComponent is getFeatureInfo", () => {
        menuStore.secondaryMenu.navigation.currentComponent = {
            type: "getFeatureInfo"
        };
        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia]
            },
            props: {side: "secondaryMenu"}
        });
        const bodyWrapper = wrapper.find("#mp-body-secondaryMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(bodyWrapper.findComponent(MenuNavigation).exists()).to.be.true;
        expect(bodyWrapper.find("menu-container-body-root-stub").exists()).to.be.true;
        expect(bodyWrapper.find("menu-container-body-root-stub").attributes("side")).to.be.equals(secondaryMenu);
        expect(bodyWrapper.find("menu-container-body-root-stub").attributes("style")).to.be.equals("display: none;");
        expect(bodyWrapper.find("get-feature-info-stub").exists()).to.be.true;
        expect(bodyWrapper.find("get-feature-info-stub").attributes("style")).to.be.undefined;
    });

    it("computed property currentComponent", () => {
        menuStore.mainMenu.navigation.currentComponent = {
            type: "getFeatureInfo"
        };
        wrapper = shallowMount(MenuContainerBody, {
            global: {
                plugins: [store, pinia]
            },
            props: {
                side: "mainMenu"
            }
        });
        const bodyWrapper = wrapper.find("#mp-body-mainMenu");

        expect(bodyWrapper.exists()).to.be.true;
        expect(wrapper.vm.currentComponent).to.be.equals("getFeatureInfo");
    });

    describe("hasKeepAliveHooks", () => {
        beforeEach(() => {
            wrapper = shallowMount(MenuContainerBody, {
                global: {
                    plugins: [store, pinia]
                }
            });
        });

        it("should return true, if activated and deactivated are implemented", () => {
            expect(wrapper.vm.hasKeepAliveHooks({activated: sinon.stub(), deactivated: sinon.stub()})).to.be.true;
        });

        it("should return false, if only one hook is implemented", () => {
            expect(wrapper.vm.hasKeepAliveHooks({activated: sinon.stub()})).to.be.false;
        });

        it("should return false for undefined, null, string and empty object", () => {
            [undefined, null, "", {}].forEach(component => {
                expect(wrapper.vm.hasKeepAliveHooks(component)).to.be.false;
            });
        });
    });

    describe("registerAsyncKeepAliveComponent", () => {
        beforeEach(() => {
            wrapper = shallowMount(MenuContainerBody, {
                global: {
                    plugins: [store, pinia]
                }
            });
        });

        afterEach(() => {
            sinon.restore();
        });

        it("should add the name of a loaded async component with keep-alive hooks to keepAliveComponents", async () => {
            const asyncComponent = defineAsyncComponent(() => Promise.resolve({
                name: "AsyncModule",
                activated: sinon.stub(),
                deactivated: sinon.stub(),
                render: () => null
            }));

            await wrapper.vm.registerAsyncKeepAliveComponent(asyncComponent);
            await wrapper.vm.registerAsyncKeepAliveComponent(asyncComponent);

            expect(wrapper.vm.asyncKeepAliveComponentNames).to.deep.equal(["AsyncModule"]);
            expect(wrapper.vm.keepAliveComponents).to.include("AsyncModule");
        });

        it("should not add the name of a loaded async component without keep-alive hooks", async () => {
            const asyncComponent = defineAsyncComponent(() => Promise.resolve({
                name: "AsyncModule",
                render: () => null
            }));

            await wrapper.vm.registerAsyncKeepAliveComponent(asyncComponent);

            expect(wrapper.vm.asyncKeepAliveComponentNames).to.be.empty;
        });

        it("should warn and not add a name, if the async component cannot be loaded", async () => {
            const warnStub = sinon.stub(console, "warn");

            await wrapper.vm.registerAsyncKeepAliveComponent({__asyncLoader: () => Promise.reject(new Error("load error"))});

            expect(warnStub.calledOnce).to.be.true;
            expect(wrapper.vm.asyncKeepAliveComponentNames).to.be.empty;
        });

        it("should ignore undefined, null, strings and non async components", async () => {
            for (const component of [undefined, null, "", "root", {}, {name: "SyncModule"}]) {
                await wrapper.vm.registerAsyncKeepAliveComponent(component);
            }

            expect(wrapper.vm.asyncKeepAliveComponentNames).to.be.empty;
        });
    });

});
