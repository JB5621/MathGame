import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import './App.css'

// Lazy load Login component
const Login = lazy(() => import('./Login'))

// Loading spinner component
const LoadingSpinner = () => (
  <div className="loading-container">
    <div className="loading-spinner"></div>
    <p className="loading-text">Loading...</p>
  </div>
)

const API_URL = 'http://localhost:3001/api'

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('mathGameUser')
    return saved ? JSON.parse(saved) : null
  })
  const [num1, setNum1] = useState(0)
  const [num2, setNum2] = useState(0)
  const [operator, setOperator] = useState('+')
  const [choices, setChoices] = useState([])
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [correctAnswer, setCorrectAnswer] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [message, setMessage] = useState('')
  const [isCorrect, setIsCorrect] = useState(null)
  const [timeLeft, setTimeLeft] = useState(30)
  const [isPlaying, setIsPlaying] = useState(false)
  const [highScore, setHighScore] = useState(0)
  const [highScores, setHighScores] = useState({})
  const [difficulty, setDifficulty] = useState('easy')
  const [showFireworks, setShowFireworks] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [leaderboard, setLeaderboard] = useState([])

  const operators = ['+', '-', '*', '/']

  // Fetch user's high scores from database
  useEffect(() => {
    if (user) {
      fetchUserScores()
    }
  }, [user])

  const fetchUserScores = async () => {
    try {
      const response = await fetch(`${API_URL}/scores/${user.id}`)
      const data = await response.json()
      if (data.highScores) {
        const scoresMap = {}
        data.highScores.forEach(hs => {
          scoresMap[hs.difficulty] = hs.high_score
        })
        setHighScores(scoresMap)
        setHighScore(scoresMap[difficulty] || 0)
      }
    } catch (error) {
      console.error('Failed to fetch scores:', error)
    }
  }

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(`${API_URL}/leaderboard?difficulty=${difficulty}`)
      const data = await response.json()
      setLeaderboard(data.leaderboard || [])
      setShowLeaderboard(true)
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error)
    }
  }

  const saveScore = async (finalScore, finalStreak) => {
    if (!user) return
    
    try {
      await fetch(`${API_URL}/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          score: finalScore,
          difficulty,
          streak: finalStreak
        })
      })
      fetchUserScores()
    } catch (error) {
      console.error('Failed to save score:', error)
    }
  }

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('mathGameUser')
    setUser(null)
    setScore(0)
    setHighScore(0)
    setHighScores({})
  }

  // Update high score when difficulty changes
  useEffect(() => {
    setHighScore(highScores[difficulty] || 0)
  }, [difficulty, highScores])

  const generateProblem = useCallback(() => {
    const op = operators[Math.floor(Math.random() * operators.length)]
    let n1, n2

    const maxNum = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 25 : 50

    if (op === '/') {
      n2 = Math.floor(Math.random() * maxNum) + 1
      n1 = n2 * (Math.floor(Math.random() * maxNum) + 1)
    } else if (op === '-') {
      n1 = Math.floor(Math.random() * maxNum) + 1
      n2 = Math.floor(Math.random() * n1) + 1
    } else {
      n1 = Math.floor(Math.random() * maxNum) + 1
      n2 = Math.floor(Math.random() * maxNum) + 1
    }

    // Calculate correct answer
    let correct
    switch (op) {
      case '+': correct = n1 + n2; break
      case '-': correct = n1 - n2; break
      case '*': correct = n1 * n2; break
      case '/': correct = n1 / n2; break
      default: correct = 0
    }

    // Generate 3 choices (1 correct + 2 wrong)
    const generateWrongAnswer = () => {
      const offset = Math.floor(Math.random() * 10) + 1
      const direction = Math.random() > 0.5 ? 1 : -1
      let wrong = correct + (offset * direction)
      // Make sure wrong answer is positive for easy mode
      if (wrong < 0 && difficulty === 'easy') wrong = correct + offset
      return wrong
    }

    let wrong1 = generateWrongAnswer()
    let wrong2 = generateWrongAnswer()
    // Make sure all 3 answers are different
    while (wrong2 === wrong1 || wrong2 === correct) {
      wrong2 = generateWrongAnswer()
    }
    while (wrong1 === correct) {
      wrong1 = generateWrongAnswer()
    }

    // Shuffle the choices
    const allChoices = [correct, wrong1, wrong2].sort(() => Math.random() - 0.5)

    setNum1(n1)
    setNum2(n2)
    setOperator(op)
    setCorrectAnswer(correct)
    setChoices(allChoices)
    setSelectedAnswer(null)
    setMessage('')
    setIsCorrect(null)
  }, [difficulty])

  const handleChoiceClick = (choice) => {
    if (selectedAnswer !== null) return // Prevent multiple clicks
    
    setSelectedAnswer(choice)

    if (choice === correctAnswer) {
      const points = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 20 : 30
      const bonusPoints = streak >= 3 ? points * 2 : points
      setScore(prev => prev + bonusPoints)
      setStreak(prev => prev + 1)
      setTimeLeft(prev => prev + 1) // Add 1 second for correct answer
      setMessage(`🎉 Correct! +${bonusPoints} pts, +1s${streak >= 2 ? ' (Streak Bonus!)' : ''}`)
      setIsCorrect(true)
      
      if (streak >= 4) {
        setShowFireworks(true)
        setTimeout(() => setShowFireworks(false), 1500)
      }
      
      setTimeout(generateProblem, 800)
    } else {
      setStreak(0)
      setTimeLeft(prev => Math.max(0, prev - 2)) // Subtract 2 seconds for wrong answer
      setMessage(`❌ Wrong! -2s | Answer: ${correctAnswer}`)
      setIsCorrect(false)
      setTimeout(generateProblem, 1500)
    }
  }

  const startGame = () => {
    setScore(0)
    setStreak(0)
    setTimeLeft(30)
    setIsPlaying(true)
    generateProblem()
  }

  const endGame = useCallback(() => {
    setIsPlaying(false)
    saveScore(score, streak)
    if (score > highScore) {
      setHighScore(score)
      setMessage(`🏆 New High Score: ${score}!`)
    } else {
      setMessage(`Game Over! Final Score: ${score}`)
    }
  }, [score, highScore, streak])

  useEffect(() => {
    let timer
    if (isPlaying && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (timeLeft === 0 && isPlaying) {
      endGame()
    }
    return () => clearInterval(timer)
  }, [isPlaying, timeLeft, endGame])

  const getOperatorEmoji = (op) => {
    switch (op) {
      case '+': return '➕'
      case '-': return '➖'
      case '*': return '✖️'
      case '/': return '➗'
      default: return op
    }
  }

  // Show login page if not logged in
  if (!user) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <Login onLogin={handleLogin} />
      </Suspense>
    )
  }

  return (
    <div className="game-container">
      {showFireworks && (
        <div className="fireworks">
          {[...Array(20)].map((_, i) => (
            <div key={i} className="firework" style={{
              '--delay': `${Math.random() * 0.5}s`,
              '--x': `${Math.random() * 100}%`,
              '--y': `${Math.random() * 100}%`
            }} />
          ))}
        </div>
      )}

      {/* Leaderboard Modal */}
      {showLeaderboard && (
        <div className="modal-overlay" onClick={() => setShowLeaderboard(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>🏆 Leaderboard - {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}</h2>
            <div className="leaderboard-list">
              {leaderboard.length > 0 ? (
                leaderboard.map((entry, index) => (
                  <div key={index} className={`leaderboard-item ${index < 3 ? 'top-three' : ''}`}>
                    <span className="rank">
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                    </span>
                    <span className="player-name">{entry.name} {entry.surname}</span>
                    <span className="player-score">{entry.score}</span>
                  </div>
                ))
              ) : (
                <p className="no-scores">No scores yet. Be the first!</p>
              )}
            </div>
            <button className="close-btn" onClick={() => setShowLeaderboard(false)}>Close</button>
          </div>
        </div>
      )}

      {/* User Info Bar */}
      <div className="user-bar">
        <div className="user-info">
          <span className="user-avatar">👤</span>
          <span className="user-name">{user.name} {user.surname}</span>
        </div>
        <div className="user-actions">
          <button className="leaderboard-btn" onClick={fetchLeaderboard}>🏆 Leaderboard</button>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </div>
      
      <h1 className="title">🧮 Math Challenge</h1>
      
      <div className="score-board">
        <div className={`score ${streak >= 5 ? 'on-fire' : ''}`}>
          <span className="score-label">Score</span>
          <span className="score-value">{score}</span>
          {streak >= 5 && (
            <div className="fire-container">
              <div className="fire">
                <div className="flames">
                  <div className="flame"></div>
                  <div className="flame"></div>
                  <div className="flame"></div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="streak">
          <span className="streak-label">Streak</span>
          <span className="streak-value">🔥 {streak}</span>
        </div>
        <div className="high-score">
          <span className="high-score-label">Best ({difficulty})</span>
          <span className="high-score-value">👑 {highScore}</span>
        </div>
      </div>

      {!isPlaying ? (
        <div className="start-screen">
          <div className="difficulty-selector">
            <h3>Select Difficulty</h3>
            <div className="difficulty-buttons">
              <button 
                className={`diff-btn ${difficulty === 'easy' ? 'active' : ''}`}
                onClick={() => setDifficulty('easy')}
              >
                😊 Easy
              </button>
              <button 
                className={`diff-btn ${difficulty === 'medium' ? 'active' : ''}`}
                onClick={() => setDifficulty('medium')}
              >
                😤 Medium
              </button>
              <button 
                className={`diff-btn ${difficulty === 'hard' ? 'active' : ''}`}
                onClick={() => setDifficulty('hard')}
              >
                🔥 Hard
              </button>
            </div>
          </div>
          <button className="start-btn" onClick={startGame}>
            🚀 Start Game
          </button>
          {message && <p className="final-message">{message}</p>}
        </div>
      ) : (
        <div className="game-area">
          <div className="timer">
            <div className="timer-bar" style={{ width: `${(timeLeft / 30) * 100}%` }}></div>
            <span className="timer-text">⏱️ {timeLeft}s</span>
          </div>

          <div className={`problem ${isCorrect === true ? 'correct' : isCorrect === false ? 'wrong' : ''}`}>
            <span className="num">{num1}</span>
            <span className="operator">{getOperatorEmoji(operator)}</span>
            <span className="num">{num2}</span>
            <span className="equals">=</span>
            <span className="question-mark">?</span>
          </div>

          <div className="choices-container">
            {choices.map((choice, index) => (
              <button
                key={index}
                className={`choice-btn ${
                  selectedAnswer !== null
                    ? choice === correctAnswer
                      ? 'correct-choice'
                      : choice === selectedAnswer
                        ? 'wrong-choice'
                        : 'disabled-choice'
                    : ''
                }`}
                onClick={() => handleChoiceClick(choice)}
                disabled={selectedAnswer !== null}
              >
                {choice}
              </button>
            ))}
          </div>

          {message && (
            <p className={`message ${isCorrect ? 'correct-msg' : 'wrong-msg'}`}>
              {message}
            </p>
          )}
        </div>
      )}

      <div className="instructions">
        <p>✅ Correct = +1s | ❌ Wrong = -2s </p>
      </div>
    </div>
  )
}

export default App
