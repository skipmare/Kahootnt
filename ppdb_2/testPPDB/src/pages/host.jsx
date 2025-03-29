import React, { useState, useEffect } from "react";
import { QRCode } from 'react-qrcode';
import { useParams } from 'react-router-dom';
import axios from "axios";
import Header from './Header.jsx';

export default function Host() {
  const { code } = useParams();
  const url = `http://team9.ua-ppdb.me/join/${code}`;
  const [username, setUsername] = useState("User");

  const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };

  useEffect(() => {
    const fetchUsername = async () => {
      const session_id = getCookieValue("session_id");
      if (!session_id) return;

      try {
        const response = await axios.get(
          `http://localhost:5000/api/get_username?session_id=${session_id}`
        );
        setUsername(response.data.username);
      } catch (error) {
        console.error("Error fetching username:", error);
      }
    };

    fetchUsername();
  }, []);

  return (
    <div>
      <Header />
      <h1>Welcome to {username}'s quiz!</h1>
      <p>scan this or enter with the code below!</p>      
      <QRCode value={url} size={256} />
      <p id="code">{code}</p>
      <button>start quiz</button>
    </div>
  );
}
