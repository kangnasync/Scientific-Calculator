const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
let expression = "";
let memory = 0;
let angleMode = "DEG";
let lastAnswer = 0;
function updateDisplay() {
    expressionDisplay.textContent = expression || "0";
    if (!expression) {
        resultDisplay.textContent = "0";
        return;
    }
    try {
        const answer = calculate(expression);
        resultDisplay.textContent = formatNumber(answer);
        lastAnswer = answer;
    } catch {
        resultDisplay.textContent = "...";
    }
}

function formatNumber(number) {
    if (!Number.isFinite(number)) {
        return "Error";
    }

    if (Object.is(number, -0)) number = 0;

    return Number(number.toPrecision(12)).toString();
}
function addToExpression(value) {
    expression += value;
    updateDisplay();
}

function clearCalculator() {
    expression = "";
    updateDisplay();
}

function backspace() {
    if (!expression) return;
    const functions = [
        "sqrt(", "asin(", "acos(", "atan(",
        "sin(", "cos(", "tan(", "log(", "ln(", "abs("
    ];

    const matched = functions.find(fn => expression.endsWith(fn));

    if (matched) {
        expression = expression.slice(0, -matched.length);
    } else {
        expression = expression.slice(0, -1);
    }

    updateDisplay();
}
function calculate(input) {

    const tokens = input.match(
        /(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-zA-Z]+|[+\-*/^()%!]/gi
    );

    if (!tokens || tokens.join("") !== input.replace(/\s/g, "")) {
        throw new Error("Invalid expression");
    }

    let position = 0;

    function peek() {
        return tokens[position];
    }

    function consume() {
        return tokens[position++];
    }

    function parseExpression() {
        let value = parseTerm();

        while (peek() === "+" || peek() === "-") {
            const operator = consume();
            const right = parseTerm();

            value = operator === "+"
                ? value + right
                : value - right;
        }

        return value;
    }

    function parseTerm() {
        let value = parseUnary();

        while (peek() === "*" || peek() === "/") {
            const operator = consume();
            const right = parseUnary();

            if (operator === "/" && right === 0) {
                throw new Error("Division by zero");
            }

            value = operator === "*"
                ? value * right
                : value / right;
        }

        return value;
    }

    function parseUnary() {
        if (peek() === "+") {
            consume();
            return parseUnary();
        }

        if (peek() === "-") {
            consume();
            return -parseUnary();
        }

        return parsePower();
    }

    function parsePower() {
        let value = parsePostfix();

        if (peek() === "^") {
            consume();
            value = Math.pow(value, parseUnary());
        }

        return value;
    }

    function parsePostfix() {
        let value = parsePrimary();

        while (peek() === "!" || peek() === "%") {

            const operator = consume();

            if (operator === "!") {
                value = factorial(value);
            } else {
                value = value / 100;
            }
        }

        return value;
    }

    function parsePrimary() {
        const token = consume();

        if (token === undefined) {
            throw new Error("Incomplete expression");
        }

        // Parentheses
        if (token === "(") {
            const value = parseExpression();

            if (consume() !== ")") {
                throw new Error("Missing closing bracket");
            }

            return value;
        }

        // Numbers
        if (/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) {
            return Number(token);
        }

        // Constants
        if (token.toLowerCase() === "pi") return Math.PI;
        if (token.toLowerCase() === "e") return Math.E;

        // Scientific functions
        const name = token.toLowerCase();

        const validFunctions = [
            "sin", "cos", "tan",
            "asin", "acos", "atan",
            "log", "ln", "sqrt", "abs" ,"recip", "cbrt"
        ];

        if (validFunctions.includes(name)) {

            if (consume() !== "(") {
                throw new Error("Function requires parentheses");
            }

            const value = parseExpression();

            if (consume() !== ")") {
                throw new Error("Missing closing bracket");
            }

            return applyFunction(name, value);
        }

        throw new Error("Invalid input");
    }

    const answer = parseExpression();

    if (position !== tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(answer)) {
        throw new Error("Math error");
    }

    return answer;
}


function applyFunction(name, value) {

    const radians = angleMode === "DEG"
        ? value * Math.PI / 180
        : value;

    switch (name) {

        case "sin":
            return Math.sin(radians);

        case "cos":
            return Math.cos(radians);

        case "tan":
            return Math.tan(radians);

        case "asin":
            return convertAngle(Math.asin(value));

        case "acos":
            return convertAngle(Math.acos(value));

        case "atan":
            return convertAngle(Math.atan(value));

        case "log":
            if (value <= 0) throw new Error("Invalid log");
            return Math.log10(value);

        case "ln":
            if (value <= 0) throw new Error("Invalid ln");
            return Math.log(value);

        case "sqrt":
            if (value < 0) throw new Error("Invalid square root");
            return Math.sqrt(value);

        case "abs":
            return Math.abs(value);

        // Reciprocal: 1/x
        case "recip":
            if (value === 0) {
                throw new Error("Cannot divide by zero");
            }
            return 1 / value;

        // Cube root: ∛x
        case "cbrt":
            return Math.cbrt(value);

        default:
            throw new Error("Unknown function");
    }
}

function convertAngle(value) {
    return angleMode === "DEG"
        ? value * 180 / Math.PI
        : value;
}
function factorial(number) {

    if (number < 0 || !Number.isInteger(number)) {
        throw new Error("Factorial requires a non-negative integer");
    }

    if (number > 170) {
        throw new Error("Number too large");
    }

    let answer = 1;

    for (let i = 2; i <= number; i++) {
        answer *= i;
    }

    return answer;
}
function showAnswer() {

    if (!expression) return;

    try {
        const answer = calculate(expression);
        const formatted = formatNumber(answer);

        addHistory(expression, formatted);

        expression = formatted;
        resultDisplay.textContent = formatted;
        expressionDisplay.textContent = expression;

        lastAnswer = answer;

    } catch (error) {
        resultDisplay.textContent = "Error";
    }
}
let historyList = JSON.parse(
    localStorage.getItem("calculatorHistory") || "[]"
);

function addHistory(exp, answer) {

    historyList.unshift({
        expression: exp,
        answer: answer
    });

    historyList = historyList.slice(0, 15);

    localStorage.setItem(
        "calculatorHistory",
        JSON.stringify(historyList)
    );

    renderHistory();
}

function renderHistory() {

    const historyElement = document.getElementById("history");

    if (historyList.length === 0) {
        historyElement.innerHTML =
            '<p class="empty">No calculations yet.</p>';
        return;
    }

    historyElement.innerHTML = "";

    historyList.forEach(item => {

        const div = document.createElement("div");
        div.className = "history-item";

        const exp = document.createElement("p");
        exp.textContent = item.expression;

        const answer = document.createElement("p");
        answer.textContent = "= " + item.answer;

        div.append(exp, answer);

        div.addEventListener("click", () => {
            expression = item.answer;
            updateDisplay();
        });

        historyElement.appendChild(div);
    });
}

document.getElementById("clearHistory")
    .addEventListener("click", () => {

        historyList = [];

        localStorage.removeItem("calculatorHistory");

        renderHistory();
    });
document.getElementById("angleBtn")
    .addEventListener("click", () => {

        angleMode = angleMode === "DEG" ? "RAD" : "DEG";

        document.getElementById("angleBtn").textContent =
            angleMode;

        updateDisplay();
    });
function getCurrentValue() {
    if (!expression) return 0;
    return calculate(expression);
}

function memoryAction(action) {

    try {

        switch (action) {

            case "memory-clear":
                memory = 0;
                break;

            case "memory-recall":
                addToExpression(formatNumber(memory));
                break;

            case "memory-add":
                memory += getCurrentValue();
                break;

            case "memory-subtract":
                memory -= getCurrentValue();
                break;
        }

    } catch {
        resultDisplay.textContent = "Error";
    }
}
document.querySelectorAll(".buttons button, .scientific-buttons button").forEach(button => {

    button.addEventListener("click", () => {

        const value = button.dataset.value;
        const action = button.dataset.action;

        if (value !== undefined) {
            addToExpression(value);
        }

        if (action === "clear") {
            clearCalculator();
        }

        if (action === "calculate") {
            showAnswer();
        }

        if (action === "toggle-sign") {
            expression = expression
                ? (expression.startsWith("-(")
                    ? expression.slice(2, -1)
                    : "-(" + expression + ")")
                : "-";

            updateDisplay();
        }

    });

});

document.querySelectorAll(".memory-row button")
    .forEach(button => {

        button.addEventListener("click", () => {

            const action = button.dataset.action;

            if (action === "backspace") {
                backspace();
            } else {
                memoryAction(action);
            }

        });

    });
document.addEventListener("keydown", event => {

    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        addToExpression(key);
    }

    else if (["+", "-", "*", "/", "^", "(", ")", "%", "!"].includes(key)) {
        addToExpression(key);
    }

    else if (key === "Enter" || key === "=") {
        event.preventDefault();
        showAnswer();
    }

    else if (key === "Backspace") {
        backspace();
    }

    else if (key === "Escape") {
        clearCalculator();
    }

});
document.getElementById("themeBtn")
    .addEventListener("click", () => {

        document.body.classList.toggle("light");

    });
renderHistory();
updateDisplay();
