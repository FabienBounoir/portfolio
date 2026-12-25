import './accueil.js';
import './liens.css';

const bouton = document.querySelector('#partager'), dire = document.querySelector('#copie');
const url = document.querySelector('link[rel=canonical]').href;

/** Le partage du téléphone s'il existe, sinon le lien est copié. */
bouton.onclick = async () => {
  if (navigator.share) return navigator.share({ title: 'Fabien Bounoir', url }).catch(() => { /* partage annulé */ });
  try { await navigator.clipboard.writeText(url); dire.textContent = 'Lien copié.'; } catch { dire.textContent = url; }
};
