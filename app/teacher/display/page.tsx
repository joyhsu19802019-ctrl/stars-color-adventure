"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";

type StudentInfo = {
  student_name: string;
  team_name: string | null;
};

type ProgressRow = {
  id: string;
  level_name: string;
  progress: number;
  correct_count: number;
  total_count: number;
  score: number;
  stars: number;
  status: string;
  students: StudentInfo | StudentInfo[] | null;
};

function getStudent(row: ProgressRow) {
  if (Array.isArray(row.students)) {
    return row.students[0] || null;
  }

  return row.students;
}

export default function TeacherDisplayPage() {
  const [progressRows, setProgressRows] = useState<ProgressRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchProgressData();
  }, []);

  async function fetchProgressData() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("game_progress")
      .select(
        `
        id,
        level_name,
        progress,
        correct_count,
        total_count,
        score,
        stars,
        status,
        students (
          student_name,
          team_name
        )
      `
      )
      .order("progress", { ascending: false });

    if (error) {
      console.error("Supabase error:", error.message);
      setMessage("讀取 Supabase 資料失敗，請檢查 RLS policy 或環境變數。");
      setProgressRows([]);
    } else {
      setProgressRows((data || []) as ProgressRow[]);
    }

    setLoading(false);
  }

  const totalStudents = progressRows.length;

  const completedStudents = progressRows.filter(
    (row) => row.status === "已完成"
  ).length;

  const averageProgress =
    totalStudents === 0
      ? 0
      : Math.round(
          progressRows.reduce((sum, row) => sum + row.progress, 0) /
            totalStudents
        );

  const rainbowMasters = progressRows.filter((row) => row.stars === 3).length;

  const totalDrops = progressRows.reduce(
    (sum, row) => sum + row.correct_count,
    0
  );

  const teamScores = progressRows.reduce<Record<string, number>>((acc, row) => {
    const student = getStudent(row);
    const team = student?.team_name || "No Team";
    acc[team] = (acc[team] || 0) + row.score;
    return acc;
  }, {});

  const teamRanking = Object.entries(teamScores).sort((a, b) => b[1] - a[1]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-100 to-pink-100 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 text-center">
          <div className="flex flex-wrap justify-center gap-3 mb-5">
            <Link
              href="/"
              className="bg-white hover:bg-slate-100 text-slate-700 font-bold px-5 py-3 rounded-full shadow"
            >
              回首頁
            </Link>

            <Link
              href="/teacher/students"
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              學生名單管理
            </Link>

            <Link
              href="/teacher/attitude"
              className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              態度評分頁
            </Link>

            <Link
              href="/teacher/summary"
              className="bg-pink-500 hover:bg-pink-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              總成績頁
            </Link>
          </div>

          <p className="text-purple-600 font-black text-lg mb-2">
            Teacher Display Mode
          </p>

          <h1 className="text-5xl font-black text-slate-800">
            Rainbow Bridge 全班闖關展示
          </h1>

          <p className="text-slate-600 mt-3 text-xl">
            這一頁會從 Supabase 讀取學生闖關資料。
          </p>
        </header>

        {message && (
          <section className="mb-6 bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl p-4 font-black">
            {message}
          </section>
        )}

        <section className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-8">
          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">全班完成率</p>
            <p className="text-6xl font-black text-purple-600 mt-2">
              {averageProgress}%
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">已完成學生</p>
            <p className="text-6xl font-black text-green-600 mt-2">
              {completedStudents}/{totalStudents}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">Rainbow Master</p>
            <p className="text-6xl font-black text-yellow-500 mt-2">
              {rainbowMasters}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">全班水滴數</p>
            <p className="text-6xl font-black text-blue-500 mt-2">
              {totalDrops}
            </p>
          </div>
        </section>

        <section className="bg-white rounded-3xl shadow-xl p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h2 className="text-3xl font-black text-slate-800">
              🌈 全班彩虹橋進度
            </h2>

            <button
              onClick={fetchProgressData}
              className="bg-purple-500 hover:bg-purple-600 text-white font-black px-5 py-3 rounded-2xl shadow"
            >
              重新整理資料
            </button>
          </div>

          {loading ? (
            <div className="text-xl font-bold text-slate-600 p-8">
              讀取 Supabase 資料中……
            </div>
          ) : progressRows.length === 0 ? (
            <div className="bg-red-50 text-red-700 rounded-2xl p-6 font-bold text-xl">
              目前沒有讀到資料。請檢查 Supabase 是否已有 game_progress
              資料，或是否已建立 RLS select policy。
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {progressRows.map((row) => {
                const student = getStudent(row);

                return (
                  <div
                    key={row.id}
                    className="bg-slate-50 rounded-3xl p-5 shadow-sm border border-slate-100"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-3xl font-black text-slate-800">
                          {student?.student_name || "未命名學生"}
                        </p>
                        <p className="text-slate-500 font-bold">
                          {student?.team_name || "No Team"}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-slate-500 font-bold">
                          狀態
                        </p>
                        <p
                          className={
                            row.status === "已完成"
                              ? "text-green-600 font-black"
                              : row.status === "尚未開始"
                              ? "text-slate-500 font-black"
                              : "text-orange-500 font-black"
                          }
                        >
                          {row.status}
                        </p>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between text-lg font-bold text-slate-700 mb-2">
                        <span>進度</span>
                        <span>{row.progress}%</span>
                      </div>

                      <div className="w-full h-6 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-6 bg-gradient-to-r from-red-400 via-yellow-400 to-blue-400 rounded-full"
                          style={{ width: `${row.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="bg-blue-50 rounded-2xl p-3">
                        <p className="text-slate-500 font-bold">答對</p>
                        <p className="text-2xl font-black text-blue-600">
                          {row.correct_count}/{row.total_count}
                        </p>
                      </div>

                      <div className="bg-yellow-50 rounded-2xl p-3">
                        <p className="text-slate-500 font-bold">星星</p>
                        <p className="text-2xl">
                          {row.stars > 0 ? "⭐".repeat(row.stars) : "—"}
                        </p>
                      </div>

                      <div className="bg-purple-50 rounded-2xl p-3">
                        <p className="text-slate-500 font-bold">分數</p>
                        <p className="text-2xl font-black text-purple-600">
                          {row.score}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl shadow-xl p-6">
            <h2 className="text-3xl font-black text-slate-800 mb-5">
              🏆 小隊排行榜
            </h2>

            {teamRanking.length === 0 ? (
              <p className="text-slate-500 font-bold">目前沒有小隊資料。</p>
            ) : (
              <div className="space-y-4">
                {teamRanking.map(([team, score], index) => (
                  <div
                    key={team}
                    className="flex items-center justify-between bg-yellow-50 rounded-2xl p-5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-4xl">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                      </div>

                      <div>
                        <p className="text-2xl font-black text-slate-800">
                          {team}
                        </p>
                        <p className="text-slate-500">Team Score</p>
                      </div>
                    </div>

                    <p className="text-4xl font-black text-orange-500">
                      {score}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-6">
            <h2 className="text-3xl font-black text-slate-800 mb-5">
              🌟 今日鼓勵
            </h2>

            <div className="space-y-4">
              <div className="bg-pink-50 rounded-2xl p-5">
                <p className="text-xl font-black text-pink-600">
                  今日 Rainbow Master
                </p>
                <p className="text-slate-700 mt-2">
                  完成三顆星的同學都很棒，能正確辨認英文顏色！
                </p>
              </div>

              <div className="bg-blue-50 rounded-2xl p-5">
                <p className="text-xl font-black text-blue-600">
                  今日 Try Again 精神
                </p>
                <p className="text-slate-700 mt-2">
                  答錯後願意再試一次，就是最重要的學習態度。
                </p>
              </div>

              <div className="bg-green-50 rounded-2xl p-5">
                <p className="text-xl font-black text-green-600">
                  今日合作任務
                </p>
                <p className="text-slate-700 mt-2">
                  完成網站闖關後，回到彩虹橋實驗，觀察顏色變化。
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}