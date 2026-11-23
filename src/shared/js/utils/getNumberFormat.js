const numberFormats = new Map();

/**
 * Gets the number format for the given language and options. The formats are cached, because creating them is expensive.
 * @param {String} [language] The language, defaults to the language of the browser.
 * @param {Object} [options={}] The options for Intl.NumberFormat.
 * @returns {Intl.NumberFormat} The number format.
 */
export default function getNumberFormat (language, options = {}) {
    const key = JSON.stringify([language, options]);

    if (!numberFormats.has(key)) {
        numberFormats.set(key, new Intl.NumberFormat(language, options));
    }
    return numberFormats.get(key);
}
