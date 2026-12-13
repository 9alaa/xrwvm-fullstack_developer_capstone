import React, {useState} from "react";

export default function Register() {
  const [error,setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/djangoapp/register", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) return setError(result.error);
      sessionStorage.setItem("username",result.userName);
      window.location.assign("/");
    } catch { setError("Registration unavailable. Please try again."); }
  }
  return <main style={{maxWidth:440,margin:"3rem auto",padding:24}}>
    <a href="/">Dealerships</a><h1>Sign Up</h1>
    <form onSubmit={submit} style={{display:"grid",gap:16}}>
      <label>Username <input type="text" name="userName" autoComplete="username" required /></label>
      <label>First Name <input type="text" name="firstName" required /></label>
      <label>Last Name <input type="text" name="lastName" required /></label>
      <label>Email <input type="email" name="email" required /></label>
      <label>Password <input type="password" name="password" minLength={8} autoComplete="new-password" required /></label>
      <button type="submit">Register</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </main>;
}
