import menuUrlParams from "@modules/menu/js/menuUrlParams.js";
import store from "@appstore/index.js";
import {expect} from "chai";
import sinon from "sinon";
import {createPinia, setActivePinia} from "pinia";
import {useLayerInformationStore} from "@modules/layerInformation/store/layerInformationStore.js";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";
import {mainMenu, secondaryMenu} from "@shared/js/utils/constants.js";

describe.skip("src/modules/menu/js/menuUrlParams.js", () => {
    const dispatchCalls = {};
    const originStoreGetter = store.getters,
        originStoreDispatch = store.dispatch;

    beforeEach(() => {
        store.dispatch = (arg1, arg2) => {
            dispatchCalls[arg1] = arg2 !== undefined ? arg2 : "called";
        };
    });

    afterEach(() => {
        sinon.restore();
        store.getters = originStoreGetter;
        store.dispatch = originStoreDispatch;
    });

    describe("setAttributesToComponent", () =>{
        beforeEach(() => {
            const menuStore = useMenuStore();

            menuStore.mainMenu.sections = [[{type: "root"}]];
            menuStore.secondaryMenu.sections = [[
                {type: "measure"},
                {type: "bufferAnalysis"}
            ]];
        });

        it("set the attributes to the component through menu", () => {
            const params = {
                    MENU: "{\"main\":{\"currentComponent\":\"root\"},\"secondary\":{\"currentComponent\":\"measure\",\"attributes\":{\"selectedGeometry\":\"Polygon\",\"selectedUnit\":\"1\"}}}"
                },
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent"),
                updateSpy = sinon.stub(menuStore, "updateComponentState");

            menuUrlParams.setAttributesToComponent(params);
            expect(activateSpy.calledWithExactly({
                currentComponent: {type: "measure"},
                type: "Measure",
                side: "secondaryMenu"
            })).to.be.true;
            expect(updateSpy.calledOnceWithExactly({
                type: "Measure",
                attributes: {
                    selectedGeometry: "Polygon",
                    selectedUnit: "1"
                }
            })).to.be.true;
        });

        it("call 'restoreFromUrlParams' of the component which cannot be opened by menu, e.g. getFeatureInfo", () => {
            const params = {
                    MENU: "{\"main\":{\"currentComponent\":\"root\"},\"secondary\":{\"currentComponent\":\"getFeatureInfo\",\"attributes\":{\"menuSide\": \"secondaryMenu\", \"foo\": \"bar\"}}}"
                },
                restoreFromUrlParamsSpy = sinon.spy();
            let restoreFromUrlParams = null;

            store._actions = {
                "Modules/GetFeatureInfo/restoreFromUrlParams": restoreFromUrlParamsSpy
            };

            menuUrlParams.setAttributesToComponent(params);
            restoreFromUrlParams = dispatchCalls["Modules/GetFeatureInfo/restoreFromUrlParams"];

            expect(restoreFromUrlParams).to.deep.equals({
                menuSide: secondaryMenu,
                foo: "bar"
            });
        });

        it("call 'restoreFromUrlParams' of a Pinia component which cannot be opened by menu", () => {
            const params = {
                    MENU: "{\"main\":{\"currentComponent\":\"root\"},\"secondary\":{\"currentComponent\":\"layerInformation\",\"attributes\":{\"menuSide\":\"secondaryMenu\",\"foo\":\"bar\"}}}"
                },
                pinia = createPinia();

            setActivePinia(pinia);

            const layerInformationStore = useLayerInformationStore(),
                restoreFromUrlParamsSpy = sinon.stub(layerInformationStore, "restoreFromUrlParams");

            menuUrlParams.setAttributesToComponent(params);

            expect(restoreFromUrlParamsSpy.calledOnce).to.be.true;
            expect(restoreFromUrlParamsSpy.calledWith({
                menuSide: secondaryMenu,
                foo: "bar"
            })).to.be.true;
        });


        it("activates bufferAnalysis in secondary menu even if main menu exists", () => {
            const params = {
                    MENU: "{\"main\":{\"currentComponent\":\"root\"},\"secondary\":{\"currentComponent\":\"bufferAnalysis\"}}"
                },
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent");

            menuUrlParams.setAttributesToComponent(params);

            expect(activateSpy.calledWithExactly({
                currentComponent: {type: "bufferAnalysis"},
                type: "BufferAnalysis",
                side: "secondaryMenu"
            })).to.be.true;
        });
    });

    describe("isInitOpen", () =>{
        beforeEach(() => {
            const menuStore = useMenuStore();

            menuStore.mainMenu.sections = [[
                {type: "fileImport"}
            ]];

            menuStore.secondaryMenu.sections = [[
                {type: "measure"},
                {type: "bufferAnalysis"}
            ]];
        });

        it("activate current component with ISINITOPEN", () => {
            const params = {ISINITOPEN: "fileimport"},
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent");

            menuUrlParams.isInitOpen(params);

            expect(activateSpy.calledOnceWithExactly({
                currentComponent: {type: "fileImport"},
                type: "FileImport",
                side: "mainMenu"
            })).to.be.true;
        });

        it("activate current component with STARTUPMODUL", () => {
            const params = {STARTUPMODUL: "fileimport"},
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent");

            menuUrlParams.isInitOpen(params);

            expect(activateSpy.calledOnceWithExactly({
                currentComponent: {type: "fileImport"},
                type: "FileImport",
                side: "mainMenu"
            })).to.be.true;
        });

        it("activates bufferAnalysis from ISINITOPEN legacy URL in correct menu", () => {
            const params = {ISINITOPEN: "bufferAnalysis"},
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent");

            menuUrlParams.isInitOpen(params);

            expect(activateSpy.calledOnceWithExactly({
                currentComponent: {type: "bufferAnalysis"},
                type: "BufferAnalysis",
                side: "secondaryMenu"
            })).to.be.true;
        });

        it("activates bufferAnalysis from STARTUPMODUL legacy URL in correct menu", () => {
            const params = {STARTUPMODUL: "bufferAnalysis"},
                menuStore = useMenuStore(),
                activateSpy = sinon.stub(menuStore, "activateCurrentComponent");

            menuUrlParams.isInitOpen(params);

            expect(activateSpy.calledOnceWithExactly({
                currentComponent: {type: "bufferAnalysis"},
                type: "BufferAnalysis",
                side: "secondaryMenu"
            })).to.be.true;
        });
    });

    describe("getCurrentComponent", () =>{
        const searchType = "fileimport";

        beforeEach(() => {
            const menuStore = useMenuStore();

            menuStore.mainMenu.sections = [[
                {type: "fileImport"}
            ]];

            menuStore.secondaryMenu.sections = [[
                {type: "bufferAnalysis"}
            ]];
        });

        it("returns the current component and side", () => {
            expect(menuUrlParams.getCurrentComponent(searchType)).to.deep.equals({
                currentComponent: {
                    type: "fileImport"
                },
                side: mainMenu
            });
        });
        it("returns the current component and the correct side if the tool is in both menues", () => {
            const menuSide = "SECONDARY",
                menuStore = useMenuStore();

            menuStore.mainMenu.sections = [[
                {type: "fileImport"}
            ]];

            menuStore.secondaryMenu.sections = [[
                {type: "fileImport"}
            ]];

            expect(menuUrlParams.getCurrentComponent(searchType, menuSide)).to.deep.equals({
                currentComponent: {
                    type: "fileImport"
                },
                side: secondaryMenu
            });
        });
        it("returns correct side for bufferAnalysis", () => {
            const result = menuUrlParams.getCurrentComponent("bufferAnalysis");

            expect(result).to.deep.equals({
                currentComponent: {type: "bufferAnalysis"},
                side: secondaryMenu
            });
        });
    });

    describe("findInSections", () =>{
        it("return current compoment in section", () => {
            const sections = [[
                    {
                        type: "fileImport"
                    }
                ]],
                searchType = "fileimport";

            expect(menuUrlParams.findInSections(sections, searchType)).to.deep.equals({
                type: "fileImport"
            });
        });
    });

    describe("findElement", () =>{
        it("return element from elements", () => {
            const sections = [
                    {
                        type: "fileImport"
                    }
                ],
                searchType = "fileimport";

            expect(menuUrlParams.findElement(sections, searchType)).to.deep.equals({
                type: "fileImport"
            });
        });

        it("return element from folder elements", () => {
            const sections = [
                    {
                        type: "folder",
                        elements: [
                            {
                                type: "fileImport"
                            }
                        ]
                    }
                ],
                searchType = "fileimport";

            expect(menuUrlParams.findElement(sections, searchType)).to.deep.equals({
                type: "fileImport"
            });
        });
    });
});
