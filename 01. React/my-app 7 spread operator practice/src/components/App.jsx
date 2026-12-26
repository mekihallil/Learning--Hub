import { useState } from "react";
import Input from "./input";
import ToDo from "./itemDo";

function App() {
  const [click, setClick] = useState([]);

    function handleClick(doing) {
    setClick((prev) => [...prev, doing]);
    
  }
  function deleteItem(id) {
    setClick((prev) => {
      return prev.filter((item, index) => {
        return index !== id;
      });
    });
  }
  return (
    <div className="container">
      <div className="heading">
        <h1>To-Do List</h1>
      </div>
      {/* a  */}
      <Input 
        handleClick={handleClick}
        />
      
      <ul>
        {click.map((item, index) => (
          <ToDo key={index} id={index} text={item} onChecked={deleteItem} />
        ))}
      </ul>
    </div>
  );
}

export default App;
