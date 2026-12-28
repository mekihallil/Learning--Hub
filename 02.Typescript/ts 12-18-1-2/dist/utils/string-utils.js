define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var StringUtils;
    (function (StringUtils) {
        function add(a, b) {
            return a + b;
        }
        StringUtils.add = add;
        function subtract(a, b) {
            return a.replace(b, "");
        }
        StringUtils.subtract = subtract;
    })(StringUtils || (StringUtils = {}));
});
//# sourceMappingURL=string-utils.js.map