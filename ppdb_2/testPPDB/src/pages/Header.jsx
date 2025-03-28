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
      width: '100%'
    }}
  />
);

const Header = () => {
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
            const response = await axios.post("http://localhost:5000/api/isloggedin", userData, {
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
    const noredir = firstPart === 'login' || firstPart === 'signup';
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
  return (
  <div>
    <header>
      <div id="logo">
        <Link to="/home">
          <img src={kalogo} className="logo" alt="Our logo" />
        </Link>
      </div>
      <nav>
        <ul>
          <Link to="/profile">
            <img src={profile} className="icon" alt="profile" />
            <p>{name}</p>
          </Link>
        </ul>
      </nav>
    </header>
    <Spacer height="150px" />

    </div>
  );
};

export default Header;
