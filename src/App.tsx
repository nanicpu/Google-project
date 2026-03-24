import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Gamepad2 } from 'lucide-react';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

const TRACKS = [
  {
    id: 1,
    title: "Neon Horizon",
    artist: "AI Synthwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/neon1/200/200?blur=2"
  },
  {
    id: 2,
    title: "Cybernetic Pulse",
    artist: "AI Darksynth",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/neon2/200/200?blur=2"
  },
  {
    id: 3,
    title: "Digital Dreams",
    artist: "AI Chillwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/neon3/200/200?blur=2"
  }
];

function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const snakeRef = useRef(INITIAL_SNAKE);
  const directionRef = useRef(INITIAL_DIRECTION);
  const lastProcessedDirectionRef = useRef(INITIAL_DIRECTION);
  const foodRef = useRef({ x: 5, y: 5 });
  const gameLoopRef = useRef<number>();
  const lastRenderTimeRef = useRef(0);
  const SNAKE_SPEED = 12;

  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      const onSnake = snakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    foodRef.current = newFood;
  }, []);

  const resetGame = useCallback(() => {
    snakeRef.current = INITIAL_SNAKE;
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    generateFood();
  }, [generateFood]);

  const update = useCallback(() => {
    if (gameOver || isPaused) return;

    const snake = [...snakeRef.current];
    const head = { ...snake[0] };
    const direction = directionRef.current;
    lastProcessedDirectionRef.current = direction;

    head.x += direction.x;
    head.y += direction.y;

    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      setGameOver(true);
      return;
    }

    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
      setGameOver(true);
      return;
    }

    snake.unshift(head);

    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      setScore(s => s + 10);
      generateFood();
    } else {
      snake.pop();
    }

    snakeRef.current = snake;
  }, [gameOver, isPaused, generateFood]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ec4899';
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(foodRef.current.x * CELL_SIZE + 2, foodRef.current.y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);

    ctx.shadowBlur = 10;
    ctx.shadowColor = '#06b6d4';
    snakeRef.current.forEach((segment, index) => {
      const cx = segment.x * CELL_SIZE + CELL_SIZE / 2;
      const cy = segment.y * CELL_SIZE + CELL_SIZE / 2;
      const radius = CELL_SIZE / 2 - 2;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      
      if (index === 0) {
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#fff';
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
        ctx.fillStyle = '#67e8f9';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#06b6d4';
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    });
    
    ctx.shadowBlur = 0;
  }, []);

  const loop = useCallback((currentTime: number) => {
    gameLoopRef.current = requestAnimationFrame(loop);
    const secondsSinceLastRender = (currentTime - lastRenderTimeRef.current) / 1000;
    if (secondsSinceLastRender < 1 / SNAKE_SPEED) return;

    lastRenderTimeRef.current = currentTime;

    update();
    
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) draw(ctx);
    }
  }, [update, draw]);

  useEffect(() => {
    generateFood();
    gameLoopRef.current = requestAnimationFrame(loop);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [generateFood, loop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOver) resetGame();
        else setIsPaused(p => !p);
        return;
      }

      if (gameOver || isPaused) return;

      const dir = lastProcessedDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
          if (dir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (dir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (dir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (dir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, isPaused, resetGame]);

  return (
    <div className="flex flex-col items-center w-full max-w-[450px]">
      <div className="flex justify-between w-full mb-4 px-2">
        <div 
          className="text-cyan-400 font-glitch text-4xl uppercase tracking-widest drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] glitch"
          data-text={`SCORE: ${score}`}
        >
          Score: {score}
        </div>
        <div className="text-fuchsia-400 font-glitch text-4xl uppercase tracking-widest drop-shadow-[0_0_10px_rgba(236,72,153,0.8)] glitch" data-text={isPaused && !gameOver ? 'PAUSED' : ''}>
          {isPaused && !gameOver ? 'PAUSED' : ''}
        </div>
      </div>
      
      <div className="relative p-1.5 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-fuchsia-500/30 backdrop-blur-sm border border-gray-700/50 shadow-[0_0_40px_rgba(0,0,0,0.8)]">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="block rounded-xl bg-gray-950 shadow-[inset_0_0_30px_rgba(0,0,0,1)]"
        />
        
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-xl backdrop-blur-sm z-20">
            <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-fuchsia-500 mb-2 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">
              GAME OVER
            </h2>
            <p className="text-gray-300 mb-8 font-mono text-lg">Final Score: <span className="text-cyan-400 font-bold">{score}</span></p>
            <button 
              onClick={resetGame}
              className="px-8 py-3 bg-gray-900 border-2 border-cyan-400 text-cyan-400 font-bold rounded-full hover:bg-cyan-400 hover:text-gray-950 transition-all shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:shadow-[0_0_25px_rgba(34,211,238,0.8)] tracking-wider"
            >
              PLAY AGAIN
            </button>
          </div>
        )}

        {!gameOver && isPaused && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl backdrop-blur-sm z-20">
             <div className="text-3xl font-black text-fuchsia-400 tracking-widest drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]">
               PAUSED
             </div>
          </div>
        )}
      </div>
      
      <div className="mt-8 text-gray-500 text-sm font-mono text-center bg-gray-900/50 px-6 py-3 rounded-xl border border-gray-800">
        Use <span className="text-cyan-400 font-bold">ARROW KEYS</span> to move<br/>
        Press <span className="text-fuchsia-400 font-bold">SPACE</span> to pause/resume
      </div>
    </div>
  );
}

function MusicPlayer() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play error:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    nextTrack();
  };

  return (
    <div className="bg-gray-900/60 backdrop-blur-xl border border-cyan-500/20 p-8 rounded-3xl shadow-[0_0_40px_rgba(6,182,212,0.1)] w-full max-w-sm flex flex-col items-center relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-fuchsia-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl" />

      <div className="relative w-56 h-56 mb-8 rounded-full overflow-hidden border-4 border-gray-800 shadow-[0_0_30px_rgba(236,72,153,0.2)] z-10">
        <img 
          src={currentTrack.cover} 
          alt="Album Cover" 
          className={`w-full h-full object-cover transition-transform duration-700 ${isPlaying ? 'animate-[spin_12s_linear_infinite]' : ''}`}
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 rounded-full shadow-[inset_0_0_30px_rgba(0,0,0,0.9)] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-gray-900 rounded-full border-4 border-gray-800 shadow-[0_0_10px_rgba(0,0,0,0.5)]" />
      </div>

      <div className="z-10 flex flex-col items-center w-full">
        <h2 className="text-2xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400 mb-1 text-center drop-shadow-sm">
          {currentTrack.title}
        </h2>
        <p className="text-gray-400 text-sm mb-8 text-center font-medium tracking-wider uppercase">{currentTrack.artist}</p>

        <audio 
          ref={audioRef} 
          src={currentTrack.url} 
          onEnded={handleEnded}
        />

        <div className="flex items-center justify-center gap-8 mb-8 w-full">
          <button onClick={prevTrack} className="text-gray-500 hover:text-cyan-400 transition-colors hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
            <SkipBack size={28} />
          </button>
          <button 
            onClick={togglePlay} 
            className="w-16 h-16 flex items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:scale-105 hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] transition-all"
          >
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={nextTrack} className="text-gray-500 hover:text-cyan-400 transition-colors hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
            <SkipForward size={28} />
          </button>
        </div>

        <div className="flex items-center w-full gap-4 text-gray-500 px-4">
          <VolumeX size={18} onClick={() => setVolume(0)} className="cursor-pointer hover:text-cyan-400 transition-colors" />
          <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.01" 
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 hover:accent-cyan-300 transition-all"
          />
          <Volume2 size={18} onClick={() => setVolume(1)} className="cursor-pointer hover:text-cyan-400 transition-colors" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[120px] pointer-events-none" />

      <header className="mb-12 z-10 flex items-center gap-4">
        <Gamepad2 className="text-cyan-400 w-10 h-10 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
        <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.3)]">
          NEON SNAKE & BEATS
        </h1>
      </header>
      
      <div className="flex flex-col lg:flex-row gap-16 items-center justify-center w-full max-w-6xl z-10">
        <SnakeGame />
        <MusicPlayer />
      </div>
    </div>
  );
}
