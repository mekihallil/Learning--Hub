// introduction to type guards
function converNumberToString(number) {
  if (typeof number !== "number") {
    console.log("Input a valid number");
  }
  return number.toString();
}
