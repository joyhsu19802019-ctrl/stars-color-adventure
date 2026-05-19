"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "../lib/supabaseClient";

type StudentRow = {
  id: string;
  student_name: string;
  team_name: string | null;
};

const questions = [
  {
    id: 1,
    scene: "透明杯中裝著紅色水，Baby Dragon 正在觀察第一杯。",
    image: "/images/red-water.png",
    emoji: "🥤🔴",
    question: "What color is it?",
    options: ["red", "blue", "yellow", "green"],
    answer: "red",
    hint: "Look at the water. It is red.",
  },
  {
    id: 2,
    scene: "透明杯中裝著黃色水，準備做彩虹橋實驗。",
    image: "/images/yellow-water.png",
    emoji: "🥤🟡",
    question: "What color is it?",
    options: ["purple", "yellow", "pink", "blue"],
    answer: "yellow",
    hint: "The water is yellow.",
  },
  {
    id: 3,
    scene: "透明杯中裝著藍色水，紙巾橋快要放進去了。",
    image: "/images/blue-water.png",
    emoji: "🥤🔵",
    question: "What color is it?",
    options: ["green", "blue", "red", "pink"],
    answer: "blue",
    hint: "The water is blue.",
  },
  {
    id: 4,
    scene: "紅色水和黃色水透過紙巾慢慢移動到中間的杯子。",
    image: "/images/red-yellow-orange.png",
    emoji: "🔴 + 🟡 = 🟠",
    question: "Red and yellow make ____.",
    options: ["orange", "green", "purple", "blue"],
    answer: "orange",
    hint: "Red and yellow make orange.",
  },
  {
    id: 5,
    scene: "黃色水和藍色水混合，杯子裡出現新的顏色。",
    image: "/images/yellow-blue-green.png",
    emoji: "🟡 + 🔵 = 🟢",
    question: "Yellow and blue make ____.",
    options: ["red", "green", "pink", "black"],
    answer: "green",
    hint: "Yellow and blue make green.",
  },
  {
    id: 6,
    scene: "Baby Dragon 看到一座漂亮的彩虹橋。",
    image: "/images/rainbow-bridge.png",
    emoji: "🌈🐉",
    question: "What do you see?",
    options: [
      "I see a rainbow.",
      "I see a pencil.",
      "I see a book.",
      "I see a dog.",
    ],
    answer: "I see a rainbow.",
    hint: "Look! It is a rainbow.",
  },
];

export default function Home() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [message, setMessage] = useState("");
  const [finished, setFinished] = useState(false);
  const [selected, setSelected] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const currentQuestion = questions[currentIndex];
  const progress = Math.round(((currentIndex + 1) / questions.length) * 100);

  useEffect(() => {
    fetchStudents();
  }, []);

  async function fetchStudents() {
    const { data, error } = await supabase
      .from("students")
      .select("id, student_name, team_name")
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error.message);
      setSaveMessage("學生名單讀取失敗，請檢查 Supabase RLS。");
      return;
    }

    setStudents((data || []) as StudentRow[]);

    if (data && data.length > 0) {
      setSelectedStudentId(data[0].id);
    }
  }

  function handleAnswer(option: string) {
    setSelected(option);

    if (option === currentQuestion.answer) {
      setScore((prev) => prev + 10);
      setCorrectCount((prev) => prev + 1);
      setMessage("Good job! 答對了！");
    } else {
      setMessage(`Try again! ${currentQuestion.hint}`);
    }
  }

  async function saveGameProgress(finalScore: number, finalCorrectCount: number) {
    if (!selectedStudentId) {
      setSaveMessage("沒有選擇學生，無法儲存成績。");
      return;
    }

    const finalProgress = 100;
    const finalStars =
      finalScore >= 50 ? 3 : finalScore >= 40 ? 2 : finalScore >= 30 ? 1 : 0;
    const finalStatus = "已完成";

    const { data: existingRows, error: selectError } = await supabase
      .from("game_progress")
      .select("id")
      .eq("student_id", selectedStudentId)
      .eq("level_name", "Rainbow Bridge")
      .limit(1);

    if (selectError) {
      console.error(selectError.message);
      setSaveMessage("查詢原本闖關紀錄失敗。");
      return;
    }

    if (existingRows && existingRows.length > 0) {
      const existingId = existingRows[0].id;

      const { error: updateError } = await supabase
        .from("game_progress")
        .update({
          progress: finalProgress,
          correct_count: finalCorrectCount,
          total_count: questions.length,
          score: finalScore,
          stars: finalStars,
          status: finalStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingId);

      if (updateError) {
        console.error(updateError.message);
        setSaveMessage("儲存失敗，請檢查 game_progress update policy。");
        return;
      }
    } else {
      const { error: insertError } = await supabase
        .from("game_progress")
        .insert({
          student_id: selectedStudentId,
          level_name: "Rainbow Bridge",
          progress: finalProgress,
          correct_count: finalCorrectCount,
          total_count: questions.length,
          score: finalScore,
          stars: finalStars,
          status: finalStatus,
          updated_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error(insertError.message);
        setSaveMessage("新增闖關紀錄失敗，請檢查 game_progress insert policy。");
        return;
      }
    }

    const student = students.find((item) => item.id === selectedStudentId);
    setSaveMessage(
      `${student?.student_name || "學生"} 的闖關成績已成功儲存到 Supabase。`
    );
  }

  async function nextQuestion() {
    setSelected("");
    setMessage("");

    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      await saveGameProgress(score, correctCount);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  }

  function restartGame() {
    setCurrentIndex(0);
    setScore(0);
    setCorrectCount(0);
    setMessage("");
    setFinished(false);
    setSelected("");
    setStarted(true);
    setSaveMessage("");
  }

  function backToHome() {
    setStarted(false);
    setFinished(false);
    setCurrentIndex(0);
    setScore(0);
    setCorrectCount(0);
    setSelected("");
    setMessage("");
    setSaveMessage("");
  }

  if (!started) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-blue-100 via-purple-100 to-pink-100 p-6 flex items-center justify-center">
        <div className="max-w-6xl w-full grid lg:grid-cols-2 gap-8 items-center">
          <section className="bg-white rounded-3xl shadow-2xl p-8">
            <p className="text-purple-600 font-bold mb-3">
              English Color Game
            </p>

            <h1 className="text-5xl font-black text-slate-800 leading-tight">
              Rainbow Bridge
              <br />
              彩虹橋英文闖關
            </h1>

            <div className="mt-5 bg-yellow-100 border-4 border-yellow-300 rounded-3xl p-5 text-center shadow">
              <p className="text-red-600 font-black text-2xl">
                設計老師：學材系 蘇嘉甄、王昭足、徐巧怡
              </p>
            </div>

            <p className="text-slate-600 text-lg mt-5 leading-relaxed">
              看生活情境圖片，點選正確的英文顏色答案。完成第一關後，
              成績會自動寫入 Supabase，老師後台會同步更新。
            </p>

            <div className="mt-6 bg-purple-50 rounded-2xl p-5">
              <label className="block font-black text-slate-800 mb-2">
                選擇學生
              </label>

              <select
                value={selectedStudentId}
                onChange={(event) => setSelectedStudentId(event.target.value)}
                className="w-full border-2 border-purple-200 rounded-2xl px-4 py-3 font-bold text-slate-700 focus:outline-none focus:border-purple-500"
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.student_name}
                    {student.team_name ? `｜${student.team_name}` : ""}
                  </option>
                ))}
              </select>

              {students.length === 0 && (
                <p className="text-red-600 font-bold mt-2">
                  尚未讀到學生資料，請檢查 Supabase students 讀取權限。
                </p>
              )}
            </div>

            <div className="grid gap-4 mt-8">
              <button
                onClick={() => setStarted(true)}
                disabled={!selectedStudentId}
                className="bg-yellow-300 hover:bg-yellow-400 disabled:bg-slate-300 text-red-600 disabled:text-slate-500 text-3xl font-black px-8 py-6 rounded-3xl shadow-2xl border-4 border-red-500 disabled:border-slate-400"
              >
                🚀 學生開始闖關
              </button>

              <Link
                href="/teacher/students"
                className="bg-white hover:bg-blue-50 border-2 border-blue-300 text-blue-700 text-xl font-black px-6 py-4 rounded-2xl text-center shadow"
              >
                學生名單管理
              </Link>

              <Link
                href="/teacher/display"
                className="bg-white hover:bg-yellow-50 border-2 border-yellow-300 text-yellow-700 text-xl font-black px-6 py-4 rounded-2xl text-center shadow"
              >
                老師展示頁
              </Link>

              <Link
                href="/teacher/attitude"
                className="bg-white hover:bg-green-50 border-2 border-green-300 text-green-700 text-xl font-black px-6 py-4 rounded-2xl text-center shadow"
              >
                老師態度評分
              </Link>

              <Link
                href="/teacher/summary"
                className="bg-white hover:bg-pink-50 border-2 border-pink-300 text-pink-700 text-xl font-black px-6 py-4 rounded-2xl text-center shadow"
              >
                老師總成績頁
              </Link>
            </div>

            {saveMessage && (
              <div className="mt-5 bg-yellow-50 border border-yellow-200 rounded-2xl p-4 font-bold text-yellow-800">
                {saveMessage}
              </div>
            )}

            <div className="mt-8 bg-slate-50 rounded-2xl p-5">
              <h2 className="font-black text-slate-800 mb-2">
                本關練習內容
              </h2>
              <p className="text-slate-700">
                What color is it? It&apos;s red. / Good job! / Try again!
              </p>
            </div>
          </section>

          <section className="bg-white rounded-3xl shadow-2xl p-5">
            <div className="relative w-full h-[520px] rounded-3xl overflow-hidden bg-slate-100">
              <Image
                src="/images/rainbow-bridge.png"
                alt="Rainbow Bridge"
                fill
                className="object-cover"
                priority
              />
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (finished) {
    const finalScore = score;

    const stars =
      finalScore >= 50
        ? "⭐⭐⭐"
        : finalScore >= 40
        ? "⭐⭐"
        : finalScore >= 30
        ? "⭐"
        : "再挑戰";

    return (
      <main className="min-h-screen bg-gradient-to-b from-sky-100 to-pink-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-xl w-full text-center">
          <div className="relative w-full h-72 mb-5 rounded-3xl overflow-hidden bg-slate-100">
            <Image
              src="/images/rainbow-bridge.png"
              alt="Rainbow Bridge Completed"
              fill
              className="object-cover"
              priority
            />
          </div>

          <h1 className="text-3xl font-bold text-slate-800 mb-3">
            Rainbow Bridge Completed!
          </h1>

          <p className="text-lg text-slate-600 mb-4">
            彩虹橋完成了！Baby Dragon 很開心！
          </p>

          <div className="bg-yellow-50 rounded-2xl p-5 mb-5">
            <p className="text-xl font-bold text-slate-700">你的分數</p>
            <p className="text-5xl font-bold text-pink-500 my-3">
              {finalScore}
            </p>
            <p className="text-3xl">{stars}</p>
          </div>

          {saveMessage && (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-2xl p-4 mb-5 font-bold">
              {saveMessage}
            </div>
          )}

          <div className="grid gap-3">
            <button
              onClick={restartGame}
              className="bg-pink-500 hover:bg-pink-600 text-white font-bold px-6 py-3 rounded-full"
            >
              再玩一次
            </button>

            <Link
              href="/teacher/display"
              className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-6 py-3 rounded-full"
            >
              查看老師展示頁
            </Link>

            <Link
              href="/teacher/summary"
              className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold px-6 py-3 rounded-full"
            >
              查看總成績頁
            </Link>

            <button
              onClick={backToHome}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-full"
            >
              回首頁
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-100 via-purple-100 to-pink-100 p-6">
      <div className="max-w-5xl mx-auto">
        <header className="text-center mb-6">
          <p className="text-sm font-semibold text-purple-600 mb-2">
            Level 1
          </p>

          <h1 className="text-4xl font-bold text-slate-800">
            Rainbow Bridge 彩虹橋
          </h1>

          <p className="text-slate-600 mt-2">
            Help Baby Dragon build a rainbow bridge!
          </p>
        </header>

        <section className="bg-white rounded-3xl shadow-xl p-6">
          <div className="mb-5">
            <div className="flex justify-between text-sm text-slate-600 mb-2">
              <span>
                Question {currentIndex + 1} / {questions.length}
              </span>
              <span>
                Score: {score}｜Correct: {correctCount}
              </span>
            </div>

            <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden">
              <div
                className="bg-gradient-to-r from-red-400 via-yellow-400 to-blue-400 h-4 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="bg-sky-50 rounded-3xl p-5 text-center">
              <div className="relative w-full h-80 mb-4 rounded-2xl overflow-hidden bg-white">
                <Image
                  src={currentQuestion.image}
                  alt={currentQuestion.scene}
                  fill
                  className="object-cover"
                  priority
                />
              </div>

              <div className="text-5xl mb-3">{currentQuestion.emoji}</div>

              <p className="text-slate-700 leading-relaxed">
                {currentQuestion.scene}
              </p>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-slate-800 mb-5">
                {currentQuestion.question}
              </h2>

              <div className="grid grid-cols-1 gap-3">
                {currentQuestion.options.map((option) => {
                  const isCorrect =
                    selected !== "" && option === currentQuestion.answer;
                  const isWrong =
                    selected === option && option !== currentQuestion.answer;

                  return (
                    <button
                      key={option}
                      onClick={() => handleAnswer(option)}
                      disabled={selected !== ""}
                      className={[
                        "text-left text-xl font-bold px-5 py-4 rounded-2xl border-2 transition",
                        isCorrect
                          ? "bg-green-100 border-green-400 text-green-700"
                          : isWrong
                          ? "bg-red-100 border-red-400 text-red-700"
                          : "bg-white border-slate-200 hover:border-purple-400 hover:bg-purple-50",
                        selected !== ""
                          ? "cursor-not-allowed"
                          : "cursor-pointer",
                      ].join(" ")}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              {message && (
                <div className="mt-5 bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
                  <p className="font-bold text-slate-700">{message}</p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {selected && (
                  <button
                    onClick={nextQuestion}
                    className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-6 py-3 rounded-full"
                  >
                    下一題
                  </button>
                )}

                <button
                  onClick={backToHome}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-full"
                >
                  回首頁
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 bg-white/80 rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-2">本關練習句型</h3>
          <p className="text-slate-700">
            What color is it? It&apos;s red. / Good job! / Try again!
          </p>
        </section>
      </div>
    </main>
  );
}