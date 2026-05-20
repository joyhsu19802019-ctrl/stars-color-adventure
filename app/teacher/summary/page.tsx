"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";

type StudentInfo = {
  student_name: string;
  team_name: string | null;
};

type GameProgressRow = {
  id: string;
  student_id: string;
  score: number;
  progress: number;
  correct_count: number;
  total_count: number;
  stars: number;
  status: string;
  students: StudentInfo | StudentInfo[] | null;
};

type AttitudeRow = {
  id: string;
  student_id: string;
  focus_score: number;
  speaking_score: number;
  cooperation_score: number;
  effort_score: number;
  completion_score: number;
};

type SummaryRow = {
  studentId: string;
  studentName: string;
  teamName: string;
  gameScore: number;
  attitudeRawScore: number;
  attitudePercent: number;
  finalScore: number;
  progress: number;
  correctCount: number;
  totalCount: number;
  stars: number;
  status: string;
};

function getStudent(row: GameProgressRow) {
  if (Array.isArray(row.students)) {
    return row.students[0] || null;
  }

  return row.students;
}

function getAttitudeRawScore(row: AttitudeRow) {
  return (
    row.focus_score +
    row.speaking_score +
    row.cooperation_score +
    row.effort_score +
    row.completion_score
  );
}

function getAttitudePercent(row: AttitudeRow) {
  return Math.round((getAttitudeRawScore(row) / 25) * 100);
}

export default function TeacherSummaryPage() {
  const [rows, setRows] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchSummaryData();
  }, []);

  async function fetchSummaryData() {
    setLoading(true);
    setMessage("");

    const { data: gameData, error: gameError } = await supabase
      .from("game_progress")
      .select(
        `
        id,
        student_id,
        score,
        progress,
        correct_count,
        total_count,
        stars,
        status,
        students (
          student_name,
          team_name
        )
      `
      );

    const { data: attitudeData, error: attitudeError } = await supabase
      .from("attitude_scores")
      .select(
        `
        id,
        student_id,
        focus_score,
        speaking_score,
        cooperation_score,
        effort_score,
        completion_score
      `
      );

    if (gameError) {
      console.error("Game progress error:", gameError.message);
      setMessage("讀取闖關資料失敗，請檢查 Supabase RLS 或環境變數。");
      setRows([]);
      setLoading(false);
      return;
    }

    if (attitudeError) {
      console.error("Attitude scores error:", attitudeError.message);
      setMessage("讀取態度資料失敗，請檢查 Supabase RLS 或環境變數。");
      setRows([]);
      setLoading(false);
      return;
    }

    const attitudeMap = new Map<string, AttitudeRow>();

    (attitudeData || []).forEach((row) => {
      attitudeMap.set(row.student_id, row as AttitudeRow);
    });

    const summaryRows: SummaryRow[] = (gameData || []).map((gameRow) => {
      const row = gameRow as GameProgressRow;
      const student = getStudent(row);
      const attitude = attitudeMap.get(row.student_id);

      const gameScore = row.score;
      const attitudeRawScore = attitude ? getAttitudeRawScore(attitude) : 0;
      const attitudePercent = attitude ? getAttitudePercent(attitude) : 0;
      const finalScore = Math.round(gameScore * 0.7 + attitudePercent * 0.3);

      return {
        studentId: row.student_id,
        studentName: student?.student_name || "未命名學生",
        teamName: student?.team_name || "No Team",
        gameScore,
        attitudeRawScore,
        attitudePercent,
        finalScore,
        progress: row.progress,
        correctCount: row.correct_count,
        totalCount: row.total_count,
        stars: row.stars,
        status: row.status,
      };
    });

    setRows(summaryRows.sort((a, b) => b.finalScore - a.finalScore));
    setLoading(false);
  }

  const classAverage =
    rows.length === 0
      ? 0
      : Math.round(rows.reduce((sum, row) => sum + row.finalScore, 0) / rows.length);

  const topStudent = rows[0];

  const completedCount = rows.filter((row) => row.status === "已完成").length;

  return (
    <main className="min-h-screen bg-gradient-to-b from-yellow-100 via-sky-100 to-pink-100 p-6">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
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
              href="/teacher/display"
              className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              老師展示頁
            </Link>

            <Link
              href="/teacher/attitude"
              className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              態度評分頁
            </Link>
          </div>

          <p className="text-orange-600 font-black text-lg mb-2">
            Teacher Summary
          </p>

          <h1 className="text-5xl font-black text-slate-800">
            彩虹橋總成績表
          </h1>

          <p className="text-slate-600 mt-3 text-xl">
            總分 = 闖關分數 70% + 態度分數 30%
          </p>
        </header>

        {message && (
          <section className="mb-6 bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl p-4 font-black">
            {message}
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">全班總平均</p>
            <p className="text-6xl font-black text-purple-600 mt-2">
              {classAverage}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">已完成學生</p>
            <p className="text-6xl font-black text-green-600 mt-2">
              {completedCount}/{rows.length}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">目前第一名</p>
            <p className="text-5xl font-black text-pink-500 mt-2">
              {topStudent ? topStudent.studentName : "尚無資料"}
            </p>
          </div>
        </section>

        <section className="bg-white rounded-3xl shadow-xl p-6 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h2 className="text-3xl font-black text-slate-800">
              🏆 學生總成績排名
            </h2>

            <button
              onClick={fetchSummaryData}
              className="bg-orange-500 hover:bg-orange-600 text-white font-black px-5 py-3 rounded-2xl shadow"
            >
              重新整理資料
            </button>
          </div>

          {loading ? (
            <div className="text-xl font-bold text-slate-600 p-8">
              讀取 Supabase 資料中……
            </div>
          ) : rows.length === 0 ? (
            <div className="bg-red-50 text-red-700 rounded-2xl p-6 font-bold text-xl">
              目前沒有讀到資料。請確認 game_progress 與 attitude_scores 已有資料，並且 RLS 讀取權限已開啟。
            </div>
          ) : (
            <table className="w-full border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="p-4 text-left rounded-l-2xl">排名</th>
                  <th className="p-4 text-left">學生</th>
                  <th className="p-4">小隊</th>
                  <th className="p-4">闖關分數</th>
                  <th className="p-4">態度原始分</th>
                  <th className="p-4">態度百分制</th>
                  <th className="p-4">總分</th>
                  <th className="p-4">闖關狀態</th>
                  <th className="p-4 rounded-r-2xl">星星</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.studentId} className="border-b border-slate-100">
                    <td className="p-4">
                      <span className="text-3xl">
                        {index === 0
                          ? "🥇"
                          : index === 1
                          ? "🥈"
                          : index === 2
                          ? "🥉"
                          : index + 1}
                      </span>
                    </td>

                    <td className="p-4">
                      <p className="text-xl font-black text-slate-800">
                        {row.studentName}
                      </p>
                    </td>

                    <td className="p-4 text-center font-bold text-slate-600">
                      {row.teamName}
                    </td>

                    <td className="p-4 text-center">
                      <span className="inline-flex items-center justify-center w-16 h-14 rounded-full bg-blue-100 text-blue-700 text-xl font-black">
                        {row.gameScore}
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <span className="inline-flex items-center justify-center w-20 h-14 rounded-full bg-yellow-100 text-yellow-700 text-xl font-black">
                        {row.attitudeRawScore}/25
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <span className="inline-flex items-center justify-center w-16 h-14 rounded-full bg-green-100 text-green-700 text-xl font-black">
                        {row.attitudePercent}
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <span className="inline-flex items-center justify-center w-20 h-16 rounded-2xl bg-pink-100 text-pink-600 text-3xl font-black">
                        {row.finalScore}
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <span
                        className={
                          row.status === "已完成"
                            ? "font-black text-green-600"
                            : row.status === "尚未開始"
                            ? "font-black text-slate-500"
                            : "font-black text-orange-500"
                        }
                      >
                        {row.status}
                      </span>
                    </td>

                    <td className="p-4 text-center text-2xl">
                      {row.stars > 0 ? "⭐".repeat(row.stars) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  );
}