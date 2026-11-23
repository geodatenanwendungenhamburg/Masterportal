/**
 * Calls the callback once for each element as soon as the element becomes visible.
 * @param {Element[]} elements The elements to observe.
 * @param {Function} onVisible The callback, called with the element.
 * @param {Object} [options={}] The options for the IntersectionObserver.
 * @returns {IntersectionObserver} The observer, to be disconnected if it is no longer needed.
 */
export default function observeVisibility (elements, onVisible, options = {}) {
    const observer = new IntersectionObserver(entries => {
        entries.filter(({isIntersecting}) => isIntersecting).forEach(({target}) => {
            observer.unobserve(target);
            onVisible(target);
        });
    }, options);

    elements.forEach(element => observer.observe(element));
    return observer;
}
