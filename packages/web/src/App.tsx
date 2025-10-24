import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import TestApiPanel from "./TestApiPanel";

type Student = {
  id: string;
  name: string;
  cohort: string;
  advisor: string;
  grade: number;
};

const clampGrade = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

const getStatusFromGrade = (grade: number) => {
  if (grade >= 90) return "Deans List";
  if (grade >= 75) return "On Track";
  if (grade >= 60) return "Watchlist";
  return "Critical";
};

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkGrade, setBulkGrade] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/students");
      if (!response.ok) {
        throw new Error(`Failed to fetch students (${response.status})`);
      }
      const payload: { students: Student[] } = await response.json();
      setStudents(payload.students);
      setSelectedIds([]);
    } catch (fetchError) {
      console.error(fetchError);
      setError("Unable to load students. Please verify the API is running.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const averageGrade = useMemo(() => {
    if (!students.length) return 0;
    const total = students.reduce((sum, student) => sum + student.grade, 0);
    return Math.round(total / students.length);
  }, [students]);

  const deansList = useMemo(
    () => students.filter((student) => student.grade >= 90).length,
    [students]
  );

  const atRisk = useMemo(
    () => students.filter((student) => student.grade < 60).length,
    [students]
  );

  const hasSelection = selectedIds.length > 0;

  const toggleStudentSelection = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((sid) => sid !== id) : [...current, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds((current) =>
      current.length === students.length ? [] : students.map((student) => student.id)
    );
  };

  const syncStudentGrade = useCallback(
    async (id: string, nextGrade: number, previousGrade: number) => {
      try {
        setIsMutating(true);
        setError(null);
        const response = await fetch(`/api/students/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grade: nextGrade })
        });

        if (!response.ok) {
          throw new Error(`Failed to update student (${response.status})`);
        }

        const payload: { student: Student } = await response.json();
        setStudents((current) =>
          current.map((student) => (student.id === payload.student.id ? payload.student : student))
        );
      } catch (mutationError) {
        console.error(mutationError);
        setStudents((current) =>
          current.map((student) => (student.id === id ? { ...student, grade: previousGrade } : student))
        );
        setError("Could not update grade. Check the connection and try again.");
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const handleStudentGradeChange = (id: string) => (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = Number(event.target.value);
    if (Number.isNaN(nextValue)) return;

    const clamped = clampGrade(nextValue);
    const previousGrade = students.find((student) => student.id === id)?.grade ?? clamped;
    setStudents((current) =>
      current.map((student) => (student.id === id ? { ...student, grade: clamped } : student))
    );
    void syncStudentGrade(id, clamped, previousGrade);
  };

  const handleBulkGradeChange = (event: ChangeEvent<HTMLInputElement>) => {
    setBulkGrade(event.target.value);
  };

  const applyBulkMutation = useCallback(
    async (mode: "set" | "adjust", value: number) => {
      if (!selectedIds.length) return;

      const previousSnapshot = new Map(students.map((student) => [student.id, student.grade] as const));

      try {
        setIsMutating(true);
        setError(null);
        const response = await fetch("/api/students/bulk", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds, mode, value })
        });

        if (!response.ok) {
          throw new Error(`Failed bulk update (${response.status})`);
        }

        const payload: { students: Student[] } = await response.json();
        setStudents((current) =>
          current.map((student) => {
            const match = payload.students.find((updated) => updated.id === student.id);
            return match ? match : student;
          })
        );
      } catch (mutationError) {
        console.error(mutationError);
        setStudents((current) =>
          current.map((student) => {
            const previousGrade = previousSnapshot.get(student.id);
            return previousGrade !== undefined ? { ...student, grade: previousGrade } : student;
          })
        );
        setError("Bulk update failed. Please retry.");
      } finally {
        setIsMutating(false);
      }
    },
    [selectedIds, students]
  );

  const applyBulkGrade = () => {
    if (!hasSelection) return;
    const parsed = Number(bulkGrade);
    if (Number.isNaN(parsed)) {
      setError("Enter a valid number for the grade.");
      return;
    }

    const clamped = clampGrade(parsed);
    void applyBulkMutation("set", clamped);
    setBulkGrade("");
  };

  const adjustSelected = (delta: number) => {
    if (!hasSelection) return;
    void applyBulkMutation("adjust", delta);
  };

  const clearSelection = () => setSelectedIds([]);

  return (
    <div className="app-shell">
      <header className="hero glass-panel">
        <span className="hero-badge">Student Storage</span>
        <h1>Colegiul Tehnic INFOEL</h1>
        <p>
          Monitor every cohort, act on grade shifts instantly, and keep student records aligned
          across teams. Select students below to perform bulk updates or fine-tune individual
          performance.
        </p>
        <div className="hero-actions">
          <button className="primary" type="button" onClick={() => adjustSelected(5)} disabled={!hasSelection || isMutating}>
            Boost Selected +5
          </button>
          <button className="ghost" type="button" onClick={clearSelection} disabled={!hasSelection || isMutating}>
            Clear Selection
          </button>
          <button className="ghost" type="button" onClick={loadStudents} disabled={isMutating}>
            Refresh
          </button>
        </div>
        {isMutating && <span className="hero-status">Saving changes…</span>}
      </header>

      {error && <div className="error-banner glass-panel">{error}</div>}

      <section className="metrics-grid">
        <article className="metric-card glass-panel">
          <h2>{isLoading ? "—" : students.length}</h2>
          <p>Active Students</p>
          <span>Across {isLoading ? "—" : new Set(students.map((student) => student.cohort)).size} cohorts</span>
        </article>
        <article className="metric-card glass-panel">
          <h2>{isLoading ? "—" : averageGrade}</h2>
          <p>Average Grade</p>
          <span>Weighted mean across current records</span>
        </article>
        <article className="metric-card glass-panel">
          <h2>{isLoading ? "—" : deansList}</h2>
          <p>On the Deans List</p>
          <span>{isLoading ? "—" : atRisk} flagged for triage</span>
        </article>
      </section>

      <section className="glass-panel table-panel">
        <header className="panel-header">
          <div>
            <h2>Gradebook Overview</h2>
            <p>Review every student&apos;s latest standing and refresh grades in real-time.</p>
          </div>
          <div className="selection-pill">
            {hasSelection ? `${selectedIds.length} selected` : "Select rows to begin bulk actions"}
          </div>
        </header>

        <div className="bulk-actions">
          <div className="bulk-inputs">
            <label htmlFor="bulk-grade">Set grade for selected</label>
            <input
              id="bulk-grade"
              type="number"
              min={0}
              max={100}
              value={bulkGrade}
              onChange={handleBulkGradeChange}
              placeholder="e.g. 85"
              disabled={!hasSelection || isMutating}
            />
          </div>
          <div className="bulk-buttons">
            <button
              className="primary"
              type="button"
              onClick={applyBulkGrade}
              disabled={!hasSelection || bulkGrade.trim() === "" || isMutating}
            >
              Apply Grade
            </button>
            <button type="button" onClick={() => adjustSelected(5)} disabled={!hasSelection || isMutating}>
              Curve +5
            </button>
            <button type="button" onClick={() => adjustSelected(-5)} disabled={!hasSelection || isMutating}>
              Curve -5
            </button>
          </div>
        </div>

        <div className="table-wrapper">
          {isLoading ? (
            <div className="table-placeholder">Loading students…</div>
          ) : (
            <table className="student-table">
              <thead>
                <tr>
                  <th>
                    <input
                      aria-label="Select all students"
                      type="checkbox"
                      checked={students.length > 0 && selectedIds.length === students.length}
                      onChange={toggleSelectAll}
                      disabled={isMutating}
                    />
                  </th>
                  <th>Student</th>
                  <th>Cohort</th>
                  <th>Advisor</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const status = getStatusFromGrade(student.grade);
                  const statusClass = status.toLowerCase().replace(/[^a-z]+/g, "-");
                  return (
                    <tr key={student.id}>
                      <td>
                        <input
                          aria-label={`Select ${student.name}`}
                          type="checkbox"
                          checked={selectedIds.includes(student.id)}
                          onChange={() => toggleStudentSelection(student.id)}
                          disabled={isMutating}
                        />
                      </td>
                      <td>
                        <div className="student-cell">
                          <span className="student-name">{student.name}</span>
                          <span className="student-id">{student.id}</span>
                        </div>
                      </td>
                      <td>{student.cohort}</td>
                      <td>{student.advisor}</td>
                      <td>
                        <input
                          className="grade-input"
                          type="number"
                          min={0}
                          max={100}
                          value={student.grade}
                          onChange={handleStudentGradeChange(student.id)}
                          disabled={isMutating}
                        />
                      </td>
                      <td>
                        <span className={`status-chip status-${statusClass}`}>{status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="glass-panel diagnostics-panel">
        <header className="panel-header">
          <div>
            <h2>API Diagnostics</h2>
            <p>Confirm the Student Storage API is reachable before sharing updates with faculty.</p>
          </div>
        </header>
        <TestApiPanel />
      </section>
    </div>
  );
}
