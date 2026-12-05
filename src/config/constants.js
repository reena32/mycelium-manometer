export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
export const Mode = Object.freeze(Object.fromEntries(
  ['MENU', 'LEVEL_BRIEFING', 'STABILIZING', 'PLAYING', 'PAUSED', 'LEVEL_COMPLETE', 'GAME_OVER', 'VICTORY'].map(key => [key, key])
));
export const colors = {
  background: '#070D14', forest: '#102820', cyan: '#39E6D0', purple: '#9265E8',
  green: '#68F59B', amber: '#FFB547', red: '#FF4757', text: '#E4F5F2'
};
