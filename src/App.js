import React, { useState, useEffect, useRef } from 'react';
import { Upload, Play, Pause, RotateCcw, Star, Filter, Zap, ChevronLeft, ChevronRight, BookOpen, List, X } from 'lucide-react';

export default function QuizApp() {
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [submitted, setSubmitted] = useState({});
  
  const [flashMode, setFlashMode] = useState(false);
  
  const [autoPlay, setAutoPlay] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(2);
  const autoPlayTimer = useRef(null);
  
  const [markedQuestions, setMarkedQuestions] = useState(new Set());
  const [reviewMode, setReviewMode] = useState(false);
  
  const [showExplanation, setShowExplanation] = useState({});
  
  const [showAllExplanations, setShowAllExplanations] = useState(false);
  
  const [showNavigator, setShowNavigator] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('markedQuestions');
    if (saved) {
      setMarkedQuestions(new Set(JSON.parse(saved)));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('markedQuestions', JSON.stringify([...markedQuestions]));
  }, [markedQuestions]);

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
          setQuestions(data);
          setCurrentIndex(0);
          setSelectedAnswers({});
          setShowResults(false);
          setSubmitted({});
          setAutoPlay(false);
          setReviewMode(false);
          setShowExplanation({});
          setShowAllExplanations(false);
        } catch (error) {
          alert('File JSON không hợp lệ!');
        }
      };
      reader.readAsText(file);
    }
  };

  const getFilteredQuestions = () => {
    if (reviewMode) {
      return questions.filter(q => markedQuestions.has(q.id));
    }
    return questions;
  };

  const filteredQuestions = getFilteredQuestions();
  const currentQuestion = filteredQuestions[currentIndex];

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
    if (submitted[currentQuestion.id]) return;

    const questionId = currentQuestion.id;
    
    if (currentQuestion.is_multi) {
      const current = selectedAnswers[questionId] || [];
      let newSelection;
      
      if (current.includes(label)) {
        newSelection = current.filter(a => a !== label);
      } else {
        if (current.length < currentQuestion.num_required) {
          newSelection = [...current, label];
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
      }
    } else {
      setSelectedAnswers({
        ...selectedAnswers,
        [questionId]: [label]
      });
      
      setSubmitted({
        ...submitted,
        [questionId]: true
      });
    }
  };

  const isCorrect = (questionId) => {
    const question = questions.find(q => q.id === questionId);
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
    setShowAllExplanations(false);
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

  const score = getScore();

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
          <Upload className="w-14 h-14 sm:w-16 sm:h-16 text-indigo-600 mx-auto mb-4" />
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Quiz Speed Memorizer</h1>
          <p className="text-sm sm:text-base text-gray-600 mb-6">Upload JSON file to start</p>
          <label className="cursor-pointer inline-block bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition min-h-[44px] flex items-center justify-center">
            Choose JSON file
            <input 
              type="file" 
              accept=".json" 
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-2xl w-full">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6">Results</h2>
          <div className="text-center mb-8">
            <div className="text-5xl sm:text-6xl font-bold text-indigo-600 mb-2">
              {score.correct}/{score.total}
            </div>
            <p className="text-lg sm:text-xl text-gray-600">
              Score: {((score.correct / score.total) * 100).toFixed(1)}%
            </p>
          </div>
          
          <div className="space-y-3 mb-8 max-h-[50vh] sm:max-h-96 overflow-y-auto">
            {questions.map((q) => {
              if (!submitted[q.id]) return null;
              const correct = isCorrect(q.id);
              return (
                <div key={q.id} className={`p-3 rounded-lg border ${correct ? 'bg-green-50 border-green-400' : 'bg-red-50 border-red-400'}`}>
                  <p className="font-semibold text-sm">{q.id}</p>
                  <p className="text-xs text-gray-600 mb-1">{(selectedAnswers[q.id] || []).join(', ')}</p>
                  {!correct && (
                    <p className="text-xs text-green-700">Correct: {q.correct_answers.join(', ')}</p>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={resetQuiz}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-2 min-h-[44px]"
          >
            <RotateCcw className="w-5 h-5" />
            Retry
          </button>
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

  const questionId = currentQuestion.id;
  const selected = selectedAnswers[questionId] || [];
  const isSubmitted = submitted[questionId];
  const isMarked = markedQuestions.has(questionId);
  const hasExplanation = currentQuestion.explanation && currentQuestion.explanation.trim().length > 0;
  const showExplButton = hasExplanation && (flashMode || isSubmitted);
  const shouldShowExplanation = showAllExplanations || showExplanation[questionId];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-3 sm:p-4 pb-safe">
      <div className="max-w-4xl mx-auto py-4 sm:py-8">
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6">
          
          <div className="mb-4 pb-4 border-b overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 min-w-max snap-x snap-mandatory pb-1">
              <button
                onClick={() => setFlashMode(!flashMode)}
                className={`px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg font-medium transition flex items-center gap-2 snap-start flex-shrink-0 min-h-[44px] ${
                  flashMode ? 'bg-yellow-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">Flash {flashMode ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={() => setAutoPlay(!autoPlay)}
                className={`px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg font-medium transition flex items-center gap-2 snap-start flex-shrink-0 min-h-[44px] ${
                  autoPlay ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {autoPlay ? <Pause className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play className="w-4 h-4 sm:w-5 sm:h-5" />}
                <span className="text-sm sm:text-base">{autoPlay ? 'Pause' : 'Play'}</span>
              </button>

              <div className="flex items-center gap-1 bg-gray-200 rounded-lg px-2 snap-start flex-shrink-0 min-h-[44px]">
                <button
                  onClick={() => setPlaySpeed(Math.max(1, playSpeed - 0.5))}
                  className="px-2 py-1 text-gray-700 hover:bg-gray-300 rounded min-w-[32px] min-h-[32px]"
                >
                  −
                </button>
                <span className="px-2 text-sm font-medium whitespace-nowrap">{playSpeed}s</span>
                <button
                  onClick={() => setPlaySpeed(Math.min(5, playSpeed + 0.5))}
                  className="px-2 py-1 text-gray-700 hover:bg-gray-300 rounded min-w-[32px] min-h-[32px]"
                >
                  +
                </button>
              </div>

              <button
                onClick={() => {
                  setReviewMode(!reviewMode);
                  setCurrentIndex(0);
                  setAutoPlay(false);
                }}
                className={`px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg font-medium transition flex items-center gap-2 snap-start flex-shrink-0 min-h-[44px] ${
                  reviewMode ? 'bg-purple-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Filter className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">{reviewMode ? `Marked (${markedQuestions.size})` : 'All'}</span>
              </button>

              <button
                onClick={() => setShowAllExplanations(!showAllExplanations)}
                className={`px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg font-medium transition flex items-center gap-2 snap-start flex-shrink-0 min-h-[44px] ${
                  showAllExplanations ? 'bg-cyan-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">Expl {showAllExplanations ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={() => setShowNavigator(true)}
                className="px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg font-medium transition flex items-center gap-2 bg-gray-200 text-gray-700 hover:bg-gray-300 snap-start flex-shrink-0 min-h-[44px]"
              >
                <List className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">Questions</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 sm:gap-0 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800">{currentQuestion.id}</h2>
              <p className="text-xs sm:text-sm text-gray-500">
                {currentIndex + 1} / {filteredQuestions.length}
                {reviewMode && ' (Marked only)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!flashMode && <p className="text-xs sm:text-sm text-gray-600">Correct: {score.correct}</p>}
              <button
                onClick={() => toggleMark(questionId)}
                className={`p-2.5 sm:p-2 rounded-lg transition min-h-[44px] min-w-[44px] flex items-center justify-center ${
                  isMarked ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                }`}
                title={isMarked ? 'Unmark' : 'Mark for review'}
              >
                <Star className="w-5 h-5 sm:w-6 sm:h-6" fill={isMarked ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{ width: `${((currentIndex + 1) / filteredQuestions.length) * 100}%` }}
            ></div>
          </div>

          <div className="mb-4">
            <p className="text-base sm:text-lg text-gray-800 leading-relaxed">{currentQuestion.question}</p>
            {currentQuestion.is_multi && !flashMode && (
              <p className="text-sm text-indigo-600 font-medium mt-2">
                Select {currentQuestion.num_required} answers ({selected.length}/{currentQuestion.num_required})
              </p>
            )}
          </div>

          <div className="space-y-2.5 sm:space-y-2 mb-4">
            {currentQuestion.answers.map((answer) => {
              const isSelected = selected.includes(answer.label);
              const isCorrectAnswer = currentQuestion.correct_answers.includes(answer.label);
              
              const showAsCorrect = flashMode ? isCorrectAnswer : (isSubmitted && isCorrectAnswer);
              const showAsWrong = !flashMode && isSubmitted && isSelected && !isCorrectAnswer;

              return (
                <button
                  key={answer.label}
                  onClick={() => handleAnswerSelect(answer.label)}
                  disabled={flashMode || isSubmitted}
                  className={`w-full text-left p-3.5 sm:p-3 rounded-lg border-2 transition min-h-[52px] ${
                    showAsCorrect ? 'bg-green-100 border-green-500 font-semibold' :
                    showAsWrong ? 'bg-red-100 border-red-400' :
                    isSelected ? 'bg-indigo-50 border-indigo-500' :
                    'bg-white border-gray-200 hover:border-indigo-300'
                  } ${flashMode || isSubmitted ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span className="font-bold text-gray-700 text-sm sm:text-base">{answer.label}.</span>{' '}
                  <span className="text-sm sm:text-base leading-relaxed">{answer.text}</span>
                </button>
              );
            })}
          </div>

          {showExplButton && (
            <div className="mb-4">
              <button
                onClick={() => toggleExplanation(questionId)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition border border-blue-200 min-h-[44px]"
              >
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">{showExplanation[questionId] ? 'Ẩn giải thích' : 'Giải thích'}</span>
              </button>
              
              {shouldShowExplanation && hasExplanation && (
                <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                  <p className="text-sm sm:text-base text-gray-800 italic leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          )}

          {!showExplButton && showAllExplanations && hasExplanation && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm sm:text-base text-gray-800 italic leading-relaxed">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={goToPrev}
              disabled={currentIndex === 0}
              className="px-3 sm:px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <button
              onClick={goToNext}
              disabled={currentIndex >= filteredQuestions.length - 1}
              className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium min-h-[44px] flex items-center justify-center gap-2"
            >
              <span className="text-sm sm:text-base">Next</span>
              <ChevronRight className="w-5 h-5" />
            </button>

            {!flashMode && currentIndex === filteredQuestions.length - 1 && Object.keys(submitted).length > 0 && (
              <button
                onClick={() => setShowResults(true)}
                className="px-4 sm:px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium min-h-[44px] text-sm sm:text-base"
              >
                Results
              </button>
            )}
          </div>
        </div>
      </div>

      {showNavigator && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto" onClick={() => setShowNavigator(false)}>
          <div className="bg-white rounded-2xl shadow-2xl p-5 sm:p-6 max-w-3xl w-full my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 sticky top-0 bg-white z-10 pb-2">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800">Question Navigator</h3>
              <button
                onClick={() => setShowNavigator(false)}
                className="p-2.5 rounded-lg hover:bg-gray-100 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5 sm:gap-2 max-h-[60vh] overflow-y-auto pb-2">
              {filteredQuestions.map((q, idx) => {
                const qId = q.id;
                const isCurrentQ = idx === currentIndex;
                const isSubmittedQ = submitted[qId];
                const isCorrectQ = isSubmittedQ && isCorrect(qId);
                const isWrongQ = isSubmittedQ && !isCorrect(qId);
                const isMarkedQ = markedQuestions.has(qId);

                return (
                  <button
                    key={qId}
                    onClick={() => navigateToQuestion(idx)}
                    className={`p-3.5 sm:p-3 rounded-lg font-semibold text-sm sm:text-base transition border-2 min-h-[56px] sm:min-h-[52px] ${
                      isCurrentQ ? 'ring-2 ring-indigo-500 ring-offset-2' : ''
                    } ${
                      isCorrectQ ? 'bg-green-100 border-green-500 text-green-800' :
                      isWrongQ ? 'bg-red-100 border-red-500 text-red-800' :
                      isMarkedQ ? 'bg-yellow-50 border-yellow-400 text-gray-800' :
                      'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-sm sm:text-base">{q.id}</span>
                      {isMarkedQ && <Star className="w-3.5 h-3.5 sm:w-3 sm:h-3" fill="currentColor" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}