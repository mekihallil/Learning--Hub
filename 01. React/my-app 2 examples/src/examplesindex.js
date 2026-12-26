var number = [2,45,56,7,65,80];

// method 1

function double(x){
  return x*2;
}
const numberWithDouble= number.map(double)
console.log(numberWithDouble)

// method 2

const numberWithDouble1= number.map(function (x){
  return x*2;
})
console.log(numberWithDouble)

// other Example

var newNumber = [];

number.forEach( (x)=> {
  newNumber.push(x*3)
})
console.log(newNumber);


const newNumber= number.filter((num)=>{
  return num > 10
})
console.log(newNumber)

var newNumber = []
number.forEach((num)=>{
  if(num >10){
    newNumber.push(num)
  }
})

console.log(newNumber)


var newNumber =0
number.forEach((currentNumber)=>{
  return newNumber += currentNumber
})
console.log(newNumber)


const newNumber =number.reduce((accumulator, currentNumber)=>{
  console.log("accumulator: "+ accumulator);
  console.log("currentNumber: "+ currentNumber);
  return accumulator +=currentNumber
})

console.log(newNumber)


const newNumber =number.find((num)=>{
  return num < 10
})
console.log(newNumber)


const newNumber =number.findIndex((num)=>{
  return num < 10
})
console.log(newNumber)

var paraString=["Two hands pressed together. Is currently very introverted, saying a prayer, or hoping for enlightenment. Is also used as a “high five” or to say thank you This is funny! A smiley face, rolling on the floor, laughing. The face is laughing boundlessly. The emoji version of “rofl“. Stands for „rolling on the floor, laughing“like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples like peoples ."]

const newString =paraString.map((para)=>{
  return para.substring(0,100)
  
})

console.log(newString)

