"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";

type StudentRow = {
  id: string;
  student_name: string;
  team_name: string | null;
  class_id: string | null;
  created_at: string;
};

type ClassRow = {
  id: string;
  class_name: string;
};

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [studentName, setStudentName] = useState("");
  const [teamName, setTeamName] = useState("Red Team");
  const [classId, setClassId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);

    const { data: classData, error: classError } = await supabase
      .from("classes")
      .select("id, class_name")
      .order("created_at", { ascending: true });

    if (classError) {
      console.error(classError.message);
      setMessage("讀取班級資料失敗，請檢查 Supabase RLS。");
      setLoading(false);
      return;
    }

    const classRows = (classData || []) as ClassRow[];
    setClasses(classRows);

    if (classRows.length > 0) {
      setClassId(classRows[0].id);
    }

    const { data: studentData, error: studentError } = await supabase
      .from("students")
      .select("id, student_name, team_name, class_id, created_at")
      .order("created_at", { ascending: true });

    if (studentError) {
      console.error(studentError.message);
      setMessage("讀取學生資料失敗，請檢查 Supabase RLS。");
      setLoading(false);
      return;
    }

    setStudents((studentData || []) as StudentRow[]);
    setLoading(false);
  }

  async function addStudent() {
    setMessage("");

    const cleanName = studentName.trim();

    if (!cleanName) {
      setMessage("請輸入學生姓名。");
      return;
    }

    if (!classId) {
      setMessage("目前沒有班級，請先確認 Supabase classes 表有資料。");
      return;
    }

    setSaving(true);

    const { data: insertedStudent, error: studentError } = await supabase
      .from("students")
      .insert({
        class_id: classId,
        student_name: cleanName,
        team_name: teamName,
      })
      .select("id, student_name, team_name, class_id, created_at")
      .single();

    if (studentError) {
      console.error(studentError.message);
      setMessage("新增學生失敗，請檢查 students insert policy。");
      setSaving(false);
      return;
    }

    const newStudent = insertedStudent as StudentRow;

    const { error: attitudeError } = await supabase
      .from("attitude_scores")
      .insert({
        student_id: newStudent.id,
        focus_score: 3,
        speaking_score: 3,
        cooperation_score: 3,
        effort_score: 3,
        completion_score: 3,
        comment: "新學生，尚未評分。",
      });

    if (attitudeError) {
      console.error(attitudeError.message);
      setMessage("學生已新增，但態度初始資料建立失敗。");
      setSaving(false);
      return;
    }

    const { error: progressError } = await supabase
      .from("game_progress")
      .insert({
        student_id: newStudent.id,
        level_name: "Rainbow Bridge",
        progress: 0,
        correct_count: 0,
        total_count: 6,
        score: 0,
        stars: 0,
        status: "尚未開始",
      });

    if (progressError) {
      console.error(progressError.message);
      setMessage("學生已新增，但闖關初始資料建立失敗。");
      setSaving(false);
      return;
    }

    setStudents((prev) => [...prev, newStudent]);
    setStudentName("");
    setTeamName("Red Team");
    setMessage(`${newStudent.student_name} 已新增，並建立初始闖關與態度資料。`);
    setSaving(false);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-100 via-purple-100 to-pink-100 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex flex-wrap justify-center gap-3 mb-5">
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

          <p className="text-blue-600 font-black text-lg mb-2">
            Teacher Student Manager
          </p>

          <h1 className="text-5xl font-black text-slate-800">學生名單管理</h1>

          <p className="text-slate-600 mt-3 text-xl">
            新增學生後，系統會自動建立闖關進度與態度評分資料。
          </p>
        </header>

        {message && (
          <section className="mb-6 bg-yellow-50 border-2 border-yellow-300 text-yellow-900 rounded-2xl p-4 font-black text-lg">
            {message}
          </section>
        )}

        <section className="bg-white rounded-3xl shadow-xl p-8 mb-8">
          <h2 className="text-3xl font-black text-slate-800 mb-6">
            ➕ 新增學生
          </h2>

          <div className="grid grid-cols-1 gap-5">
            <div>
              <label className="block font-black text-slate-700 mb-2">
                班級
              </label>
              <select
                value={classId}
                onChange={(event) => setClassId(event.target.value)}
                className="w-full border-2 border-slate-300 rounded-2xl px-4 py-4 font-bold text-lg focus:outline-none focus:border-blue-500"
              >
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.class_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-black text-slate-700 mb-2">
                學生姓名
              </label>
              <input
                value={studentName}
                onChange={(event) => setStudentName(event.target.value)}
                placeholder="例如：小宇"
                className="w-full border-2 border-slate-300 rounded-2xl px-4 py-4 font-bold text-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-black text-slate-700 mb-2">
                小隊
              </label>
              <select
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                className="w-full border-2 border-slate-300 rounded-2xl px-4 py-4 font-bold text-lg focus:outline-none focus:border-blue-500"
              >
                <option value="Red Team">Red Team</option>
                <option value="Blue Team">Blue Team</option>
                <option value="Green Team">Green Team</option>
                <option value="Yellow Team">Yellow Team</option>
              </select>
            </div>

            <button
              type="button"
              onClick={addStudent}
              disabled={saving}
              className="mt-4 w-full bg-white hover:bg-red-50 disabled:bg-slate-200 text-red-600 text-2xl font-black px-8 py-5 rounded-2xl shadow-xl border-4 border-red-500 disabled:border-slate-400"
            >
              {saving ? "新增中……" : "新增學生"}
            </button>
          </div>
        </section>

        <section className="bg-white rounded-3xl shadow-xl p-8">
          <h2 className="text-3xl font-black text-slate-800 mb-6">
            👩‍🎓 目前學生名單
          </h2>

          {loading ? (
            <div className="text-xl font-bold text-slate-600 p-8">
              讀取 Supabase 資料中……
            </div>
          ) : students.length === 0 ? (
            <div className="bg-red-50 text-red-700 rounded-2xl p-6 font-bold text-xl">
              目前沒有學生資料。
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="bg-slate-50 rounded-3xl p-5 border border-slate-100"
                >
                  <p className="text-3xl font-black text-slate-800">
                    {student.student_name}
                  </p>
                  <p className="text-slate-500 font-bold mt-1">
                    {student.team_name || "No Team"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}