import {defineStore} from "pinia";
import state from "./stateAddWMS.js";

const useAddWMSStore = defineStore("Modules/AddWMS", {
    state: () => ({...state})
});

export default useAddWMSStore;
