import React from 'react';
import './Button.css';

const Button = ({ children, variant = 'primary', onClick, className = '', type = 'button', disabled = false }) => {
  const baseClass = `btn btn-${variant} ${className}`;
  return (
    <button type={type} className={baseClass} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
};

export default Button;
