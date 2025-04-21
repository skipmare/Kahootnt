import React from 'react';
import './pages/lognup.css';

const AnimatedBackground = ({ children }) => {
    return (
        <div className="background-wrapper">
            <div className="area">
                <ul className="circles">
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                    <li></li>
                </ul>
            </div>
            <div className="content-container">
                {children}
            </div>
        </div>
    );
};

export default AnimatedBackground;