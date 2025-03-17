import React from 'react';
import kalogo from './../assets/favicon.ico'
import profile from './../assets/person-symbolic.svg'
import { Link } from 'react-router-dom';
import './../Header.css';

const Header = () => {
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
          </Link>
        </ul>
      </nav>
    </header>
    <p id="blank">blah</p>
    <p id="blank">blah</p>
    <p id="blank">blah</p>
    </div>
  );
};

export default Header;
