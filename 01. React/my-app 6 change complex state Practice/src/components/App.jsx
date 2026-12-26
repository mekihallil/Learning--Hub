import { useState } from "react";

function App() {
  const [contact, setContact] = useState({
    fName: "",
    lName: "",
    email: "",
  });

  function changeUpdate(event) {
    const { name, value } = event.target;
    setContact((preValue) => {
      return { ...preValue, [name]: value };

      if (name === "fName") {
        return {
          fName: value,
          lName: preValue.lName,
          email: preValue.email,
        };
      } else if (name === "lName") {
        return {
          fName: preValue.fName,
          lName: value,
          email: preValue.email,
        };
      } else if (name === "email") {
        return {
          fName: preValue.fName,
          lName: preValue.lName,
          email: value,
        };
      }
    });
  }

  return (
    <div className="container">
      <h1>
        Hello {contact.fName} {contact.lName}
      </h1>
      <p>{contact.email}</p>
      <form>
        <input
          name="fName"
          value={contact.fName}
          onChange={changeUpdate}
          placeholder="First Name"
        />
        <input
          name="lName"
          value={contact.lName}
          onChange={changeUpdate}
          placeholder="Last Name"
        />
        <input
          name="email"
          value={contact.email}
          onChange={changeUpdate}
          placeholder="Email"
        />
        <button>Submit</button>
      </form>
    </div>
  );
}

export default App;
