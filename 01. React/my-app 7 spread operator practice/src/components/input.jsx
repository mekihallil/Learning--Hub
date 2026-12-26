import { useState } from "react";

function Input(props){
    const [doing, setDoing] = useState("");

  function handleChange(event) {
    setDoing(event.target.value);
  }
  
  return (
    <div className="form">
        <input value={doing} onChange={handleChange} type="text" />
        <button onClick={()=>{
          props.handleClick(doing)
          setDoing("");
        }}>
          <span>Add</span>
        </button>
      </div>
  )
}
export default Input