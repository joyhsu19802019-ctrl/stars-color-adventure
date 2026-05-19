"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";

type StudentInfo = {
  student_name: string;
  team_name: string | null;
};

type AttitudeRow = {
  id: string;
  student_id: string;
  focus_score: number;
  speaking_score: number;
  cooperation_score: number;
  effort_score: number;
  completion_score: number;
  comment: string | null;
  students: StudentInfo | StudentInfo[] | null;
};

function getStudent(row: AttitudeRow) {
  if (Array.isArray(row.students)) {
    return row.students[0] || null;
  }

  return row.students;
}

export default function TeacherAttitudePage() {
  const [rows, setRows] = useState<AttitudeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchAttitudeScores();
  }, []);

  async function fetchAttitudeScores() {
    setLoading(true);

    const { data, error } = await supabase
      .from("attitude_scores")
      .select(
        `
        id,
        student_id,
        focus_score,
        speaking_score,
        cooperation_score,
        effort_score,
        completion_score,
        comment,
        students (
          student_name,
          team_name
        )
      `
      );

    if (error) {
      console.error(error.message);
      setMessage("讀取 Supabase 資料失敗，請檢查 RLS policy。");
      setRows([]);
    } else {
      setRows((data || []) as AttitudeRow[]);
      setMessage("");
    }

    setLoading(false);
  }

  function updateLocalScore(
    rowId: string,
    field:
      | "focus_score"
      | "speaking_score"
      | "cooperation_score"
      | "effort_score"
      | "completion_score",
    value: number
  ) {
    setRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              [field]: value,
            }
          : row
      )
    );
  }

  function updateLocalComment(rowId: string, value: string) {
    setRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              comment: value,
            }
          : row
      )
    );
  }

  async function saveRow(row: AttitudeRow) {
    setSavingId(row.id);
    setMessage("");

    const { error } = await supabase
      .from("attitude_scores")
      .update({
        focus_score: row.focus_score,
        speaking_score: row.speaking_score,
        cooperation_score: row.cooperation_score,
        effort_score: row.effort_score,
        completion_score: row.completion_score,
        comment: row.comment,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);

    if (error) {
      console.error(error.message);
      setMessage("儲存失敗，請檢查 Supabase update policy。");
    } else {
      const student = getStudent(row);
      setMessage(`${student?.student_name || "學生"} 的態度評分已儲存。`);
    }

    setSavingId(null);
  }

  function getTotal(row: AttitudeRow) {
    return (
      row.focus_score +
      row.speaking_score +
      row.cooperation_score +
      row.effort_score +
      row.completion_score
    );
  }

  function getPercent(row: AttitudeRow) {
    return Math.round((getTotal(row) / 25) * 100);
  }

  const classAverage =
    rows.length === 0
      ? 0
      : Math.round(
          rows.reduce((sum, row) => sum + getPercent(row), 0) / rows.length
        );

  const excellentCount = rows.filter((row) => getPercent(row) >= 90).length;

  return (
    <main className="min-h-screen bg-gradient-to-b from-purple-100 via-sky-100 to-pink-100 p-6">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex justify-center gap-3 mb-5">
            <Link
              href="/"
              className="bg-white hover:bg-slate-100 text-slate-700 font-bold px-5 py-3 rounded-full shadow"
            >
              回首頁
            </Link>

            <Link
              href="/teacher/display"
              className="bg-purple-500 hover:bg-purple-600 text-white font-bold px-5 py-3 rounded-full shadow"
            >
              老師展示頁
            </Link>
          </div>

          <p className="text-purple-600 font-black text-lg mb-2">
            Teacher Attitude Scoring
          </p>

          <h1 className="text-5xl font-black text-slate-800">
            彩虹橋態度評分表
          </h1>

          <p className="text-slate-600 mt-3 text-xl">
            這一頁會從 Supabase 讀取並儲存學生態度評分。
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">全班態度平均</p>
            <p className="text-6xl font-black text-purple-600 mt-2">
              {classAverage}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">優良表現人數</p>
            <p className="text-6xl font-black text-green-600 mt-2">
              {excellentCount}
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 text-center">
            <p className="text-slate-500 font-bold text-lg">評分滿分</p>
            <p className="text-6xl font-black text-pink-500 mt-2">25</p>
          </div>
        </section>

        {message && (
          <section className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-2xl p-4 font-bold">
            {message}
          </section>
        )}

        <section className="bg-white rounded-3xl shadow-xl p-6 overflow-x-auto">
          <h2 className="text-3xl font-black text-slate-800 mb-5">
            📝 學生態度評分
          </h2>

          {loading ? (
            <div className="text-xl font-bold text-slate-600 p-8">
              讀取 Supabase 資料中……
            </div>
          ) : rows.length === 0 ? (
            <div className="bg-red-50 text-red-700 rounded-2xl p-6 font-bold text-xl">
              目前沒有讀到態度資料，請檢查 attitude_scores 資料表與 RLS
              policy。
            </div>
          ) : (
            <table className="w-full border-collapse min-w-[1200px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="p-4 text-left rounded-l-2xl">學生</th>
                  <th className="p-4">小隊</th>
                  <th className="p-4">專注觀察</th>
                  <th className="p-4">主動回答</th>
                  <th className="p-4">小組合作</th>
                  <th className="p-4">嘗試精神</th>
                  <th className="p-4">任務完成</th>
                  <th className="p-4">總分</th>
                  <th className="p-4">百分制</th>
                  <th className="p-4 text-left">老師備註</th>
                  <th className="p-4 rounded-r-2xl">儲存</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const student = getStudent(row);

                  return (
                    <tr key={row.id} className="border-b border-slate-100">
                      <td className="p-4">
                        <p className="text-xl font-black text-slate-800">
                          {student?.student_name || "未命名學生"}
                        </p>
                      </td>

                      <td className="p-4">
                        <span className="font-bold text-slate-600">
                          {student?.team_name || "No Team"}
                        </span>
                      </td>

                      <td className="p-4">
                        <ScoreSelect
                          value={row.focus_score}
                          onChange={(value) =>
                            updateLocalScore(row.id, "focus_score", value)
                          }
                        />
                      </td>

                      <td className="p-4">
                        <ScoreSelect
                          value={row.speaking_score}
                          onChange={(value) =>
                            updateLocalScore(row.id, "speaking_score", value)
                          }
                        />
                      </td>

                      <td className="p-4">
                        <ScoreSelect
                          value={row.cooperation_score}
                          onChange={(value) =>
                            updateLocalScore(row.id, "cooperation_score", value)
                          }
                        />
                      </td>

                      <td className="p-4">
                        <ScoreSelect
                          value={row.effort_score}
                          onChange={(value) =>
                            updateLocalScore(row.id, "effort_score", value)
                          }
                        />
                      </td>

                      <td className="p-4">
                        <ScoreSelect
                          value={row.completion_score}
                          onChange={(value) =>
                            updateLocalScore(row.id, "completion_score", value)
                          }
                        />
                      </td>

                      <td className="p-4 text-center">
                        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-yellow-100 text-yellow-700 text-xl font-black">
                          {getTotal(row)}
                        </span>
                      </td>

                      <td className="p-4 text-center">
                        <span className="inline-flex items-center justify-center w-16 h-14 rounded-full bg-green-100 text-green-700 text-xl font-black">
                          {getPercent(row)}
                        </span>
                      </td>

                      <td className="p-4">
                        <input
                          value={row.comment || ""}
                          onChange={(event) =>
                            updateLocalComment(row.id, event.target.value)
                          }
                          className="w-full min-w-[260px] border-2 border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-purple-400"
                        />
                      </td>

                      <td className="p-4 text-center">
                        <button
                          onClick={() => saveRow(row)}
                          disabled={savingId === row.id}
                          className="bg-green-500 hover:bg-green-600 disabled:bg-slate-300 text-white font-black px-5 py-3 rounded-2xl"
                        >
                          {savingId === row.id ? "儲存中" : "儲存"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl shadow-xl p-6">
            <h2 className="text-3xl font-black text-slate-800 mb-5">
              📌 評分說明
            </h2>

            <div className="space-y-3 text-slate-700 text-lg">
              <p>
                <strong>專注觀察：</strong>
                是否認真觀察杯子、紙巾與顏色變化。
              </p>
              <p>
                <strong>主動回答：</strong>
                是否願意說出 What color is it? 或 It&apos;s red.
              </p>
              <p>
                <strong>小組合作：</strong>
                是否能與同組同學分工、分享材料、一起完成任務。
              </p>
              <p>
                <strong>嘗試精神：</strong>
                答錯後是否願意 Try again，不放棄。
              </p>
              <p>
                <strong>任務完成：</strong>
                是否完成網站闖關與彩虹橋實驗任務。
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-6">
            <h2 className="text-3xl font-black text-slate-800 mb-5">
              🧮 計分方式
            </h2>

            <div className="space-y-4 text-slate-700 text-lg">
              <div className="bg-purple-50 rounded-2xl p-4">
                <p className="font-black text-purple-700">
                  態度總分 = 五項分數加總
                </p>
                <p className="mt-1">每項 1～5 分，滿分 25 分。</p>
              </div>

              <div className="bg-green-50 rounded-2xl p-4">
                <p className="font-black text-green-700">
                  百分制 = 態度總分 ÷ 25 × 100
                </p>
                <p className="mt-1">例如：23 ÷ 25 × 100 = 92 分。</p>
              </div>

              <div className="bg-yellow-50 rounded-2xl p-4">
                <p className="font-black text-yellow-700">
                  建議總成績 = 闖關分數 70% + 態度分數 30%
                </p>
                <p className="mt-1">
                  下一步會把闖關分數與態度分數合併成總成績頁。
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function ScoreSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="border-2 border-slate-200 rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-purple-400"
    >
      <option value={1}>1</option>
      <option value={2}>2</option>
      <option value={3}>3</option>
      <option value={4}>4</option>
      <option value={5}>5</option>
    </select>
  );
}