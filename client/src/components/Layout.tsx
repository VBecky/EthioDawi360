import {Link,NavLink,useNavigate} from 'react-router-dom';
import {Compass,Map,Heart,UserCircle,LogIn,Menu,Search,ChevronDown,Bell} from 'lucide-react';
import {useState} from 'react';

export default function Layout({children}:{children:React.ReactNode}){
  const nav=useNavigate(); const token=localStorage.getItem('ethio_token'); const [open,setOpen]=useState(false);
  return <div className="app-shell">
    <header className="nav"><div className="container nav-inner">
      <Link to="/" className="logo"><span className="logo-mark">✦</span><span>Ethio<span>Dawi360</span></span></Link>
      <nav className="navlinks">
        {['Explore','Destinations','Map','Trips','Services'].map((x,i)=><NavLink key={x} to={i===0?'/explore':i===1?'/explore':i===2?'/map':i===3?'/trips':'/services'}>{x}</NavLink>)}
      </nav>
      <div className="nav-actions">
        <button className="icon-btn desktop-only" aria-label="Search" onClick={()=>nav('/explore')}><Search size={18}/></button>
        {token?<><button className="icon-btn" onClick={()=>nav('/notifications')} title="Notifications"><Bell size={18}/></button><button className="profile-chip" onClick={()=>nav('/dashboard')}><span className="avatar">B</span><span className="desktop-only">My account</span><ChevronDown size={15}/></button></>:<button className="btn primary nav-login" onClick={()=>nav('/login')}><LogIn size={17}/> Sign in</button>}
        <button className="icon-btn mobile-only" onClick={()=>setOpen(!open)}><Menu/></button>
      </div>
    </div>{open&&<div className="mobile-menu"><NavLink to="/explore" onClick={()=>setOpen(false)}>Explore</NavLink><NavLink to="/map" onClick={()=>setOpen(false)}>Map</NavLink><NavLink to="/trips" onClick={()=>setOpen(false)}>Trips</NavLink><NavLink to="/services" onClick={()=>setOpen(false)}>Services</NavLink><NavLink to="/dashboard" onClick={()=>setOpen(false)}>My account</NavLink></div>}</header>
    {children}
    <nav className="mobile-nav"><Link to="/"><Compass size={19}/><span>Home</span></Link><Link to="/explore"><Search size={19}/><span>Explore</span></Link><Link to="/map"><Map size={19}/><span>Map</span></Link><Link to="/trips"><Heart size={19}/><span>Trips</span></Link><Link to={token?'/dashboard':'/login'}><UserCircle size={19}/><span>Account</span></Link></nav>
  </div>
}
