import React, { useEffect, useState } from 'react';
import kalogo from './../assets/favicon.ico'
import profile from './../assets/person-symbolic.svg'
import axios from "axios";  // Import axios
import {Link, useNavigate, useLocation} from 'react-router-dom';
import './../Header.css';

const Spacer = ({ height = '20px' }) => (
  <div
    style={{
      visibility: 'hidden',
      height,
      width: '100%',
      top: 0,
    right: 0,
    left: 0,
    zIndex:10
    }}
  />
);

const Header = ({show=true}) => {
    const [showLogoutMenu, setShowLogoutMenu] = React.useState(false);
  const [name, setName] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const getCookieValue = (cookieName) => {
    return document.cookie.split('; ')
      .find(row => row.startsWith(`${cookieName}=`))
      ?.split('=')[1];
  };
    const checkLoggedIn=async()=>{
        const session_id=getCookieValue('session_id');
        if(!session_id){
            return false;
        }
        const userData = { session_id }
        try {
            const response = await axios.post("/api/isloggedin", userData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });
            if (response.status === 200) {
              console.log(`Hello ${response.data.message}`);
              setName(response.data.message);

              return true
            } else if (response.status === 404) {
              console.log(response.data.message);
              return false
            }
        } catch (error) {
            console.error("Error logging in:", error);
            return false
        }
    };
    const handleCancel = () => {
        setShowLogoutMenu(false);
    };
    const handleLogout = () => {
        document.cookie = 'session_id=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/';
        navigate('/login');
    }
  useEffect(() => {
      async function wrapit() {
    const currentPath = location.pathname;
    const thing = currentPath.slice(currentPath.search("/")+1)
    let thelink ="";
    if(thing.search("/") > -1){
        thelink = thing.slice(thing.search("/")+1)
    }
    console.log(thelink)
    const pathParts = currentPath.split('/');
    const firstPart = currentPath.split('/')[1];
    const secondPart = thelink;
    const noredir = firstPart === 'login' || firstPart === 'signup'|| firstPart === 'confirm';
    const loggedin=await checkLoggedIn();
    if (!noredir && !loggedin) {
      const redirectTo = `/login${currentPath}`;
      navigate(redirectTo, { replace: true });
    }
    else if (noredir && loggedin){
      const redirectTo = `/${secondPart}`;
      navigate(redirectTo, { replace: true });
    }
}
    wrapit();
  }, [location]);

    if(!show){
        return (<p> </p>);
    }
    if (location.pathname.split('/')[1] === 'login' || location.pathname.split('/')[1] === 'signup'){
      return (
          <div>
            <header>
              <div id="logo">
                  <img src={kalogo} className="logo" alt="Our logo" />
              </div>
              <nav>
                <ul>
                    <img src={profile} className="icon" alt="profile" />
                </ul>
              </nav>
            </header>
            <Spacer height="250px" />
          </div>
          )
  }
  return (
  <div>
    <header>
      <div id="logo">
        <Link to="/home">
          <img src={kalogo} className="logo" alt="Our logo" />
        </Link>
      </div>
      <nav>
          <Link to="/profile" className="profile-link">
            <p>{name}</p>
            <img src={profile} className="icon" alt="profile" />
          </Link>
          <button onClick={()=>{setShowLogoutMenu(true)}}>log out</button>
            {showLogoutMenu && (
              <div className="popup">
                  <p>are you sure you want to log out?</p>
                  <p><button onClick={handleLogout} style={{backgroundColor: "red"}}>logout</button> <button onClick={handleCancel}  style={{backgroundColor: '#0324a9'}}>cancel</button></p>
              </div>
          )}
      </nav>
    </header>
    <Spacer height="250px" />

    </div>
  );
};

export default Header;
