"use strict";

/* =========================================
   1. DOM ELEMENT SELECTION
========================================= */

const display = document.getElementById("display");
const expression = document.getElementById("expression");
const keypad = document.getElementById("keypad");


/* =========================================
   2. CALCULATOR STATE
========================================= */

let currentInput = "0";
let firstOperand = null;
let operator = null;
let waitingForSecondOperand = false;
let justCalculated = false;
let percentApplied = false;

// Maximum digits that can be typed (matches the 12-digit result precision)
const MAX_DIGITS = 12;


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

function performCalculation() {

    if (operator === null ||waitingForSecondOperand ||justCalculated) {
        return;
    }

    const secondOperand = Number(currentInput);
    const previousExpression =`${formatResult(firstOperand)} ${operator} ${currentInput} =`;

    const result = calculate(firstOperand,secondOperand,operator);

    if (result === null) {

        showError("Cannot divide by zero");
        return;
    }

    if (!Number.isFinite(result)) {

        showError("Error");
        return;
    }

    currentInput = formatResult(result);
    expression.textContent = previousExpression;
    renderDisplay();
    firstOperand = null;
    operator = null;
    waitingForSecondOperand = false;
    justCalculated = true;
    percentApplied = false;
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

// Percentage convention:
// 50 % = 0.5

function inputPercentage() {

    if (waitingForSecondOperand ||justCalculated ||currentInput === "Error" ||currentInput === "Cannot divide by zero") {
        return;
    }

    const result = Number(currentInput) / 100;
    currentInput = formatResult(result);
    percentApplied = true;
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
   17. INITIALIZATION
========================================= */

updateDisplay();