import React from 'react';
import './jyotish.css';

const WHATSAPP = 'https://wa.me/918625815099?text=Namaste%20Ruchi%20ji%2C%20I%20would%20like%20a%20consultation.';

// Floating button on every page: opens a WhatsApp chat for a consultation.
export default function LiveJyotish() {
  return (
    <a className="lj-button" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="Live Jyotish, chat with Ruchi ji on WhatsApp">
      <span className="lj-photo"><b style={{ backgroundImage: 'url(/Ruchi_Bhardwaj.jpg)' }} /><i /></span>
      <span className="lj-text"><strong>Live Jyotish</strong><span>Chat on WhatsApp</span></span>
    </a>
  );
}
