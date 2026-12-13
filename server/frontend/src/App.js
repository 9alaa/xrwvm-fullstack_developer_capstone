import React, {useEffect, useState} from "react";
import {Routes, Route, Link, useNavigate, useParams, useSearchParams} from "react-router-dom";
import Register from "./components/Register/Register";
import "./directory.css";

async function api(path, body) {
  const token = document.cookie.split("; ").find(x=>x.startsWith("csrftoken="));
  const options = body ? {method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":token?.slice(10)||""},body:JSON.stringify(body)} : {};
  const res = await fetch("/djangoapp/"+path, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function Login() {
  const [msg,setMsg] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api("login",Object.fromEntries(new FormData(e.currentTarget)));
      if(data.status!=="Authenticated") return setMsg("Check your username and password.");
      sessionStorage.setItem("username",data.userName);
      window.location.assign("/dealers");
    } catch {setMsg("Login unavailable.");}
  }
  return <form className="panel" onSubmit={submit}><h1>Log in</h1>
    <label>Username<input name="userName" autoComplete="username" required/></label>
    <label>Password<input type="password" name="password" autoComplete="current-password" required/></label>
    <button>Login</button><p role="alert">{msg}</p></form>;
}

function Directory({items,user}) {
  const [params,setParams]=useSearchParams();
  const state=params.get("state")||"";
  const shown=items.filter(d=>!state||d.state===state);
  const states=[...new Set(items.map(d=>d.state))].sort();
  return <><section className="top"><div><small>DEALER DIRECTORY</small><h1>Find a dealership</h1>
    <p>{shown.length} of {items.length} dealerships · United States</p></div>
    <label>Filter by State<select value={state} onChange={e=>setParams(e.target.value?{state:e.target.value}:{})}>
      <option value="">All states</option>{states.map(s=><option key={s}>{s}</option>)}</select></label></section>
    <div className="table"><table><thead><tr><th>ID</th><th>Dealer name</th><th>City</th><th>State</th><th>Address</th>{user&&<th>Review Dealer</th>}</tr></thead>
    <tbody>{shown.map(d=><tr key={d.id}><td>{d.id}</td><td><Link to={"/dealer/"+d.id}>{d.full_name}</Link></td>
      <td>{d.city}</td><td>{d.state}</td><td>{d.address}, {d.zip}</td>
      {user&&<td><Link className="action" to={"/postreview/"+d.id}>Post Review</Link></td>}</tr>)}</tbody></table></div></>;
}

function Dealer({user,form=false}) {
  const {id}=useParams();
  const nav=useNavigate();
  const [info,setInfo]=useState(null);
  const [cars,setCars]=useState([]);
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    api("dealer/"+id).then(setInfo).catch(e=>setMsg(e.message));
    if(form) api("get_cars").then(d=>setCars(d.CarModels)).catch(e=>setMsg(e.message));
  },[id,form]);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("add_review/"+id,Object.fromEntries(new FormData(e.currentTarget)));
      nav("/dealer/"+id);
    } catch(err){setMsg(err.message);setBusy(false);}
  }
  if(!info) return <p>{msg||"Loading dealership…"}</p>;
  const d=info.dealer;
  return <><Link to="/dealers">← All dealerships</Link>
    <section className="top"><div><small>DEALER #{id}</small><h1>{d.full_name}</h1>
      <p>{d.address}, {d.city}, {d.state} {d.zip}</p></div>
      {user&&!form&&<Link className="action" to={"/postreview/"+id}>Post Review</Link>}</section>
    {form ? (user?<form className="panel" onSubmit={save}><h2>Post Review</h2><p>Review by {user}</p>
      <label>Review<textarea name="review" maxLength="1500" required rows="3"/></label>
      <label>Car make, model and year<select name="car" required defaultValue=""><option disabled value="">Select a car</option>
      {cars.map(c=><option key={c.id} value={c.id}>{c.CarMake} {c.CarModel} · {c.year}</option>)}</select></label>
      <label>Purchase date<input type="date" name="date" required/></label>
      <button disabled={busy}>Submit Review</button><span role="alert">{msg}</span></form>:<Link to="/login">Log in to review</Link>)
      :<><h2>Reviews ({info.reviews.length})</h2>{info.reviews.map(r=><article key={r.id}>
        <strong>{r.name}</strong><b>{r.sentiment}</b><p>{r.review}</p>
        <div>{r.car_year} {r.car_make} {r.car_model} · {r.purchase?"Purchased "+r.purchase_date:"No purchase"}</div></article>)}</>}
  </>;
}

export default function App(){
  const [data,setData]=useState(null);
  const [error,setError]=useState("");
  useEffect(()=>{api("get_dealers").then(setData).catch(e=>setError(e.message));},[]);
  const user=data?.userName;
  async function logout(){await api("logout",{});sessionStorage.removeItem("username");window.location.assign("/");}
  const directory=data?<Directory user={user} items={data.dealers}/>:<p>{error||"Loading…"}</p>;
  return <><header><nav><Link className="brand" to="/">Best Cars</Link><Link to="/dealers">Dealerships</Link>
    <a href="/about">About Us</a><a href="/contact">Contact Us</a><span style={{flex:1}}/>
    {user?<><strong>{user}</strong><button onClick={logout}>Logout</button></>:<><Link to="/login">Login</Link><Link className="action" to="/register">Sign Up</Link></>}</nav></header>
    <main><Routes><Route path="/" element={directory}/><Route path="/dealers" element={directory}/>
    <Route path="/register" element={<Register/>}/><Route path="/login" element={<Login/>}/>
    <Route path="/dealer/:id" element={<Dealer key="details" user={user}/>}/>
    <Route path="/postreview/:id" element={<Dealer key="form" form user={user}/>}/></Routes></main></>;
}
