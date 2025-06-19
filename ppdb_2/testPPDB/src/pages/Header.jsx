import React, { useEffect, useState } from 'react';
import kalogo from './../assets/favicon.ico'
import profile from './../assets/person-symbolic.svg'
import logoutIcon from './../assets/logout.svg'
import axios from "axios";  // Import axios
import {Link, useNavigate, useLocation} from 'react-router-dom';
import './../Header.css';
// At the top of the file
let cachedName = '';
const getCachedName = () => localStorage.getItem('cachedName');
const setCachedName = (val) => localStorage.setItem('cachedName', val);
const clearCachedName = () => localStorage.removeItem('cachedName');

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

const Header = ({show=true, hideSpacer=false}) => {
    const [showLogoutMenu, setShowLogoutMenu] = React.useState(false);
const [name, setName] = useState(getCachedName() || '');


  const navigate = useNavigate();
  const location = useLocation();
  const getCookieValue = (cookieName) => {
    return document.cookie.split('; ')
      .find(row => row.startsWith(`${cookieName}=`))
      ?.split('=')[1];
  };
    const checkLoggedIn = async () => {
  const session_id = getCookieValue('session_id');
  if (!session_id) return false;

  const cached = getCachedName();
  if (cached) {
    setName(cached); // Optimistically show cached name
  }

  try {
    const response = await axios.post("/api/isloggedin", { session_id });

    if (response.status === 200) {
      const username = response.data.message;
      if (username !== cached) {
        setCachedName(username); // Update cache if needed
        setName(username);
      }
      return true;
    }

    clearCachedName(); // In case of a bad session
    return false;
  } catch (err) {
    console.error("Login check failed:", err);
    clearCachedName(); // Invalidate cache if error
    return false;
  }
};
    const handleCancel = () => {
        setShowLogoutMenu(false);
    };
    const handleLogout = () => {
  clearCachedName(); // Clear it on logout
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
    if (firstPart === 'confirm') {

    } else if (!noredir && !loggedin) {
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
            {!hideSpacer && <Spacer height="250px" />}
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
          <Link to="#" onClick={() => setShowLogoutMenu(true)}>
            <img src={logoutIcon} className="logoutIcon" alt="logout" />
          </Link>
            {showLogoutMenu && (
              <div className="popup">
                  <p>are you sure you want to log out?</p>
                  <p><button onClick={handleLogout} style={{backgroundColor: "red"}}>logout</button> <button onClick={handleCancel}  style={{backgroundColor: '#0324a9'}}>cancel</button></p>
              </div>
          )}
      </nav>
    </header>
    {!hideSpacer && <Spacer height="250px" />}

    </div>
  );
};

export default Header;
