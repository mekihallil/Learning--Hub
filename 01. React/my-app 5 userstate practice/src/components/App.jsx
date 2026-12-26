import { useState } from "react"

function App(){
  setInterval(updateTime) 

  let time = new Date().toLocaleTimeString()
  const [Time, getTime] = useState(time)

  function updateTime(){
    const newTime = new Date().toLocaleTimeString()
    getTime(newTime)
  }

  return<div>
    <h1>{Time}</h1>
    <button onClick={updateTime}>get</button>
  </div>
}
export default App