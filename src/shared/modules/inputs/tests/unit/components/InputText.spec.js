import {mount} from "@vue/test-utils";
import {expect} from "chai";
import sinon from "sinon";
import InputText from "@shared/modules/inputs/components/InputText.vue";


describe("src/shared/components/InputText.vue", () => {

    [
        {type: "number", emitNumber: true, input: "-20.5", expected: -20.5},
        {type: "number", emitNumber: true, input: "0", expected: 0},
        {type: "number", emitNumber: true, input: "", expected: ""},
        {type: "number", emitNumber: true, input: "invalid", expected: ""},
        {type: "number", emitNumber: false, input: "25", expected: "25"},
        {type: "text", emitNumber: true, input: "25", expected: "25"}
    ].forEach(({type, emitNumber, input, expected}) => {
        it(`should emit ${typeof expected} "${expected}" for ${type} input "${input}" with emitNumber ${emitNumber}`, async () => {
            const onInput = sinon.spy(),
                wrapper = mount(InputText, {
                    props: {id: "numeric-input", label: "Value", placeholder: "Value", type, emitNumber, onInput}
                });

            await wrapper.find("input").setValue(input);

            expect(wrapper.emitted("update:modelValue")).to.deep.equal([[expected]]);
            expect(onInput.calledOnceWithExactly(wrapper.find("input").element.value)).to.be.true;
        });
    });
    it("should render an input field", () => {
        const id = "input-awesome",
            label = "My super nice Input",
            placeholder = "world's best placeholder",
            wrapper = mount(InputText, {
                props: {id, label, placeholder}
            }),
            input = wrapper.find("input");

        expect(input.exists()).to.be.true;
        expect(input.classes()).to.eql(["form-control"]);
        expect(input.attributes("placeholder")).to.equal(placeholder);
    });

    it("should render an input field with a type", () => {
        const id = "input-awesome",
            label = "My super nice Input",
            placeholder = "world's best placeholder",
            type = "mail",
            wrapper = mount(InputText, {
                props: {id, label, placeholder, type}
            }),
            input = wrapper.find("input");

        expect(input.exists()).to.be.true;
        expect(input.classes()).to.eql(["form-control"]);
        expect(input.attributes("placeholder")).to.equal(placeholder);
        expect(input.attributes("type")).to.equal(type);
    });
    it("should render an input field and make it readonly", () => {
        const id = "input-awesome",
            label = "My super nice Input",
            placeholder = "world's best placeholder",
            readonly = true,
            wrapper = mount(InputText, {
                props: {id, label, readonly, placeholder}
            }),
            input = wrapper.find("input");

        expect(input.exists()).to.be.true;
        expect(input.classes()).to.eql(["form-control"]);
        expect(input.attributes("readonly")).to.to.equal("");
    });
});
