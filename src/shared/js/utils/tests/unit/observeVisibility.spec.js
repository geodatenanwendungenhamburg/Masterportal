import {expect} from "chai";
import observeVisibility from "@shared/js/utils/observeVisibility.js";
import sinon from "sinon";

describe("src/shared/js/utils/observeVisibility.js", () => {
    let originalObserver, observer, notify, options;

    beforeEach(() => {
        originalObserver = globalThis.IntersectionObserver;
        observer = {observe: sinon.spy(), unobserve: sinon.spy()};
        globalThis.IntersectionObserver = function IntersectionObserver (observerCallback, observerOptions) {
            notify = observerCallback;
            options = observerOptions;
            return observer;
        };
    });
    afterEach(() => {
        globalThis.IntersectionObserver = originalObserver;
    });

    it("should observe all elements with the given options and return the observer", () => {
        expect(observeVisibility(["a", "b"], sinon.spy(), {rootMargin: "1px"})).to.equal(observer);
        expect(observer.observe.args).to.deep.equal([["a"], ["b"]]);
        expect(options).to.deep.equal({rootMargin: "1px"});
    });
    it("should call the callback only for visible elements and stop observing them", () => {
        const onVisible = sinon.spy();

        observeVisibility(["a", "b"], onVisible);
        notify([{target: "a", isIntersecting: false}, {target: "b", isIntersecting: true}]);

        expect(onVisible.args).to.deep.equal([["b"]]);
        expect(observer.unobserve.args).to.deep.equal([["b"]]);
    });
    it("should not observe anything without elements", () => {
        observeVisibility([], sinon.spy());

        expect(observer.observe.notCalled).to.be.true;
    });
});
