import React from 'react';
import {Link, useParams} from 'react-router-dom';
import Header from './Header.jsx';

export default function Join() {
    const { code } = useParams();
    return (
        <div>
            <Header />
            <h1>You've joined quiz "{code}"!</h1>
            <Link to="/home"><button>leave</button></Link>
        </div>
    );
}
