"use client";
import React, { useState, useEffect, useCallback } from "react";
import {
  Clock, MapPin, LogIn, LogOut, Users, Lock, Download, Plus, Trash2,
  ArrowLeft, ChevronRight, Loader2, Stamp, Shield,
} from "lucide-react";

const COLORS = {
  bg: "#1B211E",
  surface: "#222A26",
  surface2: "#2B3530",
  border: "#3A453F",
  accent: "#E2A335",
  accent2: "#5B8C7B",
  out: "#C1666B",
  text: "#F3EFE6",
  textMuted: "#9FAAA3",
};
const FONT_DISPLAY = "'Oswald', sans-serif";
const FONT_BODY = "'Inter', sans-serif";
const FONT_MONO = "'JetBrains Mono', monospace";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
function pad(n) { return String(n).padStart(2, "0"); }
function localParts(date) {
  return {
    dateStr: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    timeStr: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}
function minsToHM(min) {
  if (min == null) return "—";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}h ${pad(m)}m`;
}

async function api(path, options) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json" },
  });
  return res.json();
}

function computeSessions(punches, workerId) {
  const list = punches
    .filter((p) => p.workerId === workerId)
    .sort((a, b) => new Date(a.utcISO) - new Date(b.utcISO));
  const sessions = [];
  let open = null;
  for (const p of list) {
    if (p.type === "in") {
      if (open) sessions.push({ id: open.id + "-open", workerId, workerName: open.workerName, date: open.localDate, inTime: open.localTime, outTime: null, durationMin: null, ongoing: false, incomplete: true, inNote: open.note, outNote: null });
      open = p;
    } else {
      if (open) {
        const durationMin = (new Date(p.utcISO) - new Date(open.utcISO)) / 60000;
        sessions.push({ id: open.id + "-" + p.id, workerId, workerName: p.workerName, date: open.localDate, inTime: open.localTime, outTime: p.localTime, durationMin, ongoing: false, incomplete: false, inNote: open.note, outNote: p.note, timezone: open.timezone });
        open = null;
      } else {
        sessions.push({ id: p.id + "-orphan", workerId, workerName: p.workerName, date: p.localDate, inTime: null, outTime: p.localTime, durationMin: null, ongoing: false, incomplete: true, outNote: p.note });
      }
    }
  }
  if (open) {
    sessions.push({ id: open.id + "-ongoing", workerId, workerName: open.workerName, date: open.localDate, inTime: open.localTime, outTime: null, durationMin: null, ongoing: true, incomplete: false, inNote: open.note, timezone: open.timezone });
  }
  return sessions.sort((a, b) => (a.date < b.date ? 1 : -1));
}

function StampOverlay({ stamp }) {
  if (!stamp) return null;
  const isIn = stamp.type === "in";
  return (
    <div key={stamp.key} style={{ position: "fixed", inset: 0, pointerEvents: "none", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
      <div style={{
        border: `4px solid ${isIn ? COLORS.accent : COLORS.out}`,
        color: isIn ? COLORS.accent : COLORS.out,
        borderRadius: "9999px", padding: "28px 40px", textAlign: "center",
        transform: "rotate(-8deg)", animation: "stampIn 0.6s cubic-bezier(.34,1.56,.64,1) both",
        background: "rgba(27,33,30,0.92)", boxShadow: `0 0 0 3px ${COLORS.bg}, 0 12px 30px rgba(0,0,0,0.5)`,
      }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 26, letterSpacing: 3, fontWeight: 600 }}>{isIn ? "ENTRADA" : "SALIDA"}</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 30, fontWeight: 700, marginTop: 2 }}>{stamp.time}</div>
      </div>
    </div>
  );
}

function Header() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
      <Stamp size={20} color={COLORS.accent} />
      <span style={{ fontFamily: FONT_DISPLAY, fontSize: 20, letterSpacing: 1.5, color: COLORS.text }}>FICHAJE</span>
    </div>
  );
}
function BackBar({ onBack, title }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
      <button onClick={onBack} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 9999, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
        <ArrowLeft size={16} color={COLORS.text} />
      </button>
      <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, letterSpacing: 1, color: COLORS.text }}>{title}</span>
    </div>
  );
}

const rowBtnStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "14px 16px", cursor: "pointer", color: COLORS.text, textAlign: "left" };
const labelStyle = { display: "block", fontFamily: FONT_BODY, fontSize: 12, color: COLORS.textMuted, marginBottom: 6, marginTop: 12, textTransform: "uppercase", letterSpacing: 0.5 };
const inputStyle = { width: "100%", boxSizing: "border-box", background: COLORS.surface2, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "12px 14px", color: COLORS.text, fontFamily: FONT_BODY, fontSize: 15, marginBottom: 6, outline: "none" };
function primaryBtnStyle(color) {
  return { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: color, color: "#1B211E", border: "none", borderRadius: 12, padding: "14px 16px", fontFamily: FONT_BODY, fontWeight: 700, fontSize: 15, cursor: "pointer", width: "100%" };
}
const secondaryBtnStyle = { display: "inline-flex", alignItems: "center", gap: 8, background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.text, borderRadius: 10, padding: "9px 14px", fontFamily: FONT_BODY, fontSize: 13, cursor: "pointer" };

function PunchView({ workers, punches, refreshAll }) {
  const [step, setStep] = useState("select");
  const [selected, setSelected] = useState(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [newName, setNewName] = useState("");
  const [newPin, setNewPin] = useState("");
  const [note, setNote] = useState("");
  const [now, setNow] = useState(new Date());
  const [busy, setBusy] = useState(false);
  const [stamp, setStamp] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const mySessions = selected ? computeSessions(punches, selected.id) : [];
  const currentlyIn = mySessions.length > 0 && mySessions[0].ongoing;

  function pickWorker(w) { setSelected(w); setPinInput(""); setPinError(""); setStep("pin"); }
  function confirmPin() {
    if (pinInput === selected.pin) setStep("active");
    else setPinError("PIN incorrecto");
  }
  async function createWorker() {
    if (!newName.trim() || newPin.length !== 4) return;
    const w = { id: uid(), name: newName.trim(), pin: newPin };
    await api("/api/workers", { method: "POST", body: JSON.stringify(w) });
    await refreshAll();
    setNewName(""); setNewPin(""); setSelected(w); setStep("active");
  }

  function getLocation() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      const timer = setTimeout(() => resolve(null), 8000);
      navigator.geolocation.getCurrentPosition(
        (pos) => { clearTimeout(timer); resolve({ lat: +pos.coords.latitude.toFixed(5), lng: +pos.coords.longitude.toFixed(5) }); },
        () => { clearTimeout(timer); resolve(null); },
        { timeout: 8000, enableHighAccuracy: false }
      );
    });
  }

  async function doPunch(type) {
    setBusy(true);
    const loc = await getLocation();
    const nowDate = new Date();
    const { dateStr, timeStr } = localParts(nowDate);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const record = { id: uid(), workerId: selected.id, workerName: selected.name, type, utcISO: nowDate.toISOString(), localDate: dateStr, localTime: timeStr, timezone: tz, loc, note: note.trim() || null };
    await api("/api/punches", { method: "POST", body: JSON.stringify(record) });
    await refreshAll();
    setNote("");
    setStamp({ key: uid(), type, time: timeStr });
    setBusy(false);
    setTimeout(() => setStamp(null), 900);
  }

  if (step === "select") {
    return (
      <div style={{ padding: 20 }}>
        <Header />
        <div style={{ fontFamily: FONT_BODY, color: COLORS.textMuted, fontSize: 13, marginBottom: 14 }}>¿Quién eres?</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {workers.map((w) => (
            <button key={w.id} onClick={() => pickWorker(w)} style={rowBtnStyle}>
              <span style={{ fontFamily: FONT_BODY, fontWeight: 600 }}>{w.name}</span>
              <ChevronRight size={18} color={COLORS.textMuted} />
            </button>
          ))}
        </div>
        <button onClick={() => setStep("new")} style={{ ...rowBtnStyle, marginTop: 14, borderStyle: "dashed", justifyContent: "center", gap: 8, color: COLORS.accent }}>
          <Plus size={18} /> <span style={{ fontFamily: FONT_BODY, fontWeight: 600 }}>Nuevo trabajador</span>
        </button>
      </div>
    );
  }

  if (step === "new") {
    return (
      <div style={{ padding: 20 }}>
        <BackBar onBack={() => setStep("select")} title="Nuevo trabajador" />
        <label style={labelStyle}>Nombre</label>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre y apellido" style={inputStyle} />
        <label style={labelStyle}>Crea un PIN de 4 dígitos</label>
        <input value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="••••" style={{ ...inputStyle, fontFamily: FONT_MONO, letterSpacing: 6 }} />
        <button onClick={createWorker} disabled={!newName.trim() || newPin.length !== 4} style={{ ...primaryBtnStyle(COLORS.accent), marginTop: 16, opacity: !newName.trim() || newPin.length !== 4 ? 0.5 : 1 }}>Crear y continuar</button>
      </div>
    );
  }

  if (step === "pin") {
    return (
      <div style={{ padding: 20 }}>
        <BackBar onBack={() => setStep("select")} title={selected.name} />
        <label style={labelStyle}>Introduce tu PIN</label>
        <input value={pinInput} onChange={(e) => { setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4)); setPinError(""); }} inputMode="numeric" placeholder="••••" autoFocus style={{ ...inputStyle, fontFamily: FONT_MONO, letterSpacing: 6 }} onKeyDown={(e) => e.key === "Enter" && confirmPin()} />
        {pinError && <div style={{ color: COLORS.out, fontSize: 13, marginTop: 6, fontFamily: FONT_BODY }}>{pinError}</div>}
        <button onClick={confirmPin} disabled={pinInput.length !== 4} style={{ ...primaryBtnStyle(COLORS.accent), marginTop: 16, opacity: pinInput.length !== 4 ? 0.5 : 1 }}>Entrar</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, position: "relative" }}>
      <StampOverlay stamp={stamp} />
      <BackBar onBack={() => setStep("select")} title={selected.name} />
      <div style={{ textAlign: "center", margin: "18px 0 22px" }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 42, fontWeight: 700, color: COLORS.text, letterSpacing: 1 }}>{pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}</div>
        <div style={{ fontFamily: FONT_BODY, color: COLORS.textMuted, fontSize: 13, marginTop: 2 }}>{now.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</div>
      </div>
      <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 14, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 10, height: 10, borderRadius: "9999px", background: currentlyIn ? COLORS.accent2 : COLORS.textMuted }} />
        <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: COLORS.text }}>{currentlyIn ? `Trabajando desde las ${mySessions[0].inTime}` : "Actualmente fuera"}</span>
      </div>
      <label style={labelStyle}><MapPin size={13} style={{ marginRight: 4, verticalAlign: -2 }} />Nota de ubicación (opcional)</label>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. Oficina Madrid, Casa, Cliente X" style={inputStyle} />
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={() => doPunch("in")} disabled={busy || currentlyIn} style={{ ...primaryBtnStyle(COLORS.accent), flex: 1, opacity: busy || currentlyIn ? 0.4 : 1 }}>{busy ? <Loader2 size={18} className="spin" /> : <LogIn size={18} />} Fichar entrada</button>
        <button onClick={() => doPunch("out")} disabled={busy || !currentlyIn} style={{ ...primaryBtnStyle(COLORS.out), flex: 1, opacity: busy || !currentlyIn ? 0.4 : 1 }}>{busy ? <Loader2 size={18} className="spin" /> : <LogOut size={18} />} Fichar salida</button>
      </div>
      <div style={{ marginTop: 24 }}>
        <div style={{ fontFamily: FONT_BODY, color: COLORS.textMuted, fontSize: 12, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Últimos registros</div>
        {mySessions.slice(0, 5).map((s) => (
          <div key={s.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${COLORS.border}`, fontFamily: FONT_MONO, fontSize: 13, color: COLORS.text }}>
            <span style={{ color: COLORS.textMuted }}>{s.date}</span>
            <span>{s.inTime || "—"} → {s.outTime || (s.ongoing ? "en curso" : "—")}</span>
            <span style={{ color: COLORS.accent2 }}>{minsToHM(s.durationMin)}</span>
          </div>
        ))}
        {mySessions.length === 0 && <div style={{ color: COLORS.textMuted, fontFamily: FONT_BODY, fontSize: 13 }}>Sin registros todavía.</div>}
      </div>
    </div>
  );
}

function AdminView({ workers, punches, refreshAll }) {
  const [hasPin, setHasPin] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinInput2, setPinInput2] = useState("");
  const [error, setError] = useState("");
  const [filterWorker, setFilterWorker] = useState("all");
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}`);

  useEffect(() => {
    api("/api/admin").then((d) => setHasPin(d.hasPin));
  }, []);

  if (hasPin === null) return <div style={{ padding: 20, color: COLORS.textMuted, fontFamily: FONT_BODY }}>Cargando…</div>;

  if (!unlocked) {
    if (!hasPin) {
      return (
        <div style={{ padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Shield size={18} color={COLORS.accent} />
            <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, letterSpacing: 1 }}>Crea el PIN de administrador</span>
          </div>
          <label style={labelStyle}>Nuevo PIN (4 dígitos)</label>
          <input value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" style={{ ...inputStyle, fontFamily: FONT_MONO, letterSpacing: 6 }} />
          <label style={labelStyle}>Repite el PIN</label>
          <input value={pinInput2} onChange={(e) => setPinInput2(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" style={{ ...inputStyle, fontFamily: FONT_MONO, letterSpacing: 6 }} />
          {error && <div style={{ color: COLORS.out, fontSize: 13, marginTop: 6 }}>{error}</div>}
          <button
            onClick={async () => {
              if (pinInput.length !== 4 || pinInput !== pinInput2) { setError("Los PIN no coinciden"); return; }
              const r = await api("/api/admin", { method: "POST", body: JSON.stringify({ action: "create", pin: pinInput }) });
              if (r.ok) { setHasPin(true); setUnlocked(true); } else setError(r.error || "Error");
            }}
            style={{ ...primaryBtnStyle(COLORS.accent), marginTop: 16 }}
          >Guardar y entrar</button>
        </div>
      );
    }
    return (
      <div style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <Lock size={18} color={COLORS.accent} />
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, letterSpacing: 1 }}>Acceso administrador</span>
        </div>
        <input
          value={pinInput}
          onChange={(e) => { setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }}
          inputMode="numeric" placeholder="••••" autoFocus
          style={{ ...inputStyle, fontFamily: FONT_MONO, letterSpacing: 6 }}
          onKeyDown={async (e) => {
            if (e.key !== "Enter") return;
            const r = await api("/api/admin", { method: "POST", body: JSON.stringify({ action: "verify", pin: pinInput }) });
            if (r.ok) setUnlocked(true); else setError("PIN incorrecto");
          }}
        />
        {error && <div style={{ color: COLORS.out, fontSize: 13, marginTop: 6 }}>{error}</div>}
        <button
          onClick={async () => {
            const r = await api("/api/admin", { method: "POST", body: JSON.stringify({ action: "verify", pin: pinInput }) });
            if (r.ok) setUnlocked(true); else setError("PIN incorrecto");
          }}
          style={{ ...primaryBtnStyle(COLORS.accent), marginTop: 16 }}
        >Entrar</button>
      </div>
    );
  }

  const relevantWorkers = filterWorker === "all" ? workers : workers.filter((w) => w.id === filterWorker);
  let allSessions = [];
  relevantWorkers.forEach((w) => { allSessions = allSessions.concat(computeSessions(punches, w.id)); });
  const monthSessions = allSessions.filter((s) => s.date.startsWith(month)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const totalsByWorker = {};
  monthSessions.forEach((s) => { if (s.durationMin != null) totalsByWorker[s.workerName] = (totalsByWorker[s.workerName] || 0) + s.durationMin; });

  function exportCSV() {
    const header = "Trabajador,Fecha,Entrada,Salida,Horas,Zona horaria,Nota entrada,Nota salida\n";
    const rows = monthSessions.map((s) => [s.workerName, s.date, s.inTime || "", s.outTime || "", s.durationMin != null ? (s.durationMin / 60).toFixed(2) : "", s.timezone || "", (s.inNote || "").replace(/,/g, ";"), (s.outNote || "").replace(/,/g, ";")].join(","));
    const csv = "\uFEFF" + header + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `fichajes_${month}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteWorker(id) {
    const name = workers.find((w) => w.id === id)?.name;
    if (!confirm(`¿Eliminar a ${name}? El historial de fichajes se conserva.`)) return;
    await api("/api/workers", { method: "DELETE", body: JSON.stringify({ id }) });
    await refreshAll();
  }

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
        <Shield size={18} color={COLORS.accent} />
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 18, letterSpacing: 1 }}>Panel de administración</span>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <select value={filterWorker} onChange={(e) => setFilterWorker(e.target.value)} style={{ ...inputStyle, flex: 1, marginBottom: 0 }}>
          <option value="all">Todos los trabajadores</option>
          {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ ...inputStyle, marginBottom: 0, width: 150 }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {Object.entries(totalsByWorker).map(([name, min]) => (
          <div key={name} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "8px 12px" }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 11, color: COLORS.textMuted }}>{name}</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: COLORS.accent2, fontWeight: 700 }}>{minsToHM(min)}</div>
          </div>
        ))}
        {Object.keys(totalsByWorker).length === 0 && <div style={{ color: COLORS.textMuted, fontSize: 13, fontFamily: FONT_BODY }}>Sin horas registradas este mes.</div>}
      </div>
      <button onClick={exportCSV} style={{ ...secondaryBtnStyle, marginBottom: 18 }}><Download size={15} /> Exportar CSV</button>
      <div style={{ border: `1px solid ${COLORS.border}`, borderRadius: 12, overflow: "hidden" }}>
        {monthSessions.length === 0 && <div style={{ padding: 14, color: COLORS.textMuted, fontFamily: FONT_BODY, fontSize: 13 }}>No hay fichajes en este mes.</div>}
        {monthSessions.map((s) => (
          <div key={s.id} style={{ padding: "10px 12px", borderBottom: `1px solid ${COLORS.border}`, background: COLORS.surface }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: COLORS.text }}>
              <span>{s.workerName}</span><span style={{ color: COLORS.textMuted }}>{s.date}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontFamily: FONT_MONO, fontSize: 13 }}>
              <span style={{ color: COLORS.text }}>{s.inTime || "—"} → {s.outTime || (s.ongoing ? "en curso" : "—")}</span>
              <span style={{ color: COLORS.accent2, fontWeight: 700 }}>{minsToHM(s.durationMin)}</span>
            </div>
            {(s.inNote || s.outNote) && (
              <div style={{ fontFamily: FONT_BODY, fontSize: 11, color: COLORS.textMuted, marginTop: 3 }}>
                <MapPin size={11} style={{ verticalAlign: -1, marginRight: 3 }} />{[s.inNote, s.outNote].filter(Boolean).join(" · ")}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 26 }}>
        <div style={{ fontFamily: FONT_BODY, color: COLORS.textMuted, fontSize: 12, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Trabajadores</div>
        {workers.map((w) => (
          <div key={w.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 4px", borderBottom: `1px solid ${COLORS.border}` }}>
            <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: COLORS.text }}>{w.name}</span>
            <button onClick={() => deleteWorker(w.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={16} color={COLORS.out} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function tabBtnStyle(active) {
  return { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "10px 0 14px", background: "none", border: "none", cursor: "pointer", color: active ? COLORS.accent : COLORS.textMuted };
}

export default function Home() {
  const [tab, setTab] = useState("punch");
  const [workers, setWorkers] = useState([]);
  const [punches, setPunches] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshAll = useCallback(async () => {
    const [w, p] = await Promise.all([api("/api/workers"), api("/api/punches")]);
    setWorkers(w); setPunches(p);
  }, []);

  useEffect(() => { refreshAll().then(() => setLoading(false)); }, [refreshAll]);

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, fontFamily: FONT_BODY }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
        @keyframes stampIn { 0% { transform: scale(2.4) rotate(-14deg); opacity: 0; } 55% { transform: scale(0.9) rotate(-8deg); opacity: 1; } 75% { transform: scale(1.05) rotate(-8deg); } 100% { transform: scale(1) rotate(-8deg); opacity: 1; } }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus { border-color: ${COLORS.accent} !important; }
        * { box-sizing: border-box; }
      `}</style>
      <div style={{ maxWidth: 480, margin: "0 auto", paddingBottom: 90 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: COLORS.textMuted }}><Loader2 size={22} className="spin" /></div>
        ) : tab === "punch" ? (
          <PunchView workers={workers} punches={punches} refreshAll={refreshAll} />
        ) : (
          <AdminView workers={workers} punches={punches} refreshAll={refreshAll} />
        )}
      </div>
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: COLORS.surface, borderTop: `1px solid ${COLORS.border}`, display: "flex" }}>
        <div style={{ maxWidth: 480, margin: "0 auto", display: "flex", width: "100%" }}>
          <button onClick={() => setTab("punch")} style={tabBtnStyle(tab === "punch")}><Clock size={18} /> <span style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600 }}>Fichar</span></button>
          <button onClick={() => setTab("admin")} style={tabBtnStyle(tab === "admin")}><Users size={18} /> <span style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600 }}>Administración</span></button>
        </div>
      </div>
    </div>
  );
}
