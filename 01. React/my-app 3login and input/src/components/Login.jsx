import React from "react";
import Input from "./Input";

function Login() {
  const type = "fuad"
  return (
    <form className="form">
      <Input sebah={type} placeholder="Username"/>
      <Input type="password" placeholder="Password" />
      <button type="submit">Login</button>
    </form>
  );
}

export default Login;
