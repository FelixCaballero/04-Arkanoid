const canvas = document.getElementById( 'game' );
const ctx = canvas.getContext( '2d' );

const BLOCK_COLS = 25;
const BLOCK_ROWS = 7;
const BLOCK_WIDTH = 32;
const BLOCK_HEIGHT = 16;
const BLOCK_TOP_OFFSET = 40;
const BLOCK_COLORS = [ 'gray', 'red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green' ];

function createBlocks() {
  const blocks = [];
  for ( let row = 0; row < BLOCK_ROWS; row++ ) {
    const color = BLOCK_COLORS[ row ];
    for ( let col = 0; col < BLOCK_COLS; col++ ) {
      blocks.push( {
        x: col * BLOCK_WIDTH,
        y: BLOCK_TOP_OFFSET + row * BLOCK_HEIGHT,
        color,
        alive: true,
      } );
    }
  }
  return blocks;
}

const HIGHSCORES_KEY = 'arkanoid:highscores:v1';

function loadHighScores() {
  try {
    const raw = localStorage.getItem( HIGHSCORES_KEY );
    return raw ? JSON.parse( raw ) : [];
  } catch ( e ) {
    return [];
  }
}

function saveHighScores( highScores ) {
  try {
    localStorage.setItem( HIGHSCORES_KEY, JSON.stringify( highScores ) );
  } catch ( e ) {
    // localStorage no disponible: el Top 5 queda solo en memoria para esta sesion
  }
}

function addHighScore( score ) {
  const entry = { score, date: new Date().toISOString().slice( 0, 10 ) };
  state.highScores.push( entry );
  state.highScores.sort( ( a, b ) => b.score - a.score );
  state.highScores = state.highScores.slice( 0, 5 );
  saveHighScores( state.highScores );
}

const state = {
  screen: 'start',
  score: 0,
  lives: 3,
  paddle: { x: 320, y: 570, width: 162, height: 14 },
  ball: { x: 400, y: 556, vx: 3, vy: -3, size: 16 },
  blocks: createBlocks(),
  explosions: [],
  highScores: loadHighScores(),
};

const PADDLE_SPEED = 6;
const BALL_SPEED = 4.5;

const POINTS_PER_BLOCK = 10;

const bounceSound = new Audio( 'assets/sounds/ball-bounce.mp3' );
const breakSound = new Audio( 'assets/sounds/break-sound.mp3' );

function playBounceSound() {
  bounceSound.currentTime = 0;
  bounceSound.play();
}

function playBreakSound() {
  breakSound.currentTime = 0;
  breakSound.play();
}

function setRandomBallVelocity( ball ) {
  const angleDeg = -150 + Math.random() * 120; // entre -150° y -30°: siempre hacia arriba
  const angle = angleDeg * Math.PI / 180;
  ball.vx = BALL_SPEED * Math.cos( angle );
  ball.vy = BALL_SPEED * Math.sin( angle );
}

const keys = {};
window.addEventListener( 'keydown', ( e ) => {
  keys[ e.code ] = true;
  if ( state.screen === 'start' ) {
    startGame();
  }
} );
window.addEventListener( 'keyup', ( e ) => { keys[ e.code ] = false; } );

function startGame() {
  state.score = 0;
  state.lives = 3;
  state.blocks = createBlocks();
  state.explosions = [];
  state.paddle.x = 320;
  state.ball.x = 400;
  state.ball.y = 556;
  setRandomBallVelocity( state.ball );
  state.screen = 'playing';
}

function updatePaddle() {
  let dx = 0;
  if ( keys[ 'ArrowLeft' ] || keys[ 'KeyA' ] ) dx -= PADDLE_SPEED;
  if ( keys[ 'ArrowRight' ] || keys[ 'KeyD' ] ) dx += PADDLE_SPEED;

  state.paddle.x += dx;
  state.paddle.x = Math.max( 0, Math.min( canvas.width - state.paddle.width, state.paddle.x ) );
}

function updateBall() {
  const ball = state.ball;
  ball.x += ball.vx;
  ball.y += ball.vy;

  if ( ball.x <= 0 ) {
    ball.x = 0;
    ball.vx *= -1;
    playBounceSound();
  } else if ( ball.x + ball.size >= canvas.width ) {
    ball.x = canvas.width - ball.size;
    ball.vx *= -1;
    playBounceSound();
  }

  if ( ball.y <= 0 ) {
    ball.y = 0;
    ball.vy *= -1;
    playBounceSound();
  }

  checkPaddleCollision();
}

function checkPaddleCollision() {
  const ball = state.ball;
  const paddle = state.paddle;

  const ballBottom = ball.y + ball.size;
  const ballRight = ball.x + ball.size;
  const paddleBottom = paddle.y + paddle.height;
  const paddleRight = paddle.x + paddle.width;

  const overlaps = ballBottom >= paddle.y && ball.y <= paddleBottom &&
    ballRight >= paddle.x && ball.x <= paddleRight;

  if ( ball.vy > 0 && overlaps ) {
    const hitPos = ( ball.x + ball.size / 2 - paddle.x ) / paddle.width; // 0 (izquierda) .. 1 (derecha)
    const angleDeg = -150 + hitPos * 120; // -150° (arriba-izq) .. -30° (arriba-der)
    const angle = angleDeg * Math.PI / 180;

    ball.vx = BALL_SPEED * Math.cos( angle );
    ball.vy = BALL_SPEED * Math.sin( angle );
    ball.y = paddle.y - ball.size;

    playBounceSound();
  }
}

function resetBallAndPaddle() {
  state.paddle.x = 320;
  state.ball.x = 400;
  state.ball.y = 556;
  setRandomBallVelocity( state.ball );
}

function checkBallLost() {
  if ( state.ball.y > canvas.height ) {
    state.lives -= 1;
    resetBallAndPaddle();
  }
}

function checkBlockCollisions() {
  const ball = state.ball;

  for ( const block of state.blocks ) {
    if ( !block.alive ) continue;

    const ballRight = ball.x + ball.size;
    const ballBottom = ball.y + ball.size;
    const blockRight = block.x + BLOCK_WIDTH;
    const blockBottom = block.y + BLOCK_HEIGHT;

    const overlaps = ball.x < blockRight && ballRight > block.x &&
      ball.y < blockBottom && ballBottom > block.y;
    if ( !overlaps ) continue;

    block.alive = false;
    state.score += POINTS_PER_BLOCK;
    state.explosions.push( { x: block.x, y: block.y, color: block.color, startTime: performance.now() } );
    playBreakSound();

    const overlapLeft = ballRight - block.x;
    const overlapRight = blockRight - ball.x;
    const overlapTop = ballBottom - block.y;
    const overlapBottom = blockBottom - ball.y;
    const minOverlapX = Math.min( overlapLeft, overlapRight );
    const minOverlapY = Math.min( overlapTop, overlapBottom );

    if ( minOverlapX < minOverlapY ) {
      ball.vx *= -1;
    } else {
      ball.vy *= -1;
    }

    break; // un bloque por frame alcanza para evitar dobles colisiones
  }
}

function cleanupExplosions() {
  const now = performance.now();
  state.explosions = state.explosions.filter( ( e ) => now - e.startTime < EXPLOSION_DURATION );
}

function endGame() {
  addHighScore( state.score );
  state.screen = 'start';
  state.score = 0;
  state.lives = 3;
  state.blocks = createBlocks();
  state.explosions = [];
  state.paddle.x = 320;
  state.ball.x = 400;
  state.ball.y = 556;
}

function checkGameOver() {
  if ( state.lives <= 0 || state.blocks.every( ( b ) => !b.alive ) ) {
    endGame();
  }
}

function update() {
  if ( state.screen !== 'playing' ) return;

  updatePaddle();
  updateBall();
  checkBallLost();
  checkBlockCollisions();
  cleanupExplosions();
  checkGameOver();
}

function drawBlocks() {
  for ( const block of state.blocks ) {
    if ( !block.alive ) continue;
    drawSprite( ctx, `block_${ block.color }`, block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT );
  }
}

function drawExplosions() {
  const now = performance.now();
  for ( const explosion of state.explosions ) {
    const frames = EXPLOSION_FRAMES[ explosion.color ];
    const elapsed = now - explosion.startTime;
    const frameIndex = Math.min( frames.length - 1, Math.floor( elapsed / ( EXPLOSION_DURATION / frames.length ) ) );
    drawFrame( ctx, frames[ frameIndex ], explosion.x, explosion.y, BLOCK_WIDTH, BLOCK_HEIGHT );
  }
}

const LIFE_ICON_SIZE = 16;
const LIFE_ICON_GAP = 4;

function drawLives() {
  for ( let i = 0; i < state.lives; i++ ) {
    const x = 350 + i * ( LIFE_ICON_SIZE + LIFE_ICON_GAP );
    drawSprite( ctx, 'ball', x, 10, LIFE_ICON_SIZE, LIFE_ICON_SIZE );
  }
}

function drawHUD() {
  const topScore = state.highScores.length > 0 ? state.highScores[ 0 ].score : 0;

  ctx.fillStyle = '#fff';
  ctx.font = '16px monospace';
  ctx.textBaseline = 'top';
  ctx.fillText( `Puntaje: ${ state.score }`, 10, 10 );
  drawLives();
  ctx.fillText( `High Score: ${ topScore }`, 600, 10 );
}

function drawStartScreen() {
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '32px monospace';
  ctx.fillText( 'ARKANOID', canvas.width / 2, 120 );

  ctx.font = '20px monospace';
  ctx.fillText( 'Top 5', canvas.width / 2, 180 );

  ctx.font = '16px monospace';
  if ( state.highScores.length === 0 ) {
    ctx.fillText( 'Sin puntajes todavia', canvas.width / 2, 220 );
  } else {
    state.highScores.slice( 0, 5 ).forEach( ( entry, i ) => {
      ctx.fillText( `${ i + 1 }. ${ entry.score } - ${ entry.date }`, canvas.width / 2, 220 + i * 24 );
    } );
  }

  ctx.font = '18px monospace';
  ctx.fillText( 'Presiona una tecla para empezar', canvas.width / 2, 420 );

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

function draw() {
  ctx.clearRect( 0, 0, canvas.width, canvas.height );

  if ( state.screen === 'start' ) {
    drawStartScreen();
    return;
  }

  drawBlocks();
  drawExplosions();
  drawSprite( ctx, 'paddle', state.paddle.x, state.paddle.y, state.paddle.width, state.paddle.height );
  drawSprite( ctx, 'ball', state.ball.x, state.ball.y, state.ball.size, state.ball.size );
  drawHUD();
}

function loop() {
  update();
  draw();
  requestAnimationFrame( loop );
}

loadSpritesheet( () => {
  requestAnimationFrame( loop );
} );
