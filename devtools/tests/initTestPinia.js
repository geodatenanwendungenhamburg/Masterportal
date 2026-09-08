import {createPinia, setActivePinia} from "pinia";
import {useMenuStore} from "@modules/menu/menu-store/menuStore.js";

/**
 * Initializes Pinia and the Menu store for testing.
 * @returns {Object} The Pinia instance and Menu store.
 */
export function initTestPinia () {
    const pinia = createPinia();

    setActivePinia(pinia);

    return {
        pinia,
        menuStore: useMenuStore()
    };
}
