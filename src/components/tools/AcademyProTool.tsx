import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Headphones,
  Languages,
  PenTool,
  Printer,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import {
  buildCefrMock35,
  buildDtmSatMock30,
  buildIeltsListening40,
  buildIeltsReading40,
  type FullMockExam,
  type MockTestNumber,
} from '../../utils/academyMocks';

interface AcademyProToolProps {
  preset?: string;
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

type AcademyTrack = 'ielts' | 'cefr' | 'dtm-sat' | 'certificates' | 'languages' | 'grant';
type IeltsSection = 'reading40' | 'listening40' | 'writing';

interface AcademyAiFeedback {
  title: string;
  scoreLabel: string;
  summary: string;
  steps: string[];
  feedbackPoints: string[];
  improvedSample: string;
}

const IELTS_WRITING_PROMPTS = [
  'Some universities now offer entire degree programs online at lower tuition. Do the advantages of online higher education outweigh the disadvantages? Write at least 180 words with clear examples.',
  'Many cities are replacing car lanes with shaded pedestrian plazas and cycle networks. Discuss both short-term trade-offs and long-term civic benefits.',
  'Rapid automation in logistics and manufacturing has raised productivity while displacing routine jobs. Who should bear primary responsibility for workforce retraining: governments or corporations?',
];

const GRANT_CHALLENGES = [
  {
    q: 'A research team splits 120 solar sensors across Lab A and Lab B. If Lab A starts with twice as many as Lab B, and 15 are moved from A to B, how many sensors does Lab B now have?',
    options: ['45', '55', '65', '70'],
    correct: 1,
    explain: 'Initially B = 40, A = 80 (sum 120, A = 2B). Moving 15 gives B = 40 + 15 = 55.',
  },
  {
    q: 'All recipients of the National STEM Fellowship publish an open dataset. Maya published an open dataset, and Tariq received the National STEM Fellowship. Which statement MUST be true?',
    options: [
      'Maya received the National STEM Fellowship',
      'Tariq published an open dataset',
      'Neither published a paper',
      'Both won the same grant year',
    ],
    correct: 1,
    explain: 'Fellowship -> Open Dataset. Tariq holds the fellowship, so he necessarily published an open dataset.',
  },
  {
    q: 'Quantitative Olympiad: If 3^(x + 1) = 81^(x - 2), what is the value of x?',
    options: ['2', '3', '4', '5'],
    correct: 1,
    explain: 'Rewrite 81 as 3^4 -> 3^(x + 1) = 3^(4x - 8). Equate exponents: x + 1 = 4x - 8 -> x = 3.',
  },
];

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function estimateGradeBadge(exam: FullMockExam, correct: number, total: number): string {
  const pct = total > 0 ? correct / total : 0;
  if (exam.examType === 'ielts-reading' || exam.examType === 'ielts-listening') {
    const band = Math.max(3.5, Math.min(9.0, Math.round((3.5 + pct * 5.5) * 2) / 2));
    return `Estimated Band ${band.toFixed(1)} (${correct}/${total})`;
  }
  if (exam.examType === 'cefr') {
    const status = pct >= 0.8 ? 'Distinction Pass' : pct >= 0.6 ? 'Pass' : 'Needs Review';
    return `${status} · ${Math.round(pct * 100)}% (${correct}/${total})`;
  }
  if (exam.examType === 'sat') {
    const satScore = Math.round((400 + pct * 1200) / 10) * 10;
    return `Est. SAT Score ${satScore} / 1600 (${correct}/${total})`;
  }
  const dtmPoints = (pct * 189).toFixed(1);
  return `Est. DTM Score ${dtmPoints} / 189.0 (${correct}/${total})`;
}

interface FullMockExamRunnerProps {
  exam: FullMockExam;
  isDark: boolean;
  onSaveCreation?: (title: string, summary: string) => void;
}

const FullMockExamRunner: React.FC<FullMockExamRunnerProps> = ({ exam, isDark, onSaveCreation }) => {
  const [phase, setPhase] = useState<'ready' | 'running' | 'submitted'>('ready');
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [speakingSectionIdx, setSpeakingSectionIdx] = useState<number | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [aiQuestionHelp, setAiQuestionHelp] = useState<Record<number, string>>({});
  const [aiHelpBusy, setAiHelpBusy] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Reset when exam definition changes (e.g. CEFR level or DTM <-> SAT switch)
  useEffect(() => {
    setPhase('ready');
    setSecondsLeft(exam.durationMinutes * 60);
    setCurrentIdx(0);
    setAnswers({});
    setSpeakingSectionIdx(null);
    setShowTranscript(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [exam]);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhase('submitted');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingSectionIdx(null);
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const playSectionAudio = async (sectionIdx: number, script: string) => {
    if (speakingSectionIdx === sectionIdx) {
      stopAudio();
      return;
    }
    stopAudio();
    setSpeakingSectionIdx(sectionIdx);

    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: script, voice: 'Kore' }),
      });
      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audio.playbackRate = speechRate;
          audio.onended = () => setSpeakingSectionIdx(null);
          audioRef.current = audio;
          await audio.play();
          return;
        }
      }
    } catch {
      // Fall back smoothly to Web Speech API
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(script);
      utter.lang = 'en-US';
      utter.rate = speechRate;
      utter.onend = () => setSpeakingSectionIdx(null);
      utter.onerror = () => setSpeakingSectionIdx(null);
      window.speechSynthesis.speak(utter);
    } else {
      setSpeakingSectionIdx(null);
    }
  };

  const activeQuestion = exam.questions[currentIdx] ?? exam.questions[0];
  const activeSection = exam.sections[activeQuestion.sectionIndex] ?? exam.sections[0];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => exam.questions.reduce((sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0), 0),
    [answers, exam.questions]
  );

  const handleSubmitExam = () => {
    stopAudio();
    setPhase('submitted');
    const summary = estimateGradeBadge(exam, correctCount, exam.questions.length);
    onSaveCreation?.(exam.title, summary);
  };

  const handleStartExam = () => {
    setAnswers({});
    setCurrentIdx(0);
    setSecondsLeft(exam.durationMinutes * 60);
    setShowTranscript(false);
    setPhase('running');
  };

  const cardBg = isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900';
  const mutedText = isDark ? 'text-neutral-400' : 'text-stone-600';

  return (
    <div className={`rounded-2xl border p-5 space-y-5 ${cardBg}`}>
      {/* Header + Mandatory Countdown Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-800/40">
        <div>
          <h3 className="text-lg font-bold tracking-tight">{exam.title}</h3>
          <p className={`text-xs mt-0.5 ${mutedText}`}>{exam.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border ${
              secondsLeft <= 120 && phase === 'running'
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-400'
                : isDark
                  ? 'bg-[#07070A] border-neutral-700 text-orange-300'
                  : 'bg-stone-100 border-stone-300 text-stone-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatTimer(secondsLeft)}
          </div>
          {phase === 'ready' && (
            <button
              type="button"
              onClick={handleStartExam}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
            >
              Start Timed Mock ({exam.questions.length}Q)
            </button>
          )}
          {phase === 'running' && (
            <button
              type="button"
              onClick={handleSubmitExam}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 cursor-pointer"
            >
              Submit & Grade Exam ({answeredCount}/{exam.questions.length})
            </button>
          )}
          {phase === 'submitted' && (
            <button
              type="button"
              onClick={handleStartExam}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-neutral-700 hover:border-orange-400 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Mock
            </button>
          )}
        </div>
      </div>

      {phase === 'ready' ? (
        <div className={`rounded-2xl border p-6 space-y-4 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className={`rounded-xl p-3 border ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
              <div className={mutedText}>Questions</div>
              <div className="text-base font-bold mt-1">{exam.questions.length} Full Items</div>
            </div>
            <div className={`rounded-xl p-3 border ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
              <div className={mutedText}>Exam Timer</div>
              <div className="text-base font-bold mt-1">{exam.durationMinutes} Minutes</div>
            </div>
            <div className={`rounded-xl p-3 border ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
              <div className={mutedText}>Answer Policy</div>
              <div className="text-base font-bold mt-1">Revealed After Submit</div>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="font-semibold">Exam Sections Included:</div>
            {exam.sections.map((sec, idx) => (
              <div key={idx} className={mutedText}>
                • {sec.title}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleStartExam}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
          >
            Begin Exam Now
          </button>
        </div>
      ) : (
        <>
          {phase === 'submitted' && (
            <div
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                isDark ? 'bg-emerald-950/35 border-emerald-500/40' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div>
                <div className="text-xs uppercase tracking-wider font-bold text-emerald-400">
                  Exam Graded & Answer Key Unlocked
                </div>
                <div className="text-lg font-extrabold mt-0.5">
                  {estimateGradeBadge(exam, correctCount, exam.questions.length)}
                </div>
              </div>
              <div className="text-xs">
                Answered {answeredCount} of {exam.questions.length} questions · Click any number in the JumpTo grid below to inspect explanations.
              </div>
            </div>
          )}

          {/* Main Split View: Reading Passage / Audio Player (left) + Active Question (right) */}
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr] items-start">
            <div className={`rounded-2xl border p-4 space-y-3 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-orange-400">
                    {activeSection.title}
                  </div>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>{activeSection.instructions}</p>
                </div>
              </div>

              {activeSection.audioScript && (
                <div className={`rounded-xl border p-3.5 space-y-2.5 ${isDark ? 'bg-[#0C0C10] border-neutral-800' : 'bg-white border-stone-200'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => playSectionAudio(activeQuestion.sectionIndex, activeSection.audioScript!)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                        speakingSectionIdx === activeQuestion.sectionIndex
                          ? 'bg-rose-500 text-white'
                          : 'bg-orange-500 text-black hover:bg-orange-400'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {speakingSectionIdx === activeQuestion.sectionIndex
                        ? 'Stop Audio Track'
                        : `Play Audio Track (Part ${activeQuestion.sectionIndex + 1})`}
                    </button>

                    <div className="flex items-center gap-1 text-[11px]">
                      {[0.85, 1.0, 1.15].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setSpeechRate(rate)}
                          className={`px-2 py-1 rounded-lg border cursor-pointer ${
                            speechRate === rate
                              ? 'bg-orange-500/20 border-orange-400 text-orange-300 font-bold'
                              : isDark
                                ? 'border-neutral-700 text-neutral-400'
                                : 'border-stone-300 text-stone-600'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {phase === 'submitted' && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowTranscript((v) => !v)}
                        className="text-[11px] font-semibold text-orange-400 hover:underline cursor-pointer"
                      >
                        {showTranscript ? 'Hide Audio Transcript' : 'Show Audio Transcript (Post-Exam Review)'}
                      </button>
                      {showTranscript && (
                        <p className={`mt-2 text-xs leading-relaxed p-2.5 rounded-lg ${isDark ? 'bg-[#07070A] text-neutral-300' : 'bg-stone-100 text-stone-800'}`}>
                          {activeSection.audioScript}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeSection.passageText && (
                <div className={`max-h-[380px] overflow-y-auto pr-2 text-sm leading-relaxed space-y-3 whitespace-pre-line ${isDark ? 'text-neutral-200' : 'text-stone-800'}`}>
                  {activeSection.passageText}
                </div>
              )}

              {!activeSection.passageText && !activeSection.audioScript && (
                <div className={`text-xs leading-relaxed p-3 rounded-xl border ${isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300' : 'bg-white border-stone-200 text-stone-700'}`}>
                  Solve the question directly on the right. Use the numbered JumpTo palette below to navigate freely between all {exam.questions.length} exam items before submitting.
                </div>
              )}
            </div>

            {/* Active Question Card */}
            <div className={`rounded-2xl border p-4 space-y-4 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-orange-400">
                  Question {activeQuestion.id} of {exam.questions.length}
                </span>
                <span className={mutedText}>
                  {answers[activeQuestion.id] !== undefined ? 'Answered' : 'Unanswered'}
                </span>
              </div>

              <div className="text-sm font-semibold leading-snug">{activeQuestion.question}</div>

              <div className="space-y-2">
                {activeQuestion.options.map((opt, optIdx) => {
                  const isSelected = answers[activeQuestion.id] === optIdx;
                  const isCorrect = activeQuestion.correctIndex === optIdx;

                  let btnStyle = isDark
                    ? 'bg-[#0C0C10] border-neutral-800 hover:border-orange-500/60 text-neutral-200'
                    : 'bg-white border-stone-200 hover:border-orange-600 text-stone-800';

                  if (phase === 'running' && isSelected) {
                    btnStyle = 'bg-orange-500/20 border-orange-400 text-orange-200 font-semibold';
                  } else if (phase === 'submitted') {
                    if (isCorrect) {
                      btnStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold';
                    } else if (isSelected && !isCorrect) {
                      btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-300';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={phase === 'submitted'}
                      onClick={() => setAnswers((prev) => ({ ...prev, [activeQuestion.id]: optIdx }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition cursor-pointer disabled:cursor-default ${btnStyle}`}
                    >
                      <span>
                        <strong className="mr-2">{String.fromCharCode(65 + optIdx)}.</strong>
                        {opt}
                      </span>
                      {phase === 'submitted' && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {phase === 'submitted' && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {phase === 'submitted' && (
                <div className={`text-xs rounded-xl border p-3 space-y-2 leading-relaxed ${isDark ? 'bg-[#0C0C10] border-neutral-700 text-neutral-300' : 'bg-white border-stone-300 text-stone-700'}`}>
                  <div>
                    <strong>Explanation:</strong> {activeQuestion.explanation}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={aiHelpBusy}
                      onClick={async () => {
                        setAiHelpBusy(true);
                        try {
                          const pickedIdx = answers[activeQuestion.id];
                          const res = await fetch('/api/ai/academy', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              track: exam.examType.includes('cefr') ? 'cefr' : exam.examType,
                              task: 'explain-question',
                              prompt: activeQuestion.question,
                              contextText: `Correct option: "${activeQuestion.options[activeQuestion.correctIndex]}". Student chose: "${
                                pickedIdx !== undefined ? activeQuestion.options[pickedIdx] : 'Unanswered'
                              }". Base note: ${activeQuestion.explanation}`,
                            }),
                          });
                          const j = (await res.json()) as { summary?: string; steps?: string[] };
                          const text = [j.summary, ...(j.steps || [])].filter(Boolean).join(' • ');
                          if (text) {
                            setAiQuestionHelp((prev) => ({ ...prev, [activeQuestion.id]: text }));
                          }
                        } catch {
                          // fallback safely
                        } finally {
                          setAiHelpBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" />
                      {aiHelpBusy ? 'Asking AI Tutor...' : 'Ask AI Tutor Why'}
                    </button>
                  </div>
                  {aiQuestionHelp[activeQuestion.id] && (
                    <div className="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-[11px] leading-relaxed text-orange-200">
                      {aiQuestionHelp[activeQuestion.id]}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 ${
                    isDark ? 'border-neutral-700 hover:border-orange-400' : 'border-stone-300 hover:border-orange-600'
                  }`}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= exam.questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 ${
                    isDark ? 'border-neutral-700 hover:border-orange-400' : 'border-stone-300 hover:border-orange-600'
                  }`}
                >
                  Next →
                </button>
              </div>
            </div>
          </div>

          {/* JumpTo Question Navigator Grid (1..N) */}
          <div className={`rounded-2xl border p-4 space-y-2.5 ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">JumpTo Question Palette (1–{exam.questions.length})</span>
              <span className={mutedText}>
                {answeredCount}/{exam.questions.length} Answered
              </span>
            </div>
            <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-14 gap-1.5">
              {exam.questions.map((q, idx) => {
                const isActive = idx === currentIdx;
                const isAns = answers[q.id] !== undefined;
                const isRight = phase === 'submitted' && answers[q.id] === q.correctIndex;
                const isWrong = phase === 'submitted' && isAns && !isRight;

                let cellClass = isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-400 hover:border-orange-500'
                  : 'bg-white border-stone-200 text-stone-600 hover:border-orange-600';

                if (phase === 'submitted') {
                  if (isRight) cellClass = 'bg-emerald-500/25 border-emerald-400 text-emerald-300 font-bold';
                  else if (isWrong) cellClass = 'bg-rose-500/25 border-rose-400 text-rose-300 font-bold';
                } else if (isAns) {
                  cellClass = 'bg-orange-500/25 border-orange-400 text-orange-200 font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-8 rounded-lg border text-[11px] font-mono cursor-pointer transition ${cellClass} ${
                      isActive ? 'ring-2 ring-orange-400 ring-offset-1 ring-offset-black' : ''
                    }`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const AcademyProTool: React.FC<AcademyProToolProps> = ({ preset = 'ielts', variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';

  const normalizePreset = (p: string): AcademyTrack => {
    if (p === 'cefr' || p === 'dtm-sat' || p === 'certificates' || p === 'languages' || p === 'grant') return p;
    return 'ielts';
  };

  const [track, setTrack] = useState<AcademyTrack>(() => normalizePreset(preset));
  useEffect(() => {
    setTrack(normalizePreset(preset));
  }, [preset]);

  // Multi-set Mock Test selector (Tests 1, 2, 3)
  const [testNumber, setTestNumber] = useState<MockTestNumber>(1);

  // IELTS state
  const [ieltsSection, setIeltsSection] = useState<IeltsSection>('reading40');
  const ieltsReadingExam = useMemo(() => buildIeltsReading40(testNumber), [testNumber]);
  const ieltsListeningExam = useMemo(() => buildIeltsListening40(testNumber), [testNumber]);
  const [ieltsPromptIdx, setIeltsPromptIdx] = useState(0);
  const [ieltsEssay, setIeltsEssay] = useState(
    'Online university programs expand access for working learners and international students by lowering housing costs and commute time. While laboratory-heavy disciplines still benefit from physical campuses, hybrid models with local maker hubs preserve mentorship while widening global enrollment.'
  );
  const [ieltsSeconds, setIeltsSeconds] = useState(2400);
  const [ieltsTimerRunning, setIeltsTimerRunning] = useState(false);

  // CEFR & DTM/SAT state
  const [cefrLevel, setCefrLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'>('B2');
  const cefrExam = useMemo(() => buildCefrMock35(cefrLevel, testNumber), [cefrLevel, testNumber]);
  const [dtmSatMode, setDtmSatMode] = useState<'dtm' | 'sat'>('dtm');
  const dtmSatExam = useMemo(() => buildDtmSatMock30(dtmSatMode, testNumber), [dtmSatMode, testNumber]);

  // AI grader state for Writing & Grant Essay
  const [aiFeedback, setAiFeedback] = useState<AcademyAiFeedback | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Languages Lab state
  const [langTarget, setLangTarget] = useState('English');
  const [langScenario, setLangScenario] = useState('University interview & research methodology explanation');
  const [ttsPhrase, setTtsPhrase] = useState('Could you clarify the evidence supporting your primary hypothesis?');
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const langAudioRef = useRef<HTMLAudioElement | null>(null);

  // Grant Prep state
  const [grantQIdx, setGrantQIdx] = useState(0);
  const [grantPicked, setGrantPicked] = useState<number | null>(null);
  const [grantEssaySeed, setGrantEssaySeed] = useState(
    'I built a neighborhood solar air-quality station using microcontrollers and published open telemetry for students.'
  );

  // Certificate Forge state
  const [certName, setCertName] = useState('Dilshod Karimov');
  const [certProgram, setCertProgram] = useState('IELTS Academic & Quantitative Honors');
  const [certScore, setCertScore] = useState('Band 8.0 · Distinction');
  const [certDate, setCertDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!ieltsTimerRunning) return;
    const id = window.setInterval(() => setIeltsSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [ieltsTimerRunning]);

  const wordCount = useMemo(
    () => ieltsEssay.trim().split(/\s+/).filter(Boolean).length,
    [ieltsEssay]
  );

  const runAiCoach = async (mode: string, prompt: string, contextText: string) => {
    setAiLoading(true);
    setAiError(null);
    setAiFeedback(null);
    try {
      const res = await fetch('/api/ai/academy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, prompt, level: cefrLevel, contextText }),
      });
      const data = (await res.json()) as Partial<AcademyAiFeedback> & { error?: string };
      if (!res.ok) throw new Error(data.error || 'AI grading request failed.');
      setAiFeedback({
        title: data.title || 'AI Assessment Report',
        scoreLabel: data.scoreLabel || 'Evaluated',
        summary: data.summary || '',
        steps: Array.isArray(data.steps) ? data.steps : [],
        feedbackPoints: Array.isArray(data.feedbackPoints) ? data.feedbackPoints : [],
        improvedSample: data.improvedSample || '',
      });
      onSaveCreation?.(data.title || 'Academy Report', data.scoreLabel || 'Graded');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to complete AI review.');
    } finally {
      setAiLoading(false);
    }
  };

  const speakPhrase = async () => {
    if (!ttsPhrase.trim() || ttsLoading) return;
    setTtsLoading(true);
    setTtsStatus(null);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: `${langTarget}: ${ttsPhrase}`, voice: 'Kore' }),
      });
      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          if (langAudioRef.current) langAudioRef.current.pause();
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          langAudioRef.current = audio;
          await audio.play();
          setTtsStatus('Playing neural audio.');
          setTtsLoading(false);
          return;
        }
      }
      throw new Error('Fallback to browser voice');
    } catch {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(ttsPhrase);
        u.lang =
          langTarget === 'Russian'
            ? 'ru-RU'
            : langTarget === 'Spanish'
              ? 'es-ES'
              : langTarget === 'French'
                ? 'fr-FR'
                : langTarget === 'German'
                  ? 'de-DE'
                  : langTarget === 'Japanese'
                    ? 'ja-JP'
                    : 'en-US';
        window.speechSynthesis.speak(u);
        setTtsStatus('Playing via browser speech synthesizer.');
      } else {
        setTtsStatus('Audio synthesis unavailable in this browser.');
      }
    } finally {
      setTtsLoading(false);
    }
  };

  const downloadCertificateSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820" viewBox="0 0 1200 820">
  <rect width="1200" height="820" fill="#07070A"/>
  <rect x="34" y="34" width="1132" height="752" rx="18" fill="none" stroke="#F97316" stroke-width="4"/>
  <rect x="52" y="52" width="1096" height="716" rx="12" fill="none" stroke="#FBBF24" stroke-width="1.5" stroke-opacity="0.5"/>
  <text x="600" y="138" text-anchor="middle" fill="#FB923C" font-family="Georgia,serif" font-size="22" letter-spacing="6">MELORD ACADEMY CREDENTIAL OF ACHIEVEMENT</text>
  <text x="600" y="235" text-anchor="middle" fill="#FAFAFA" font-family="Georgia,serif" font-size="56" font-weight="bold">${certName.replace(/</g, '')}</text>
  <text x="600" y="310" text-anchor="middle" fill="#D4D4D8" font-family="sans-serif" font-size="24">Successfully completed the rigorous assessment track:</text>
  <text x="600" y="375" text-anchor="middle" fill="#FBBF24" font-family="Georgia,serif" font-size="34" font-weight="bold">${certProgram.replace(/</g, '')}</text>
  <rect x="380" y="435" width="440" height="72" rx="14" fill="#0C0C10" stroke="#F97316" stroke-width="2"/>
  <text x="600" y="481" text-anchor="middle" fill="#FDBA74" font-family="monospace" font-size="28" font-weight="bold">${certScore.replace(/</g, '')}</text>
  <text x="240" y="660" text-anchor="middle" fill="#A3A3A3" font-family="monospace" font-size="18">Issued: ${certDate}</text>
  <text x="960" y="660" text-anchor="middle" fill="#A3A3A3" font-family="monospace" font-size="18">ID: MLD-${certDate.replace(/-/g, '')}-904</text>
</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${certName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-certificate.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onSaveCreation?.(`Certificate: ${certName}`, certProgram);
  };

  const trackTabs: Array<{ id: AcademyTrack; label: string; icon: React.ReactNode }> = [
    { id: 'ielts', label: 'IELTS (40Q + Writing)', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'cefr', label: 'CEFR A1–C2 (35Q)', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'dtm-sat', label: 'DTM & Digital SAT (30Q)', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'languages', label: 'Languages & TTS', icon: <Languages className="w-3.5 h-3.5" /> },
    { id: 'grant', label: 'Scholarship & Grant Prep', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'certificates', label: 'Certificate Forge', icon: <Award className="w-3.5 h-3.5" /> },
  ];

  const cardBg = isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900';
  const mutedText = isDark ? 'text-neutral-400' : 'text-stone-600';

  const renderMockSetBar = () => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`text-[11px] font-semibold mr-1 ${mutedText}`}>Mock Variant:</span>
      {([1, 2, 3] as const).map((num) => (
        <button
          key={num}
          type="button"
          onClick={() => setTestNumber(num)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            testNumber === num
              ? 'bg-orange-500 text-black border-orange-400'
              : isDark
                ? 'bg-[#07070A] border-neutral-800 text-neutral-300 hover:border-orange-400'
                : 'bg-stone-100 border-stone-200 text-stone-700 hover:border-orange-500'
          }`}
        >
          Test {num}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Standalone Studio Switcher */}
      <div className="flex flex-wrap gap-2">
        {trackTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setTrack(tab.id);
              setAiFeedback(null);
              setAiError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              track === tab.id
                ? 'bg-orange-500 text-black border-orange-400'
                : isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-300 hover:border-orange-500/60'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-orange-600'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TRACK 1: IELTS FULL SUITE (40Q Reading, 40Q Listening, Timed Essay Grader) */}
      {track === 'ielts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'reading40' as const, label: 'Full Reading Mock (40Q · 60m)', icon: <FileText className="w-3.5 h-3.5" /> },
                { id: 'listening40' as const, label: 'Full Listening Mock (40Q Audio · 30m)', icon: <Headphones className="w-3.5 h-3.5" /> },
                { id: 'writing' as const, label: 'Task 2 Writing + Band 9 AI Grader', icon: <PenTool className="w-3.5 h-3.5" /> },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setIeltsSection(sub.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    ieltsSection === sub.id
                      ? isDark
                        ? 'bg-neutral-900 border-orange-400 text-orange-300'
                        : 'bg-stone-900 border-stone-900 text-white'
                      : isDark
                        ? 'bg-[#07070A] border-neutral-800 text-neutral-400'
                        : 'bg-stone-100 border-stone-200 text-stone-700'
                  }`}
                >
                  {sub.icon}
                  {sub.label}
                </button>
              ))}
            </div>

            {ieltsSection !== 'writing' && renderMockSetBar()}
          </div>

          {ieltsSection === 'reading40' && (
            <FullMockExamRunner exam={ieltsReadingExam} isDark={isDark} onSaveCreation={onSaveCreation} />
          )}

          {ieltsSection === 'listening40' && (
            <FullMockExamRunner exam={ieltsListeningExam} isDark={isDark} onSaveCreation={onSaveCreation} />
          )}

          {ieltsSection === 'writing' && (
            <div className={`rounded-2xl border p-5 space-y-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {IELTS_WRITING_PROMPTS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setIeltsPromptIdx(idx)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        ieltsPromptIdx === idx
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : isDark
                            ? 'border-neutral-700 text-neutral-400'
                            : 'border-stone-300 text-stone-600'
                      }`}
                    >
                      Task 2 Prompt #{idx + 1}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-orange-400">{formatTimer(ieltsSeconds)}</span>
                  <button
                    type="button"
                    onClick={() => setIeltsTimerRunning((r) => !r)}
                    className="px-2.5 py-1 rounded-lg border border-neutral-700 hover:border-orange-400 cursor-pointer"
                  >
                    {ieltsTimerRunning ? 'Pause' : 'Start 40m Timer'}
                  </button>
                </div>
              </div>

              <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
                {IELTS_WRITING_PROMPTS[ieltsPromptIdx]}
              </div>

              <textarea
                rows={7}
                value={ieltsEssay}
                onChange={(e) => setIeltsEssay(e.target.value)}
                placeholder="Write your IELTS Academic Task 2 essay..."
                className={`w-full rounded-xl border p-3.5 text-sm leading-relaxed outline-none ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`text-xs ${mutedText}`}>
                  Word Count: <strong>{wordCount}</strong> / 250 target words
                </span>
                <button
                  type="button"
                  disabled={aiLoading || wordCount < 15}
                  onClick={() => runAiCoach('ielts-writing', IELTS_WRITING_PROMPTS[ieltsPromptIdx], ieltsEssay)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Grading Rubric...' : 'Grade Essay (Band 0–9)'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TRACK 2: CEFR STANDALONE (A1-C2 Level Picker + Full 35Q Mock) */}
      {track === 'cefr' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
            <div>
              <div className="text-sm font-bold">Select Target CEFR Level &amp; Exam Set</div>
              <div className={`text-xs ${mutedText}`}>Each level offers 3 distinct 35-Question Listening, Reading &amp; Grammar Mock Tests</div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setCefrLevel(lvl)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      cefrLevel === lvl
                        ? 'bg-orange-500 text-black border-orange-400'
                        : isDark
                          ? 'bg-[#07070A] border-neutral-800 text-neutral-300'
                          : 'bg-stone-100 border-stone-200 text-stone-700'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {renderMockSetBar()}
            </div>
          </div>

          <FullMockExamRunner exam={cefrExam} isDark={isDark} onSaveCreation={onSaveCreation} />
        </div>
      )}

      {/* TRACK 3: UZBEKISTAN DTM & DIGITAL SAT STANDALONE */}
      {track === 'dtm-sat' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
            <div>
              <div className="text-sm font-bold">Exam Standard &amp; Mock Test Variant</div>
              <div className={`text-xs ${mutedText}`}>Switch between Uzbekistan State DTM (30Q) and Digital SAT (30Q) across Tests 1–3</div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDtmSatMode('dtm')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    dtmSatMode === 'dtm'
                      ? 'bg-orange-500 text-black border-orange-400'
                      : isDark
                        ? 'bg-[#07070A] border-neutral-800 text-neutral-300'
                        : 'bg-stone-100 border-stone-200 text-stone-700'
                  }`}
                >
                  Uzbekistan DTM (30Q)
                </button>
                <button
                  type="button"
                  onClick={() => setDtmSatMode('sat')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    dtmSatMode === 'sat'
                      ? 'bg-orange-500 text-black border-orange-400'
                      : isDark
                        ? 'bg-[#07070A] border-neutral-800 text-neutral-300'
                        : 'bg-stone-100 border-stone-200 text-stone-700'
                  }`}
                >
                  Digital SAT (30Q)
                </button>
              </div>
              {renderMockSetBar()}
            </div>
          </div>

          <FullMockExamRunner exam={dtmSatExam} isDark={isDark} onSaveCreation={onSaveCreation} />
        </div>
      )}

      {/* TRACK 4: LANGUAGES & NEURAL PRONUNCIATION */}
      {track === 'languages' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${cardBg}`}>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1.5">Target Language</label>
              <select
                value={langTarget}
                onChange={(e) => setLangTarget(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              >
                {['English', 'Uzbek', 'Russian', 'Spanish', 'French', 'German', 'Japanese', 'Korean', 'Arabic'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1.5">Conversation Scenario</label>
              <input
                type="text"
                value={langScenario}
                onChange={(e) => setLangScenario(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold block">Pronunciation &amp; TTS Practice Phrase</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={ttsPhrase}
                onChange={(e) => setTtsPhrase(e.target.value)}
                className={`flex-1 min-w-[220px] rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
              <button
                type="button"
                onClick={speakPhrase}
                disabled={ttsLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {ttsLoading ? 'Synthesizing...' : 'Pronounce Aloud'}
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => runAiCoach('language-lesson', `${langTarget} · ${langScenario}`, ttsPhrase)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-orange-500/50 hover:bg-orange-500/15 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate Scenario Lesson
              </button>
            </div>
            {ttsStatus && <p className="text-[11px] text-orange-400">{ttsStatus}</p>}
          </div>
        </div>
      )}

      {/* TRACK 5: GRANT & OLYMPIAD PREP */}
      {track === 'grant' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${cardBg}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Presidential &amp; STEM Olympiad Quantitative Drills</h3>
            <div className="flex gap-1.5">
              {GRANT_CHALLENGES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setGrantQIdx(idx);
                    setGrantPicked(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    grantQIdx === idx ? 'bg-orange-500 text-black border-orange-400' : 'border-neutral-700'
                  }`}
                >
                  Drill #{idx + 1}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm leading-relaxed font-medium">{GRANT_CHALLENGES[grantQIdx].q}</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {GRANT_CHALLENGES[grantQIdx].options.map((opt, idx) => {
              const picked = grantPicked === idx;
              const isRight = idx === GRANT_CHALLENGES[grantQIdx].correct;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setGrantPicked(idx)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer ${
                    grantPicked !== null
                      ? isRight
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                        : picked
                          ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                          : isDark
                            ? 'bg-[#07070A] border-neutral-800'
                            : 'bg-stone-50 border-stone-200'
                      : isDark
                        ? 'bg-[#07070A] border-neutral-800 hover:border-orange-400'
                        : 'bg-white border-stone-200 hover:border-orange-600'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {grantPicked !== null && (
            <div className={`text-xs p-3 rounded-xl border ${isDark ? 'bg-[#07070A] border-neutral-800 text-neutral-300' : 'bg-stone-50 border-stone-200'}`}>
              <strong>Solution:</strong> {GRANT_CHALLENGES[grantQIdx].explain}
            </div>
          )}

          <div className="pt-3 border-t border-neutral-800/40 space-y-2">
            <label className="text-xs font-semibold block">Scholarship Statement / Personal Essay Pitch</label>
            <textarea
              rows={3}
              value={grantEssaySeed}
              onChange={(e) => setGrantEssaySeed(e.target.value)}
              className={`w-full rounded-xl border p-3 text-xs ${
                isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
              }`}
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => runAiCoach('grant-review', 'Review scholarship motivation statement', grantEssaySeed)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Reviewing Statement...' : 'Review With Scholarship Jury AI'}
            </button>
          </div>
        </div>
      )}

      {/* TRACK 6: VERIFIED CERTIFICATE FORGE */}
      {track === 'certificates' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${cardBg}`}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-semibold block mb-1">Recipient Full Name</label>
              <input
                type="text"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Program / Track Title</label>
              <input
                type="text"
                value={certProgram}
                onChange={(e) => setCertProgram(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Result / Band / Honors</label>
              <input
                type="text"
                value={certScore}
                onChange={(e) => setCertScore(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Issue Date</label>
              <input
                type="date"
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'bg-[#07070A] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
              />
            </div>
          </div>

          <div className="rounded-2xl border-2 border-orange-500/70 bg-[#07070A] p-8 text-center space-y-3 shadow-xl">
            <div className="text-[11px] uppercase tracking-[0.28em] text-orange-400 font-semibold">
              Melord Academy Credential of Achievement
            </div>
            <div className="text-3xl font-serif font-bold text-white">{certName || 'Student Name'}</div>
            <div className="text-xs text-neutral-300">has successfully completed</div>
            <div className="text-lg font-bold text-amber-300">{certProgram}</div>
            <div className="inline-block px-5 py-2 rounded-xl bg-[#0C0C10] border border-orange-500/50 text-orange-300 font-mono text-sm font-bold">
              {certScore}
            </div>
            <div className="pt-2 text-[11px] font-mono text-neutral-400">
              Issued {certDate} · Credential ID: MLD-{certDate.replace(/-/g, '')}-904
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadCertificateSvg}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Certificate SVG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-neutral-700 hover:border-orange-400 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>
      )}

      {/* Shared AI Feedback Box for Writing, Languages & Grant */}
      {aiError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-300">
          {aiError}
        </div>
      )}

      {aiFeedback && (
        <div className={`rounded-2xl border p-5 space-y-3 ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold">{aiFeedback.title}</h4>
            <span className="px-3 py-1 rounded-lg bg-orange-500/20 text-orange-300 text-xs font-bold">
              {aiFeedback.scoreLabel}
            </span>
          </div>
          <p className="text-xs leading-relaxed">{aiFeedback.summary}</p>
          {aiFeedback.steps.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-400">Study &amp; Action Plan</div>
              <ol className="space-y-1 text-xs list-decimal pl-4">
                {aiFeedback.steps.map((st, i) => (
                  <li key={i}>{st}</li>
                ))}
              </ol>
            </div>
          )}
          {aiFeedback.feedbackPoints.length > 0 && (
            <ul className="space-y-1 text-xs list-disc pl-4">
              {aiFeedback.feedbackPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          )}
          {aiFeedback.improvedSample && (
            <div className={`rounded-xl p-3 text-xs border ${isDark ? 'bg-[#07070A] border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="font-semibold mb-1 text-orange-400">Model Revision / Practice Sample</div>
              <p className="leading-relaxed whitespace-pre-line">{aiFeedback.improvedSample}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
