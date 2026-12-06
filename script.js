"use strict";

/* =========================================
   1. DOM ELEMENT SELECTION
========================================= */

const display = document.getElementById("display");
const expression = document.getElementById("expression");
const keypad = document.getElementById("keypad");

const historyToggle = document.getElementById("history-toggle");
const historyPanel = document.getElementById("history-panel");
const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const historyClear = document.getElementById("history-clear");
const historyClose = document.getElementById("history-close");

const themeToggle = document.getElementById("theme-toggle");


/* =========================================
   2. CALCULATOR STATE
========================================= */

let currentInput = "0";
let firstOperand = null;
let operator = null;
let waitingForSecondOperand = false;
let justCalculated = false;
let percentApplied = false;

// The last completed operation, so pressing = again repeats it
let lastOperator = null;
let lastOperand = null;

// Newest calculation first (saved in the browser, see section 18)
let calculationHistory = [];

// Maximum digits that can be typed (matches the 12-digit result precision)
const MAX_DIGITS = 12;

function isErrorState() {

    return currentInput === "Error" || currentInput === "Cannot divide by zero";
}


/* =========================================
   3. FORMAT RESULT
========================================= */

function formatResult(value) {

    if (!Number.isFinite(value)) {
        return "Error";
    }

    return String(Number(value.toPrecision(12)));
}


/* =========================================
   4. UPDATE DISPLAY
========================================= */

function renderDisplay() {

    const isError = currentInput === "Error" || currentInput === "Cannot divide by zero";

    display.textContent = currentInput;

    // Smaller text for error messages and long numbers
    // so they stay on one line (see style.css)
    display.classList.toggle("is-error", isError);
    display.classList.toggle("is-long", !isError && currentInput.length > 13);
}

function updateDisplay() {

    renderDisplay();

    if (operator !== null && firstOperand !== null) {

        expression.textContent =`${formatResult(firstOperand)} ${operator}`;

    } 
    else {

        expression.textContent = "";
    }
}


/* =========================================
   5. RESET CALCULATOR
========================================= */

function resetCalculator() {

    currentInput = "0";
    firstOperand = null;
    operator = null;
    waitingForSecondOperand = false;
    justCalculated = false;
    percentApplied = false;
    lastOperator = null;
    lastOperand = null;
    updateDisplay();
}


/* =========================================
   6. ERROR HANDLING
========================================= */

function showError(message) {

    currentInput = message;
    firstOperand = null;
    operator = null;
    waitingForSecondOperand = false;
    justCalculated = true;
    percentApplied = false;
    lastOperator = null;
    lastOperand = null;
    expression.textContent = "";
    renderDisplay();
}


/* =========================================
   7. NUMBER INPUT
========================================= */

function inputNumber(number) {

    // Start a new calculation after equals or error
    if (justCalculated ||currentInput === "Error" ||currentInput === "Cannot divide by zero")
     {

        currentInput = number;

        firstOperand = null;
        operator = null;

        justCalculated = false;
        waitingForSecondOperand = false;

        updateDisplay();
        return;
    }

    // A % result is final: the next digit replaces it
    if (percentApplied) {

        currentInput = number;
        percentApplied = false;

        updateDisplay();
        return;
    }

    // Start entering the second operand
    if (waitingForSecondOperand) {

        currentInput = number;

        waitingForSecondOperand = false;
    }

    // Prevent unnecessary leading zeros
    else if (currentInput === "0") {

        currentInput = number;
    }

    // Same for a negative number that was started with the +/- key
    else if (currentInput === "-0") {

        currentInput = "-" + number;
    }

    // Append digit (ignore extra digits beyond the limit)
    else {

        if (currentInput.replace(/[-.]/g, "").length >= MAX_DIGITS) {
            return;
        }

        currentInput += number;
    }

    updateDisplay();
}


/* =========================================
   8. DECIMAL INPUT
========================================= */

function inputDecimal() {

    if (justCalculated ||currentInput === "Error" ||currentInput === "Cannot divide by zero") {

        currentInput = "0";

        firstOperand = null;
        operator = null;

        justCalculated = false;
    }

    if (percentApplied) {

        currentInput = "0";

        percentApplied = false;
    }

    if (waitingForSecondOperand) {

        currentInput = "0";

        waitingForSecondOperand = false;
    }

    // Prevent multiple decimal points
    if (!currentInput.includes(".")) {

        currentInput += ".";
    }

    updateDisplay();
}


/* =========================================
   9. ARITHMETIC OPERATIONS
========================================= */

function calculate(a, b, operation) {

    switch (operation) {

        case "+":
            return a + b;

        case "−":
            return a - b;

        case "×":
            return a * b;

        case "÷":

            if (b === 0) {
                return null;
            }

            return a / b;

        default:
            return b;
    }
}


/* =========================================
   10. OPERATOR INPUT
========================================= */

function inputOperator(nextOperator) {

    if (currentInput === "Error" ||currentInput === "Cannot divide by zero") 
    {
        return;
    }

    percentApplied = false;

    const inputValue = Number(currentInput);

    // Continue from a previous result
    if (justCalculated) {

        firstOperand = inputValue;
        operator = nextOperator;

        justCalculated = false;
        waitingForSecondOperand = true;

        updateDisplay();
        return;
    }

    // Replace operator if second operand
    // has not been entered yet
    if (operator !== null && waitingForSecondOperand) {

        operator = nextOperator;

        updateDisplay();
        return;
    }

    // Calculate pending operation
    if (operator !== null) {

        const result = calculate(firstOperand,inputValue,operator);

        if (result === null) {

            showError("Cannot divide by zero");
            return;
        }

        if (!Number.isFinite(result)) {

            showError("Error");
            return;
        }

        firstOperand = Number(formatResult(result));
        currentInput = formatResult(result);
    }

    else {

        firstOperand = inputValue;
    }

    operator = nextOperator;
    waitingForSecondOperand = true;
    updateDisplay();
}


/* =========================================
   11. EQUALS OPERATION
========================================= */

// Negative numbers get brackets: 5 + (-3) =
function operandText(value) {

    const text = formatResult(value);

    return text.startsWith("-") ? `(${text})` : text;
}

function finishCalculation(a, operation, b) {

    const result = calculate(a, b, operation);

    if (result === null) {

        showError("Cannot divide by zero");
        return;
    }

    if (!Number.isFinite(result)) {

        showError("Error");
        return;
    }

    const resultText = formatResult(result);
    const expressionText = `${formatResult(a)} ${operation} ${operandText(b)} =`;

    currentInput = resultText;
    expression.textContent = expressionText;
    renderDisplay();

    firstOperand = null;
    operator = null;
    waitingForSecondOperand = false;
    justCalculated = true;
    percentApplied = false;

    // Remember the operation so that pressing = again repeats it
    lastOperator = operation;
    lastOperand = b;

    addToHistory(expressionText, resultText);
}

function performCalculation() {

    if (isErrorState()) {
        return;
    }

    // Pressing = again repeats the last operation:
    // 5 + 3 = = = shows 8, 11, 14
    if (operator === null) {

        if (justCalculated && lastOperator !== null) {

            finishCalculation(Number(currentInput), lastOperator, lastOperand);
        }

        return;
    }

    if (waitingForSecondOperand || justCalculated) {
        return;
    }

    finishCalculation(firstOperand, operator, Number(currentInput));
}


/* =========================================
   12. BACKSPACE AND DELETE
========================================= */

function deleteLastDigit() {

    // Reset error messages (must come before the check below,
    // because showError() sets justCalculated to true)
    if (currentInput === "Error" || currentInput === "Cannot divide by zero") {

        resetCalculator();
        return;
    }

    // Do not modify a completed result, a % result
    // or an operand while waiting for input
    if (justCalculated || waitingForSecondOperand || percentApplied) {
        return;
    }

    // Return to zero when one digit remains
    if (currentInput.length === 1 ||(currentInput.length === 2 &&currentInput.startsWith("-"))) {

        currentInput = "0";
    }

    else {

        currentInput = currentInput.slice(0, -1);
    }

    updateDisplay();
}


/* =========================================
   13. PERCENTAGE
========================================= */

// Percentage convention (same as phone calculators):
//   50 %          = 0.5
//   200 + 10 %    = 200 + 20    (10 % OF the first number, so = gives 220)
//   200 - 10 %    = 200 - 20
//   200 × 10 %    = 200 × 0.1   (and the same for ÷)

function inputPercentage() {

    if (waitingForSecondOperand || justCalculated || isErrorState()) {
        return;
    }

    const value = Number(currentInput);
    let result;

    if (operator === "+" || operator === "−") {

        result = firstOperand * value / 100;
    }

    else {

        result = value / 100;
    }

    currentInput = formatResult(result);
    percentApplied = true;
    updateDisplay();
}


/* =========================================
   13b. PLUS / MINUS (change sign)
========================================= */

function toggleSign() {

    if (isErrorState()) {
        return;
    }

    // "5 × ±" starts the second number as -0, so the next digit makes it negative
    if (waitingForSecondOperand) {

        currentInput = "-0";
        waitingForSecondOperand = false;
        updateDisplay();
        return;
    }

    currentInput = currentInput.startsWith("-")
        ? currentInput.slice(1)
        : "-" + currentInput;

    updateDisplay();
}


/* =========================================
   14. BUTTON EVENT HANDLING
========================================= */

keypad.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button || !keypad.contains(button)) {
        return;
    }

    // Number buttons
    if (button.classList.contains("number")) {

        inputNumber(button.textContent.trim());
        return;
    }

    // Zero button
    if (button.classList.contains("zero")) {

        inputNumber("0");
        return;
    }

    // Decimal button
    if (button.classList.contains("decimal")) {

        inputDecimal();
        return;
    }

    // AC button
    if (button.classList.contains("clear")) {

        resetCalculator();
        return;
    }

    // Backspace button
    if (button.classList.contains("backspace")) {

        deleteLastDigit();
        return;
    }

    // Percentage button
    if (button.classList.contains("percent")) {

        inputPercentage();
        return;
    }

    // Plus / minus button
    if (button.classList.contains("sign")) {

        toggleSign();
        return;
    }

    // Equals button
    if (button.classList.contains("equals")) {

        performCalculation();
        return;
    }

    // Arithmetic operators
    const operators = {

        addition: "+",
        subtraction: "−",
        multiplication: "×",
        division: "÷"

    };

    for (const [className, symbol] of Object.entries(operators)) {

        if (button.classList.contains(className)) {

            inputOperator(symbol);
            return;
        }
    }

});


/* =========================================
   15. KEYBOARD SUPPORT
========================================= */

document.addEventListener("keydown", function(event) {

    const key = event.key;

    // Tab navigation mode: after Tab, Enter and Space press the focused
    // button (or follow the Back link) and the focus ring stays visible.
    // Any other key goes back to normal calculator typing.
    const body = document.body;
    const navigating = key === "Tab" ||
        (body.classList.contains("tab-navigation") && (key === "Enter" || key === " "));

    body.classList.toggle("tab-navigation", navigating);

    if (navigating) {
        return;
    }

    // While the history panel is open, the keys belong to it:
    // Escape closes it, Enter / Space press the focused entry
    if (!historyPanel.hidden) {

        if (key === "Escape") {

            event.preventDefault();
            setHistoryOpen(false);
        }

        return;
    }

    // Leave browser shortcuts (Ctrl+-, Ctrl+5, Cmd+R ...) alone
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }

    // Number keys (0-9)
    if (/^[0-9]$/.test(key)) {

        inputNumber(key);
        return;
    }

    // Decimal point
    if (key === ".") {

        inputDecimal();
        return;
    }

    // Arithmetic operators
    const keyboardOperators = {

        "+": "+",
        "-": "−",
        "*": "×",
        "/": "÷"

    };

    if (Object.hasOwn(keyboardOperators, key)) {

        event.preventDefault();
        inputOperator(keyboardOperators[key]);
        return;
    }

    // Equals
    if (key === "Enter" || key === "=") {

        event.preventDefault();
        performCalculation();
        return;
    }

    // Backspace AND Delete
    if (key === "Backspace" || key === "Delete") {

        event.preventDefault();
        deleteLastDigit();
        return;
    }

    // Clear calculator
    if (key === "Escape") {

        event.preventDefault();
        resetCalculator();
        return;
    }

    // Percentage
    if (key === "%") {

        inputPercentage();
    }

});


/* =========================================
   16. FOCUS RING (hide it when not using Tab)
========================================= */

document.addEventListener("pointerdown", function() {

    document.body.classList.remove("tab-navigation");
});


/* =========================================
   17. HISTORY (last 10 calculations)
========================================= */

const HISTORY_KEY = "calculator-history";
const MAX_HISTORY = 10;

// A saved result must look like something formatResult() can produce
const RESULT_PATTERN = /^-?\d+(\.\d+)?(e[+-]\d+)?$/i;

function loadHistory() {

    try {

        const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));

        if (!Array.isArray(saved)) {
            return [];
        }

        return saved
            .filter(entry =>
                entry &&
                typeof entry.expression === "string" &&
                typeof entry.result === "string" &&
                RESULT_PATTERN.test(entry.result))
            .slice(0, MAX_HISTORY)
            .map(entry => ({ expression: entry.expression, result: entry.result }));
    }

    catch (error) {

        // Storage blocked or data damaged: start with an empty history
        return [];
    }
}

function saveHistory() {

    try {

        localStorage.setItem(HISTORY_KEY, JSON.stringify(calculationHistory));
    }

    catch (error) {

        // Storage blocked (private window, full ...): history works until refresh
    }
}

function addToHistory(expressionText, resultText) {

    calculationHistory.unshift({ expression: expressionText, result: resultText });

    if (calculationHistory.length > MAX_HISTORY) {

        calculationHistory.length = MAX_HISTORY;
    }

    saveHistory();
    renderHistory();
}

function renderHistory() {

    historyList.replaceChildren();

    calculationHistory.forEach(function(entry, index) {

        const item = document.createElement("li");
        const button = document.createElement("button");
        const expressionLine = document.createElement("span");
        const resultLine = document.createElement("span");

        button.type = "button";
        button.className = "history-item";
        button.dataset.index = String(index);
        button.setAttribute("aria-label", `${entry.expression} ${entry.result}. Use this result`);

        expressionLine.className = "history-expression";
        expressionLine.textContent = entry.expression;

        resultLine.className = "history-result";
        resultLine.textContent = entry.result;

        button.append(expressionLine, resultLine);
        item.append(button);
        historyList.append(item);
    });

    const isEmpty = calculationHistory.length === 0;

    historyList.hidden = isEmpty;
    historyEmpty.hidden = !isEmpty;
    historyClear.disabled = isEmpty;
}

function setHistoryOpen(open) {

    const wasOpen = !historyPanel.hidden;

    historyPanel.hidden = !open;
    keypad.inert = open;

    historyToggle.setAttribute("aria-expanded", String(open));
    historyToggle.setAttribute("aria-label", open ? "Hide history" : "Show history");
    historyToggle.title = open ? "Hide history" : "Show history";

    if (open) {

        const firstItem = historyList.querySelector(".history-item");
        (firstItem || historyClose).focus();
    }

    else if (wasOpen) {

        historyToggle.focus();
    }
}

// Reuse a result from the history
function useHistoryEntry(index) {

    const entry = calculationHistory[index];

    if (!entry) {
        return;
    }

    currentInput = entry.result;
    waitingForSecondOperand = false;

    if (operator !== null) {

        // In the middle of a calculation (7 × [history]):
        // the result becomes the second number, and the next digit replaces it
        percentApplied = true;
        updateDisplay();
    }

    else {

        // Otherwise it behaves like a fresh result
        firstOperand = null;
        justCalculated = true;
        percentApplied = false;
        lastOperator = null;
        lastOperand = null;
        updateDisplay();
        expression.textContent = entry.expression;
    }

    setHistoryOpen(false);
}

historyToggle.addEventListener("click", function() {

    setHistoryOpen(historyPanel.hidden);
});

historyClose.addEventListener("click", function() {

    setHistoryOpen(false);
});

historyClear.addEventListener("click", function() {

    calculationHistory = [];
    saveHistory();
    renderHistory();
    historyClose.focus();
});

historyList.addEventListener("click", function(event) {

    const button = event.target.closest(".history-item");

    if (button) {

        useHistoryEntry(Number(button.dataset.index));
    }
});


/* =========================================
   18. THEME (light / dark)
========================================= */

// The saved or system theme is set by a small script in calculator.html
// (before the page is drawn, so there is no flash of the wrong theme).
const THEME_KEY = "calculator-theme";

function applyTheme(theme, remember) {

    const nextTheme = theme === "light" ? "dark" : "light";

    document.documentElement.dataset.theme = theme;

    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    themeToggle.title = `Switch to ${nextTheme} theme`;

    if (remember) {

        try {

            localStorage.setItem(THEME_KEY, theme);
        }

        catch (error) {

            // Storage blocked: the theme still changes until refresh
        }
    }
}

themeToggle.addEventListener("click", function() {

    const isLight = document.documentElement.dataset.theme === "light";

    applyTheme(isLight ? "dark" : "light", true);
});


/* =========================================
   19. INITIALIZATION
========================================= */

applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark", false);

calculationHistory = loadHistory();
renderHistory();

updateDisplay();
