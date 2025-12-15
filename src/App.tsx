import { useState, useEffect, useRef } from 'react';
import { Upload, Play, Pause, RotateCcw, Star, Filter, Zap, ChevronLeft, ChevronRight, BookOpen, List, X, Home, Check, BarChart3, Clock, Award, Tag, Key, Menu, Settings } from 'lucide-react';

export default function QuizApp() {
  const [allQuestions, setAllQuestions] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [submitted, setSubmitted] = useState({});
  
  const [flashMode, setFlashMode] = useState(false);
  const [flashShowCorrectOnly, setFlashShowCorrectOnly] = useState(false);
  
  const [autoPlay, setAutoPlay] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(2);
  const autoPlayTimer = useRef(null);
  
  const [markedQuestions, setMarkedQuestions] = useState(new Set());
  const [reviewMode, setReviewMode] = useState(false);
  
  const [showExplanation, setShowExplanation] = useState({});
  
  const [autoShowExplanation, setAutoShowExplanation] = useState(false);
  const [wrongQuestionsMode, setWrongQuestionsMode] = useState(false);
  const [autoNextOnCorrect, setAutoNextOnCorrect] = useState(true);
  
  const [showNavigator, setShowNavigator] = useState(false);
  
  const [shuffleMode, setShuffleMode] = useState('none');
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [shuffledAnswers, setShuffledAnswers] = useState({});
  
  const [showModeSelection, setShowModeSelection] = useState(false);
  const [quizMode, setQuizMode] = useState(null);
  const [currentBatch, setCurrentBatch] = useState(0);
  const [randomBatches, setRandomBatches] = useState([]);
  
  const [startTime, setStartTime] = useState(null);
  const [quizHistory, setQuizHistory] = useState([]);
  const [showStats, setShowStats] = useState(false);
  
  const [selectedTags, setSelectedTags] = useState([]);
  const [showTagFilter, setShowTagFilter] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  
  const [showKeyDrivers, setShowKeyDrivers] = useState(false);
  const [showControlMenu, setShowControlMenu] = useState(false);
  const [showTags, setShowTags] = useState(true);
  
  const [lastQuizState, setLastQuizState] = useState(null);

  useEffect(() => {
    const saved = window.localStorage?.getItem('markedQuestions');
    if (saved) {
      setMarkedQuestions(new Set(JSON.parse(saved)));
    }
    
    const savedHistory = window.localStorage?.getItem('quizHistory');
    if (savedHistory) {
      setQuizHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    window.localStorage?.setItem('markedQuestions', JSON.stringify([...markedQuestions]));
  }, [markedQuestions]);
  
  useEffect(() => {
    window.localStorage?.setItem('quizHistory', JSON.stringify(quizHistory));
  }, [quizHistory]);

  const shuffleArray = (array) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  useEffect(() => {
    if (questions.length === 0) return;

    if (shuffleMode === 'questions' || shuffleMode === 'both') {
      setShuffledQuestions(shuffleArray(questions));
    } else {
      setShuffledQuestions(questions);
    }

    if (shuffleMode === 'answers' || shuffleMode === 'both') {
      const newShuffledAnswers = {};
      questions.forEach(q => {
        const shuffled = shuffleArray(q.answers);
        const relabeled = shuffled.map((ans, idx) => ({
          ...ans,
          originalLabel: ans.label,
          label: String.fromCharCode(65 + idx)
        }));
        newShuffledAnswers[q.id] = relabeled;
      });
      setShuffledAnswers(newShuffledAnswers);
    } else {
      const originalAnswers = {};
      questions.forEach(q => {
        originalAnswers[q.id] = q.answers;
      });
      setShuffledAnswers(originalAnswers);
    }
    
    setCurrentIndex(0);
  }, [shuffleMode, questions]);

  useEffect(() => {
    if (autoPlay && questions.length > 0) {
      autoPlayTimer.current = setInterval(() => {
        setCurrentIndex(prev => {
          const next = prev + 1;
          if (next >= getFilteredQuestions().length) {
            setAutoPlay(false);
            return prev;
          }
          return next;
        });
      }, playSpeed * 1000);
    }
    
    return () => {
      if (autoPlayTimer.current) {
        clearInterval(autoPlayTimer.current);
      }
    };
  }, [autoPlay, playSpeed, questions.length, reviewMode]);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          setAllQuestions(data);
          
          // Extract unique tags
          const tagsSet = new Set();
          data.forEach(q => {
            if (q.tags && Array.isArray(q.tags)) {
              q.tags.forEach(tag => tagsSet.add(tag));
            }
          });
          setAvailableTags(Array.from(tagsSet).sort());
          
          if (data.length >= 100) {
            setShowModeSelection(true);
          } else {
            setQuestions(data);
            setQuizMode(null);
          }
          
          setCurrentIndex(0);
          setSelectedAnswers({});
          setShowResults(false);
          setSubmitted({});
          setAutoPlay(false);
          setReviewMode(false);
          setShowExplanation({});
          setAutoShowExplanation(false);
          setShuffleMode('none');
          setSelectedTags([]);
        } catch (error) {
          alert('File JSON không hợp lệ!');
        }
      };
      reader.readAsText(file);
    }
  };

  const selectMode = (mode, batchIndex = 0) => {
    let questionsToUse = allQuestions;
    
    if (selectedTags.length > 0) {
      questionsToUse = allQuestions.filter(q => 
        q.tags && selectedTags.every(tag => q.tags.includes(tag))
      );
    }
    
    if (mode === 'practice-fixed') {
      const batches = [
        questionsToUse.slice(0, 100),
        questionsToUse.slice(100, 200),
        questionsToUse.slice(200, 300),
        questionsToUse.slice(300, 400),
        questionsToUse.slice(400, 500),
        questionsToUse.slice(500, questionsToUse.length)
      ];
      setQuestions(batches[batchIndex]);
      setCurrentBatch(batchIndex);
      setQuizMode('practice-fixed');
    } else if (mode === 'practice-random') {
      if (randomBatches.length === 0) {
        const shuffled = shuffleArray(questionsToUse);
        const batches = [];
        for (let i = 0; i < 6; i++) {
          batches.push(shuffled.slice(i * 100, (i + 1) * 100));
        }
        setRandomBatches(batches);
        setQuestions(batches[0]);
        setCurrentBatch(0);
      } else {
        setQuestions(randomBatches[batchIndex]);
        setCurrentBatch(batchIndex);
      }
      setQuizMode('practice-random');
    } else if (mode === 'exam') {
      const shuffled = shuffleArray(questionsToUse);
      setQuestions(shuffled.slice(0, Math.min(100, shuffled.length)));
      setQuizMode('exam');
    }
    
    setShowModeSelection(false);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setShowResults(false);
    setSubmitted({});
    setShowExplanation({});
    setStartTime(Date.now());
  };

  const backToModeSelection = () => {
    // Save current state
    setLastQuizState({
      quizMode,
      currentBatch,
      questions,
      selectedAnswers,
      submitted,
      showExplanation,
      currentIndex,
      markedQuestions,
      randomBatches
    });
    
    setShowModeSelection(true);
    setQuizMode(null);
    setQuestions([]);
    setCurrentBatch(0);
    setSelectedAnswers({});
    setSubmitted({});
    setShowExplanation({});
    setCurrentIndex(0);
    setShowResults(false);
  };
  
  const restoreLastQuiz = () => {
    if (lastQuizState) {
      setQuizMode(lastQuizState.quizMode);
      setCurrentBatch(lastQuizState.currentBatch);
      setQuestions(lastQuizState.questions);
      setSelectedAnswers(lastQuizState.selectedAnswers);
      setSubmitted(lastQuizState.submitted);
      setShowExplanation(lastQuizState.showExplanation);
      setCurrentIndex(lastQuizState.currentIndex);
      setMarkedQuestions(lastQuizState.markedQuestions);
      setRandomBatches(lastQuizState.randomBatches);
      setShowModeSelection(false);
      setLastQuizState(null);
    }
  };
  
  const resetSettings = () => {
    setFlashMode(false);
    setFlashShowCorrectOnly(false);
    setAutoPlay(false);
    setPlaySpeed(2);
    setAutoShowExplanation(false);
    setAutoNextOnCorrect(true);
    setShowKeyDrivers(false);
    setShowTags(true);
    setShuffleMode('none');
    setReviewMode(false);
    setWrongQuestionsMode(false);
  };

  const getFilteredQuestions = () => {
    const baseQuestions = shuffleMode === 'none' ? questions : shuffledQuestions;
    
    let filtered = baseQuestions;
    
    if (wrongQuestionsMode) {
      filtered = filtered.filter(q => submitted[q.id] && !isCorrect(q.id));
    } else if (reviewMode) {
      filtered = filtered.filter(q => markedQuestions.has(q.id));
    }
    
    return filtered;
  };

  const filteredQuestions = getFilteredQuestions();
  const currentQuestion = filteredQuestions[currentIndex];
  const currentAnswers = shuffleMode === 'none' ? currentQuestion?.answers : shuffledAnswers[currentQuestion?.id] || [];

  const toggleMark = (questionId) => {
    setMarkedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const toggleExplanation = (questionId) => {
    setShowExplanation(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const handleAnswerSelect = (label) => {
    if (flashMode) return;
    
    const questionId = currentQuestion.id;
    
    let actualLabel = label;
    if (shuffleMode === 'answers' || shuffleMode === 'both') {
      const answer = currentAnswers.find(a => a.label === label);
      if (answer && answer.originalLabel) {
        actualLabel = answer.originalLabel;
      }
    }
    
    if (quizMode === 'exam') {
      if (currentQuestion.is_multi) {
        const current = selectedAnswers[questionId] || [];
        let newSelection;
        
        if (current.includes(actualLabel)) {
          newSelection = current.filter(a => a !== actualLabel);
        } else {
          if (current.length < currentQuestion.num_required) {
            newSelection = [...current, actualLabel];
          } else {
            return;
          }
        }
        
        setSelectedAnswers({
          ...selectedAnswers,
          [questionId]: newSelection
        });
      } else {
        setSelectedAnswers({
          ...selectedAnswers,
          [questionId]: [actualLabel]
        });
      }
    } else {
      if (submitted[questionId]) return;
      
      if (currentQuestion.is_multi) {
        const current = selectedAnswers[questionId] || [];
        let newSelection;
        
        if (current.includes(actualLabel)) {
          newSelection = current.filter(a => a !== actualLabel);
        } else {
          if (current.length < currentQuestion.num_required) {
            newSelection = [...current, actualLabel];
          } else {
            return;
          }
        }
        
        setSelectedAnswers({
          ...selectedAnswers,
          [questionId]: newSelection
        });
        
        if (newSelection.length === currentQuestion.num_required) {
          setSubmitted({
            ...submitted,
            [questionId]: true
          });
          
          const isAnswerCorrect = newSelection.length === currentQuestion.correct_answers.length && 
                                  newSelection.every(ans => currentQuestion.correct_answers.includes(ans));
          
          if (quizMode !== 'exam') {
            if (autoShowExplanation) {
              setShowExplanation(prev => ({
                ...prev,
                [questionId]: true
              }));
            } else if (!isAnswerCorrect) {
              setShowExplanation(prev => ({
                ...prev,
                [questionId]: true
              }));
            } else if (autoNextOnCorrect) {
              setTimeout(() => {
                if (currentIndex < filteredQuestions.length - 1) {
                  setCurrentIndex(currentIndex + 1);
                }
              }, 300);
            }
          }
        }
      } else {
        setSelectedAnswers({
          ...selectedAnswers,
          [questionId]: [actualLabel]
        });
        
        setSubmitted({
          ...submitted,
          [questionId]: true
        });
        
        const isAnswerCorrect = currentQuestion.correct_answers.includes(actualLabel);
        
        if (quizMode !== 'exam') {
          if (autoShowExplanation) {
            setShowExplanation(prev => ({
              ...prev,
              [questionId]: true
            }));
          } else if (!isAnswerCorrect) {
            setShowExplanation(prev => ({
              ...prev,
              [questionId]: true
            }));
          } else if (autoNextOnCorrect) {
            setTimeout(() => {
              if (currentIndex < filteredQuestions.length - 1) {
                setCurrentIndex(currentIndex + 1);
              }
            }, 300);
          }
        }
      }
    }
  };

  const isCorrect = (questionId) => {
    const question = questions.find(q => q.id === questionId);
    if (!question) return false;
    const selected = selectedAnswers[questionId] || [];
    const correct = question.correct_answers;
    
    return selected.length === correct.length && 
           selected.every(ans => correct.includes(ans));
  };

  const getScore = () => {
    let correct = 0;
    Object.keys(submitted).forEach(qId => {
      if (isCorrect(qId)) correct++;
    });
    return { correct, total: Object.keys(submitted).length };
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setSubmitted({});
    setCurrentIndex(0);
    setShowResults(false);
    setAutoPlay(false);
    setShowExplanation({});
    setStartTime(Date.now());
  };

  const goToNext = () => {
    if (currentIndex < filteredQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const navigateToQuestion = (index) => {
    setCurrentIndex(index);
    setShowNavigator(false);
  };

  const handleShowResults = () => {
    if (quizMode === 'exam') {
      const newSubmitted = {};
      questions.forEach(q => {
        newSubmitted[q.id] = true;
      });
      setSubmitted(newSubmitted);
      
      questions.forEach(q => {
        if (q.explanation && q.explanation.trim()) {
          setShowExplanation(prev => ({
            ...prev,
            [q.id]: true
          }));
        }
      });
    }
    
    const endTime = Date.now();
    const timeSpent = startTime ? Math.floor((endTime - startTime) / 1000) : 0;
    const finalScore = getScore();
    
    const historyEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      mode: quizMode,
      batch: currentBatch,
      totalQuestions: questions.length,
      correctAnswers: finalScore.correct,
      wrongAnswers: finalScore.total - finalScore.correct,
      unanswered: questions.length - finalScore.total,
      timeSpent: timeSpent,
      passed: quizMode === 'exam' ? finalScore.correct >= 75 : null,
      wrongQuestionIds: Object.keys(submitted).filter(qId => !isCorrect(qId))
    };
    
    setQuizHistory(prev => [historyEntry, ...prev].slice(0, 20));
    setShowResults(true);
  };

  const score = getScore();
  const wrongCount = Object.keys(submitted).filter(qId => !isCorrect(qId)).length;
  const unansweredCount = questions.length - Object.keys(submitted).length;
  const progressPercent = filteredQuestions.length > 0 ? ((currentIndex + 1) / filteredQuestions.length) * 100 : 0;
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const getModeLabel = (mode, batch) => {
    if (mode === 'practice-fixed') return `Bộ ${batch + 1} (Cố định)`;
    if (mode === 'practice-random') return `Bộ ${batch + 1} (Random)`;
    if (mode === 'exam') return 'Thi thử';
    return 'Unknown';
  };
  
  const toggleTag = (tag) => {
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
  };
  
  const clearHistory = () => {
    if (confirm('Xóa toàn bộ lịch sử làm bài?')) {
      setQuizHistory([]);
      window.localStorage?.removeItem('quizHistory');
    }
  };
  
  const getFilteredQuestionCount = () => {
    if (selectedTags.length === 0) return allQuestions.length;
    return allQuestions.filter(q => 
      q.tags && selectedTags.every(tag => q.tags.includes(tag))
    ).length;
  };
  
  const highlightKeyDrivers = (text, keyDrivers) => {
    if (!keyDrivers || !showKeyDrivers) return text;
    
    const drivers = keyDrivers.split('/').map(d => d.trim().toLowerCase());
    const words = text.split(/(\s+)/);
    
    return words.map((word, idx) => {
      const cleanWord = word.toLowerCase().replace(/[^\w\s]/g, '');
      const shouldHighlight = drivers.some(driver => {
        const driverWords = driver.split(/\s+/);
        return driverWords.some(dw => cleanWord.includes(dw) || dw.includes(cleanWord));
      });
      
      if (shouldHighlight) {
        return <strong key={idx} className="text-indigo-700 font-bold">{word}</strong>;
      }
      return word;
    });
  };

  if (allQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
          <Upload className="w-14 h-14 sm:w-16 sm:h-16 text-indigo-600 mx-auto mb-4" />
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Quiz Speed Memorizer</h1>
          <p className="text-sm sm:text-base text-gray-600 mb-6">Upload JSON file to start</p>
          <label className="cursor-pointer inline-block bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition min-h-[44px] flex items-center justify-center mb-4">
            Choose JSON file
            <input 
              type="file" 
              accept=".json" 
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          
          {quizHistory.length > 0 && (
            <button
              onClick={() => setShowStats(true)}
              className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition min-h-[44px] flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-5 h-5" />
              Xem thống kê ({quizHistory.length})
            </button>
          )}
        </div>
      </div>
    );
  }

  if (showModeSelection) {
    const filteredCount = getFilteredQuestionCount();
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Chọn chế độ học / thi</h1>
            {lastQuizState && (
              <button
                onClick={restoreLastQuiz}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium flex items-center gap-2 min-h-[44px]"
              >
                <ChevronLeft className="w-4 h-4" />
                Quay lại bài trước
              </button>
            )}
          </div>
          
          {availableTags.length > 0 && (
            <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border-2 border-purple-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-purple-600" />
                  <h3 className="font-semibold text-gray-800">Lọc theo chủ đề</h3>
                  {selectedTags.length > 0 && (
                    <span className="px-2 py-1 bg-purple-500 text-white text-xs rounded-full font-bold">
                      {filteredCount} câu
                    </span>
                  )}
                </div>
                {selectedTags.length > 0 && (
                  <button
                    onClick={() => setSelectedTags([])}
                    className="text-xs text-purple-600 hover:text-purple-800 font-medium"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {availableTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      selectedTags.includes(tag)
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-purple-600 hover:bg-purple-100'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <div className="space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-indigo-600 mb-3">A. Chế độ Tập luyện</h2>
              
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 rounded-xl border-2 border-indigo-200">
                  <h3 className="font-semibold text-gray-800 mb-2">5 bộ cố định + 1 bộ cuối</h3>
                  <p className="text-sm text-gray-600 mb-3">Mỗi bộ 100 câu (1-100, 101-200, ..., 401-500), bộ cuối còn lại</p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {[0, 1, 2, 3, 4, 5].map(i => (
                      <button
                        key={i}
                        onClick={() => selectMode('practice-fixed', i)}
                        className="bg-indigo-600 text-white px-4 py-2.5 rounded-lg hover:bg-indigo-700 transition min-h-[44px] font-medium text-sm"
                      >
                        Bộ {i + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border-2 border-purple-200">
                  <h3 className="font-semibold text-gray-800 mb-2">6 bộ random 100 câu</h3>
                  <p className="text-sm text-gray-600 mb-3">Mỗi bộ 100 câu random không trùng nhau</p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {[0, 1, 2, 3, 4, 5].map(i => (
                      <button
                        key={i}
                        onClick={() => selectMode('practice-random', i)}
                        className="bg-purple-600 text-white px-4 py-2.5 rounded-lg hover:bg-purple-700 transition min-h-[44px] font-medium text-sm"
                      >
                        Bộ {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-bold text-green-600 mb-3">B. Chế độ Thi</h2>
              
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border-2 border-green-200">
                <h3 className="font-semibold text-gray-800 mb-2">Thi thử – Random 100 câu</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Random 100 câu {selectedTags.length > 0 ? `từ ${filteredCount} câu đã lọc` : 'từ 556 câu'}. Pass ≥ 75/100
                </p>
                <button
                  onClick={() => selectMode('exam')}
                  className="w-full bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition min-h-[44px] font-medium"
                >
                  Bắt đầu thi thử
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showResults) {
    const totalQuestions = quizMode === 'exam' ? 100 : questions.length;
    const isPassed = quizMode === 'exam' && score.correct >= 75;
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-2xl w-full">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6">Results</h2>
          
          {quizMode === 'exam' && (
            <div className={`text-center mb-6 p-4 rounded-xl ${isPassed ? 'bg-green-100 border-2 border-green-500' : 'bg-red-100 border-2 border-red-500'}`}>
              <div className={`text-3xl font-bold ${isPassed ? 'text-green-700' : 'text-red-700'}`}>
                {isPassed ? '✅ PASS' : '❌ FAIL'}
              </div>
              <p className={`text-sm mt-1 ${isPassed ? 'text-green-600' : 'text-red-600'}`}>
                {isPassed ? 'Chúc mừng! Bạn đã đạt yêu cầu' : 'Cần ≥ 75/100 để pass'}
              </p>
            </div>
          )}
          
          <div className="text-center mb-8">
            <div className="text-5xl sm:text-6xl font-bold text-indigo-600 mb-2">
              {score.correct}/{totalQuestions}
            </div>
            <p className="text-lg sm:text-xl text-gray-600">
              Score: {((score.correct / totalQuestions) * 100).toFixed(1)}%
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetQuiz}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-2 min-h-[44px]"
            >
              <RotateCcw className="w-5 h-5" />
              Retry
            </button>
            
            <button
              onClick={() => setShowStats(true)}
              className="flex-1 bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2 min-h-[44px]"
            >
              <BarChart3 className="w-5 h-5" />
              Stats
            </button>
            
            {allQuestions.length === 556 && (
              <button
                onClick={backToModeSelection}
                className="flex-1 bg-gray-600 text-white py-3 rounded-lg hover:bg-gray-700 transition flex items-center justify-center gap-2 min-h-[44px]"
              >
                <Home className="w-5 h-5" />
                Mode
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (reviewMode && filteredQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
          <Star className="w-14 h-14 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">No marked questions</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">Mark questions with ⭐ to review them later</p>
          <button
            onClick={() => setReviewMode(false)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition min-h-[44px]"
          >
            Back to all questions
          </button>
        </div>
      </div>
    );
  }

  if (wrongQuestionsMode && filteredQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✓</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">No wrong answers!</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">You haven't answered any questions incorrectly yet</p>
          <button
            onClick={() => setWrongQuestionsMode(false)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition min-h-[44px]"
          >
            Back to all questions
          </button>
        </div>
      </div>
    );
  }

  const questionId = currentQuestion?.id;
  const selected = selectedAnswers[questionId] || [];
  const isSubmitted = submitted[questionId];
  const isMarked = markedQuestions.has(questionId);
  const hasExplanation = currentQuestion?.explanation && currentQuestion.explanation.trim().length > 0;
  const showExplButton = quizMode !== 'exam' && hasExplanation && (flashMode || isSubmitted) && !autoShowExplanation;
  const shouldShowExplanation = quizMode !== 'exam' && ((autoShowExplanation) || showExplanation[questionId]);

  const getModeTitle = () => {
    if (quizMode === 'practice-fixed') {
      return `Tập luyện – Bộ ${currentBatch + 1}/6 (Cố định)`;
    } else if (quizMode === 'practice-random') {
      return `Tập luyện – Bộ ${currentBatch + 1}/6 (Random)`;
    } else if (quizMode === 'exam') {
      return `Thi thử – 100 câu`;
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-3 sm:p-4">
      <div className="max-w-4xl mx-auto py-4 sm:py-8">
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 min-h-[600px] flex flex-col">
          
          {quizMode && (
            <div className="mb-4 flex justify-between items-center flex-shrink-0">
              <div className="font-semibold text-indigo-600 text-sm sm:text-base">{getModeTitle()}</div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowControlMenu(!showControlMenu)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition"
                  title="Menu điều khiển"
                >
                  <Settings className="w-5 h-5 text-gray-600" />
                </button>
                {allQuestions.length === 556 && (
                  <button
                    onClick={backToModeSelection}
                    className="p-2 rounded-lg hover:bg-gray-100 transition"
                    title="Quay lại chọn chế độ"
                  >
                    <Home className="w-5 h-5 text-gray-600" />
                  </button>
                )}
              </div>
            </div>
          )}
          
          {showControlMenu && (
            <div className="mb-4 p-4 bg-gray-50 rounded-xl border-2 border-gray-200 flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                  <Menu className="w-5 h-5" />
                  Menu điều khiển
                </h3>
                <button
                  onClick={() => setShowControlMenu(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  onClick={() => setFlashMode(!flashMode)}
                  className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                    flashMode ? 'bg-yellow-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span className="text-sm">Flash {flashMode ? 'ON' : 'OFF'}</span>
                </button>

                {flashMode && (
                  <button
                    onClick={() => setFlashShowCorrectOnly(!flashShowCorrectOnly)}
                    className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                      flashShowCorrectOnly ? 'bg-yellow-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                    }`}
                  >
                    <span className="text-sm">✓ Only</span>
                  </button>
                )}

                <button
                  onClick={() => setAutoPlay(!autoPlay)}
                  className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                    autoPlay ? 'bg-green-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span className="text-sm">{autoPlay ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  onClick={() => {
                    setReviewMode(!reviewMode);
                    setWrongQuestionsMode(false);
                    setCurrentIndex(0);
                    setAutoPlay(false);
                  }}
                  className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                    reviewMode ? 'bg-purple-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">{reviewMode ? `Marked (${markedQuestions.size})` : 'All'}</span>
                </button>

                {quizMode !== 'exam' && (
                  <button
                    onClick={() => {
                      setWrongQuestionsMode(!wrongQuestionsMode);
                      setReviewMode(false);
                      setCurrentIndex(0);
                      setAutoPlay(false);
                    }}
                    className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                      wrongQuestionsMode ? 'bg-red-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                    }`}
                  >
                    <X className="w-4 h-4" />
                    <span className="text-sm">Wrong</span>
                  </button>
                )}

                {quizMode !== 'exam' && (
                  <button
                    onClick={() => setAutoShowExplanation(!autoShowExplanation)}
                    className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                      autoShowExplanation ? 'bg-cyan-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span className="text-sm">Auto Expl</span>
                  </button>
                )}

                {quizMode !== 'exam' && !autoShowExplanation && (
                  <button
                    onClick={() => setAutoNextOnCorrect(!autoNextOnCorrect)}
                    className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                      autoNextOnCorrect ? 'bg-teal-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span className="text-sm">Auto Next</span>
                  </button>
                )}

                <button
                  onClick={() => setShowKeyDrivers(!showKeyDrivers)}
                  className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                    showKeyDrivers ? 'bg-orange-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  <Key className="w-4 h-4" />
                  <span className="text-sm">Key Drivers</span>
                </button>

                <button
                  onClick={() => setShowTags(!showTags)}
                  className={`px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center min-h-[44px] ${
                    showTags ? 'bg-pink-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  <Tag className="w-4 h-4" />
                  <span className="text-sm">Show Tags</span>
                </button>

                <button
                  onClick={() => setShowNavigator(true)}
                  className="px-3 py-2.5 rounded-lg font-medium transition flex items-center gap-2 justify-center bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300 min-h-[44px]"
                >
                  <List className="w-4 h-4" />
                  <span className="text-sm">Questions</span>
                </button>

                <select
                  value={shuffleMode}
                  onChange={(e) => setShuffleMode(e.target.value)}
                  className="px-3 py-2.5 pr-8 rounded-lg font-medium transition bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300 min-h-[44px] text-sm cursor-pointer appearance-none bg-no-repeat bg-right"
                  style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 12 12%27%3E%3Cpath fill=%27%23374151%27 d=%27M6 9L1 4h10z%27/%3E%3C/svg%3E')", backgroundPosition: 'right 0.5rem center', backgroundSize: '1rem' }}
                >
                  <option value="none">No Shuffle</option>
                  <option value="answers">Shuffle Answers</option>
                  <option value="questions">Shuffle Questions</option>
                  <option value="both">Shuffle Both</option>
                </select>

                {autoPlay && (
                  <div className="flex items-center gap-1 bg-white rounded-lg px-2 border-2 border-gray-300 min-h-[44px]">
                    <button
                      onClick={() => setPlaySpeed(Math.max(1, playSpeed - 0.5))}
                      className="px-2 py-1 text-gray-700 hover:bg-gray-200 rounded min-w-[32px] min-h-[32px]"
                    >
                      −
                    </button>
                    <span className="px-2 text-sm font-medium whitespace-nowrap">{playSpeed}s</span>
                    <button
                      onClick={() => setPlaySpeed(Math.min(5, playSpeed + 0.5))}
                      className="px-2 py-1 text-gray-700 hover:bg-gray-200 rounded min-w-[32px] min-h-[32px]"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mb-6 flex-1 overflow-y-auto">
            <div className="flex justify-between items-center mb-2">
              <div className="text-lg sm:text-xl font-semibold text-gray-700">
                Question {currentIndex + 1} / {filteredQuestions.length}
                {currentQuestion?.is_multi && (
                  <span className="ml-2 text-sm text-indigo-600">
                    (Select {currentQuestion.num_required})
                  </span>
                )}
              </div>
              <button
                onClick={() => toggleMark(questionId)}
                className="p-2 rounded-lg hover:bg-gray-100 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Star className={`w-6 h-6 ${isMarked ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} />
              </button>
            </div>

            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden mb-4">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 sm:p-6 rounded-xl mb-4 border-2 border-indigo-100">
              <p className="text-lg sm:text-xl text-gray-800 leading-relaxed mb-2">
                {highlightKeyDrivers(currentQuestion?.question, currentQuestion?.key_drivers)}
              </p>
              {showKeyDrivers && currentQuestion?.key_drivers && (
                <div className="mt-3 p-2 bg-orange-100 border border-orange-300 rounded-lg flex items-start gap-2">
                  <Key className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-orange-800 font-medium">{currentQuestion.key_drivers}</p>
                </div>
              )}
              {currentQuestion?.tags && currentQuestion.tags.length > 0 && showTags && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {currentQuestion.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-indigo-200 text-indigo-800 text-xs rounded-full font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 sm:space-y-4">
              {currentAnswers?.map((answer) => {
                const originalLabel = answer.originalLabel || answer.label;
                const isSelected = selected.includes(originalLabel);
                const isCorrectAnswer = currentQuestion.correct_answers.includes(originalLabel);
                
                if (flashMode && flashShowCorrectOnly && !isCorrectAnswer) {
                  return null;
                }
                
                let bgColor = 'bg-gray-50 hover:bg-gray-100';
                let borderColor = 'border-gray-300';
                let textColor = 'text-gray-800';
                let icon = null;
                
                if (quizMode === 'exam') {
                  if (isSelected) {
                    bgColor = 'bg-blue-100 hover:bg-blue-200';
                    borderColor = 'border-blue-400';
                  }
                } else {
                  if (isSubmitted || flashMode) {
                    if (isCorrectAnswer) {
                      bgColor = isSelected ? 'bg-green-100' : 'bg-green-50';
                      borderColor = 'border-green-500';
                      textColor = 'text-green-900';
                      icon = <Check className={`w-5 h-5 text-green-600 flex-shrink-0 ${!isSelected ? 'opacity-50' : ''}`} />;
                    } else if (isSelected) {
                      bgColor = 'bg-red-100';
                      borderColor = 'border-red-500';
                      textColor = 'text-red-900';
                      icon = <X className="w-5 h-5 text-red-600 flex-shrink-0" />;
                    }
                  } else if (isSelected) {
                    bgColor = 'bg-blue-100 hover:bg-blue-200';
                    borderColor = 'border-blue-400';
                  }
                }

                return (
                  <button
                    key={answer.label}
                    onClick={() => handleAnswerSelect(answer.label)}
                    disabled={flashMode || (quizMode !== 'exam' && isSubmitted)}
                    className={`w-full text-left p-4 rounded-lg border-2 transition flex items-start gap-3 ${bgColor} ${borderColor} ${textColor} ${
                      flashMode || (quizMode !== 'exam' && isSubmitted) ? 'cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <span className="font-semibold flex-shrink-0">{answer.label}.</span>
                    <span className="flex-1">{answer.text}</span>
                    {icon}
                  </button>
                );
              })}
            </div>

            {shouldShowExplanation && hasExplanation && (
              <div className="mt-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
                <div className="flex items-start gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-blue-900 mb-1">Explanation:</p>
                    <p className="text-blue-800 text-sm leading-relaxed">{currentQuestion.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            {showExplButton && !shouldShowExplanation && (
              <button
                onClick={() => toggleExplanation(questionId)}
                className="mt-4 w-full bg-blue-100 text-blue-700 py-3 rounded-lg hover:bg-blue-200 transition flex items-center justify-center gap-2 min-h-[44px] font-medium"
              >
                <BookOpen className="w-5 h-5" />
                Show Explanation
              </button>
            )}
          </div>

          <div className="flex gap-2 mb-4 flex-shrink-0">
            <button
              onClick={goToPrev}
              disabled={currentIndex === 0}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Previous</span>
              <span className="sm:hidden">Prev</span>
            </button>
            <button
              onClick={goToNext}
              disabled={currentIndex === filteredQuestions.length - 1}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
            >
              <span className="hidden sm:inline">Next</span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={resetQuiz}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-2 min-h-[44px]"
            >
              <RotateCcw className="w-5 h-5" />
              Reset
            </button>
            <button
              onClick={handleShowResults}
              className="flex-1 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition min-h-[44px]"
            >
              Show Results ({score.correct}/{questions.length})
            </button>
          </div>
        </div>
      </div>

      {!showResults && questions.length > 0 && (
        <div className="fixed bottom-4 right-4 bg-white rounded-xl shadow-lg p-3 border-2 border-indigo-200 z-40">
          <div className="flex flex-col gap-1 text-xs sm:text-sm font-semibold">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-green-700">{score.correct}</span>
            </div>
            {quizMode !== 'exam' && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span className="text-red-700">{wrongCount}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              <span className="text-gray-700">{unansweredCount}</span>
            </div>
          </div>
        </div>
      )}

      {showNavigator && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50" onClick={() => setShowNavigator(false)}>
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[85vh] sm:max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
              <h3 className="text-lg sm:text-xl font-bold">Navigate to Question</h3>
              <button
                onClick={() => setShowNavigator(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition min-w-[44px] min-h-[44px]"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
            <div className="p-3 sm:p-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {filteredQuestions.map((q, idx) => {
                  const isAnswered = submitted[q.id];
                  const isCurrent = idx === currentIndex;
                  const isMarkedQ = markedQuestions.has(q.id);
                  const isWrong = isAnswered && !isCorrect(q.id);
                  const isCorrectQ = isAnswered && isCorrect(q.id);
                  
                  let buttonColor = 'bg-gray-100 text-gray-700 hover:bg-gray-200';
                  if (isCurrent) {
                    buttonColor = 'bg-indigo-600 text-white';
                  } else if (isCorrectQ) {
                    buttonColor = 'bg-green-100 text-green-800 hover:bg-green-200';
                  } else if (isWrong) {
                    buttonColor = 'bg-red-100 text-red-800 hover:bg-red-200';
                  }
                  
                  return (
                    <button
                      key={q.id}
                      onClick={() => navigateToQuestion(idx)}
                      className={`p-2.5 sm:p-3 rounded-lg font-semibold transition min-h-[44px] relative text-sm sm:text-base ${buttonColor} ${
                        isMarkedQ ? 'ring-2 ring-yellow-400' : ''
                      }`}
                    >
                      {idx + 1}
                      {isMarkedQ && (
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400 absolute top-0.5 right-0.5 sm:top-1 sm:right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showStats && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowStats(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 sm:p-6 border-b flex justify-between items-center flex-shrink-0">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Thống kê làm bài</h2>
                <p className="text-sm text-gray-600 mt-1">Lịch sử {quizHistory.length} bài gần nhất</p>
              </div>
              <div className="flex gap-2">
                {quizHistory.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium"
                  >
                    Xóa lịch sử
                  </button>
                )}
                <button
                  onClick={() => setShowStats(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              {quizHistory.length === 0 ? (
                <div className="text-center py-12">
                  <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Chưa có lịch sử làm bài</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quizHistory.map((entry, index) => {
                    const scorePercent = ((entry.correctAnswers / entry.totalQuestions) * 100).toFixed(1);
                    const isPassed = entry.passed === true;
                    const isFailed = entry.passed === false;
                    
                    return (
                      <div key={entry.id} className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-4 border-2 border-gray-200 hover:border-indigo-300 transition">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="bg-indigo-100 rounded-full p-2">
                              <Award className="w-5 h-5 text-indigo-600" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-800">{getModeLabel(entry.mode, entry.batch)}</h3>
                              <p className="text-xs text-gray-500">
                                {new Date(entry.date).toLocaleString('vi-VN')}
                              </p>
                            </div>
                          </div>
                          
                          {entry.mode === 'exam' && (
                            <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                              isPassed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {isPassed ? '✅ PASS' : '❌ FAIL'}
                            </div>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                          <div className="bg-white rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-indigo-600">{entry.correctAnswers}</div>
                            <div className="text-xs text-gray-600">Đúng</div>
                          </div>
                          <div className="bg-white rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-red-600">{entry.wrongAnswers}</div>
                            <div className="text-xs text-gray-600">Sai</div>
                          </div>
                          <div className="bg-white rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-purple-600">{scorePercent}%</div>
                            <div className="text-xs text-gray-600">Điểm</div>
                          </div>
                          <div className="bg-white rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-gray-600 flex items-center justify-center gap-1">
                              <Clock className="w-4 h-4" />
                              {formatTime(entry.timeSpent)}
                            </div>
                            <div className="text-xs text-gray-600">Thời gian</div>
                          </div>
                        </div>
                        
                        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                            style={{ width: `${scorePercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}