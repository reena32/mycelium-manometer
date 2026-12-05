import './styles/main.css';
import { Game } from './core/Game.js';

const game = new Game(document.querySelector('#stage'));
if (import.meta.env.DEV && new URLSearchParams(location.search).get('level') === '2') {
  game.levels.load(2,'LEVEL_BRIEFING');
}
game.loop.start();
if (import.meta.hot) import.meta.hot.dispose(() => game.destroy());
