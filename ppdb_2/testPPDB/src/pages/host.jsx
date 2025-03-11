import React from 'react';
import { QRCode } from 'react-qrcode';
import { useParams } from 'react-router-dom';
import Header from './Header.jsx';

export default function Host() {
  const { code } = useParams();
  const url = `http://team9.ua-ppdb.me/join/${code}`;

  return (
    <div>
      <Header />
      <h1>Welcome to [user]'s quiz!</h1>
      <p>scan this or enter with the code below!</p>      
      <QRCode value={url} size={256} />
      <p id="code">{code}</p>
      <button>start quiz</button>
    </div>
  );
}
