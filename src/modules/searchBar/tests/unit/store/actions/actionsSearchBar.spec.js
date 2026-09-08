import actions from "@modules/searchBar/store/actions/actionsSearchBar.js";
import {expect} from "chai";
import sinon from "sinon";
import {createPinia, setActivePinia} from "pinia";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";

const {
    startLayerSelectionSearch,
    checkLayerSelectionSearchConfig

} = actions;


describe("src/modules/searchBar/store/actions/actionsSearchBar.js", () => {
    let commit,
        rootGetters,
        rootState;

    beforeEach(() => {
        setActivePinia(createPinia());
        rootGetters = {};
        rootState = {};
        commit = sinon.spy();
    });
    afterEach(() => {
        sinon.restore();
    });

    describe("startLayerSelectionSearch", () => {
        it("it updates the search navigation", () => {
            const menuStore = useMenuStore();

            sinon.stub(menuStore, "handleModulesConfiguredMultipleTimes");

            startLayerSelectionSearch({commit}, "mainMenu");

            expect(commit.calledOnce).to.be.true;
            expect(commit.firstCall.args[0]).to.eql("setShowAllResults");
            expect(commit.firstCall.args[1]).to.be.true;

            expect(menuStore.mainMenu.currentComponent).to.eql("layerSelection");
            expect(menuStore.mainMenu.navigation.currentComponent).to.deep.eql({
                type: "searchBar",
                props: {
                    name: "common:modules.searchBar.searchResults"
                }
            });
            expect(menuStore.mainMenu.navigation.history).to.deep.eql([
                {type: "root", props: []},
                {type: "layerSelection", props: {name: "common:modules.layerSelection.addSubject"}},
                {type: "layerSelection", props: {name: "common:modules.searchBar.searchResultList"}}
            ]);
        });
    });
    describe("checkLayerSelectionSearchConfig", () => {
        it("it updates searchInterfaceInstanceIds, searchCategory, addLayerButton", () => {
            const searchInterfaceInstances = [
                {
                    id: "elasticSearch_0",
                    searchCategory: "Thema (externe Fachdaten)"
                },
                {
                    id: "topicTree",
                    searchCategory: "Thema"
                }
            ];

            rootGetters = {
                showLayerAddButton: true
            };
            rootState = {
                portalConfig: {
                    tree: {
                        addLayerButton: {
                            active: true,
                            searchBar: {
                                active: true,
                                searchInterfaceInstances
                            }
                        }
                    }
                }
            };

            checkLayerSelectionSearchConfig({commit, rootGetters, rootState});

            expect(commit.calledTwice).to.be.true;
            expect(commit.firstCall.args[0]).to.eql("setShowAllResultsSearchInterfaceInstances");
            expect(commit.firstCall.args[1]).to.be.deep.equals(searchInterfaceInstances);
            expect(commit.secondCall.args[0]).to.eql("setAddLayerButtonSearchActive");
            expect(commit.secondCall.args[1]).to.be.true;
        });

        it("it updates searchInterfaceInstanceIds, searchCategory, addLayerButton - with deprecated config", () => {
            const searchInterfaceInstances = [
                {
                    id: "elasticSearch_0",
                    searchCategory: "Thema"
                }
            ];

            rootGetters = {
                showLayerAddButton: true
            };
            rootState = {
                portalConfig: {
                    tree: {
                        addLayerButton: {
                            active: true,
                            searchBar: {
                                active: true,
                                searchInterfaceInstanceId: "elasticSearch_0",
                                searchCategory: "Thema"
                            }
                        }
                    }
                }
            };

            checkLayerSelectionSearchConfig({commit, rootGetters, rootState});

            expect(commit.calledTwice).to.be.true;
            expect(commit.firstCall.args[0]).to.eql("setShowAllResultsSearchInterfaceInstances");
            expect(commit.firstCall.args[1]).to.be.deep.equals(searchInterfaceInstances);
            expect(commit.secondCall.args[0]).to.eql("setAddLayerButtonSearchActive");
            expect(commit.secondCall.args[1]).to.be.true;
        });
    });
});
