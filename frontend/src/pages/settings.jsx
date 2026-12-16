import React, { useEffect, useState } from "react";
import Sidebar from "../components/sidebar";
import {
  Building2,
  Percent,
  FolderSync,
  CalendarClock,
  Moon,
  Sun,
  KeyRound,
  Database,
  UploadCloud,
  Save,
  Download,
  FolderOpen,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight
} from "lucide-react";
import "./dashboard.css";

const API_URL = import.meta.env.VITE_API_URL || "/api";

const SettingsPage = ({ api, session, onRefresh }) => {
  const [form, setForm] = useState({
    companyName: "",
    address: "",
    phone: "",
    trn: "",
    vatRate: 5,
    onedrivePath: "",
    autoBackupEnabled: false,
    autoBackupFrequency: "daily"
  });
  const [is24Hour, setIs24Hour] = useState(
    () => localStorage.getItem("pos-clock-24h") === "true"
  );
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("pos-dark-mode") === "true"
  );
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [restoreFile, setRestoreFile] = useState(null);
  const [activeTile, setActiveTile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await api.getSettings();
        if (!active) return;
        setForm({
          companyName: data.companyName || "",
          address: data.address || "",
          phone: data.phone || "",
          trn: data.trn || "",
          vatRate: data.vatRate ?? 5,
          onedrivePath: data.onedrivePath || "",
          autoBackupEnabled: Boolean(data.autoBackupEnabled),
          autoBackupFrequency: data.autoBackupFrequency || "daily"
        });
      } catch (err) {
        if (active) setStatus({ type: "error", text: err.message || "Failed to load settings" });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [api]);

  useEffect(() => {
    if (!activeTile) return;
    setModalError("");
    const onKey = (e) => {
      if (e.key === "Escape") setActiveTile(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTile]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("pos-dark-mode", String(next));
    document.documentElement.classList.toggle("dark-mode", next);
    window.dispatchEvent(new Event("pos-settings-updated"));
  };

  const handleBrowseFolder = async () => {
    if (window.electronAPI?.selectFolder) {
      const selected = await window.electronAPI.selectFolder();
      if (selected) handleChange("onedrivePath", selected);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setModalError("");

    if (activeTile === "password") {
      if (!pwForm.currentPassword || !pwForm.newPassword) {
        setModalError("Please fill in current and new passwords.");
        return;
      }
      if (pwForm.newPassword.length < 6) {
        setModalError("New password must be at least 6 characters.");
        return;
      }
      if (pwForm.newPassword !== pwForm.confirmPassword) {
        setModalError("New password and confirmation do not match.");
        return;
      }
      setSaving(true);
      try {
        const res = await api.changePassword({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword
        });
        setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setStatus({ type: "success", text: res.message || "Admin password updated." });
        setActiveTile(null);
      } catch (err) {
        setModalError(err.message || "Failed to update password.");
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    setStatus({ type: "", text: "" });
    try {
      await api.updateSettings({
        ...form,
        vatRate: Number(form.vatRate) || 0
      });
      localStorage.setItem("pos-clock-24h", String(is24Hour));
      localStorage.setItem("pos-dark-mode", String(darkMode));
      localStorage.setItem("pos-shop-name", form.companyName.trim() || "Apex Retail & Supplies LLC");
      document.documentElement.classList.toggle("dark-mode", darkMode);
      window.dispatchEvent(new Event("pos-settings-updated"));
      setStatus({ type: "success", text: "Settings saved successfully." });
      setActiveTile(null);
    } catch (err) {
      setModalError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleExportDb = async () => {
    setExporting(true);
    setModalError("");
    setStatus({ type: "", text: "" });
    try {
      const res = await fetch(`${API_URL}/backup/local/export`, {
        headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {}
      });
      if (!res.ok) throw new Error("Failed to export database backup");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `retail-pos-backup-${new Date().toISOString().slice(0, 10)}.db`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus({ type: "success", text: "SQLite database backup downloaded." });
      setActiveTile(null);
    } catch (err) {
      setModalError(err.message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const handleRestoreDb = async (e) => {
    if (e) e.preventDefault();
    if (!restoreFile) {
      setModalError("Please select a valid .db backup file first.");
      return;
    }
    setRestoring(true);
    setModalError("");
    setStatus({ type: "", text: "" });
    try {
      const res = await api.restoreLocalBackup(restoreFile);
      setRestoreFile(null);
      if (typeof onRefresh === "function") await onRefresh();
      const updatedSettings = await api.getSettings();
      setForm({
        companyName: updatedSettings.companyName || "",
        address: updatedSettings.address || "",
        phone: updatedSettings.phone || "",
        trn: updatedSettings.trn || "",
        vatRate: updatedSettings.vatRate ?? 5,
        onedrivePath: updatedSettings.onedrivePath || "",
        autoBackupEnabled: Boolean(updatedSettings.autoBackupEnabled),
        autoBackupFrequency: updatedSettings.autoBackupFrequency || "daily"
      });
      setStatus({ type: "success", text: res.message || "Database restored successfully." });
      setActiveTile(null);
    } catch (err) {
      setModalError(err.message || "Database restore failed.");
    } finally {
      setRestoring(false);
    }
  };

  const tiles = [
    {
      id: "business",
      title: "Business Profile",
      subtitle: form.companyName || "Apex Retail & Supplies LLC",
      badge: `TRN: ${form.trn || "Not set"}`,
      icon: <Building2 size={24} />
    },
    {
      id: "vat",
      title: "Tax & VAT Rate",
      subtitle: `Default VAT: ${form.vatRate}%`,
      badge: "Applied to new items",
      icon: <Percent size={24} />
    },
    {
      id: "onedrive",
      title: "OneDrive Sync",
      subtitle: form.onedrivePath ? "Folder Connected" : "Not Configured",
      badge: form.onedrivePath ? "Auto-sync active" : "Action needed",
      alert: !form.onedrivePath,
      icon: <FolderSync size={24} />
    },
    {
      id: "schedule",
      title: "Backup Schedule",
      subtitle: form.autoBackupEnabled ? `Enabled (${form.autoBackupFrequency})` : "Disabled",
      badge: "Excel & PDF reports",
      icon: <CalendarClock size={24} />
    },
    {
      id: "appearance",
      title: "Theme & Clock",
      subtitle: `${darkMode ? "Dark Mode" : "Light Mode"} • ${is24Hour ? "24h" : "12h"}`,
      badge: "Instant preview",
      icon: darkMode ? <Moon size={24} /> : <Sun size={24} />
    },
    {
      id: "password",
      title: "Admin Password",
      subtitle: session?.user?.email || "admin@pos.com",
      badge: "Security & Access",
      icon: <KeyRound size={24} />
    },
    {
      id: "database",
      title: "Database Export",
      subtitle: "SQLite Hot Snapshot",
      badge: "Download pos.db",
      icon: <Database size={24} />
    },
    {
      id: "restore",
      title: "Database Restore",
      subtitle: "Import Backup File",
      badge: "Upload .db snapshot",
      icon: <UploadCloud size={24} />
    }
  ];

  const labelStyle = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "6px"
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "10px",
    fontSize: "13px",
    color: "#0f172a",
    background: "#f8fafc",
    boxSizing: "border-box"
  };

  return (
    <div className="page-layout">
      <Sidebar />
      <div className="page-main">
          <div className="page-header" style={{ marginBottom: "24px" }}>
            <div>
              <h1 className="page-title" style={{ fontSize: "24px" }}>Settings</h1>
              <p className="page-subtitle">
                Select any squircle tile below to manage business details, security, backups, and appearance
              </p>
            </div>

            {/* ── iOS-Style Dark Mode Toggle ── */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, opacity: 0.85 }}>
                {darkMode ? "Dark Mode" : "Light Mode"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Toggle dark mode"
                onClick={handleToggleDarkMode}
                className={`ios-switch ${darkMode ? "is-dark" : "is-light"}`}
              >
                <span className="ios-switch-thumb">
                  {darkMode ? <Moon size={14} /> : <Sun size={14} />}
                </span>
              </button>
            </div>
          </div>

          {status.text && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 16px",
                borderRadius: "12px",
                marginBottom: "20px",
                fontSize: "13px",
                fontWeight: 600,
                background: status.type === "success" ? "#eff6ff" : "#fef2f2",
                color: status.type === "success" ? "#1d4ed8" : "#dc2626",
                border: `1px solid ${status.type === "success" ? "#bfdbfe" : "#fecaca"}`
              }}
            >
              {status.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{status.text}</span>
            </div>
          )}

          {loading ? (
            <div style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
              Loading settings...
            </div>
          ) : (
            <div className="settings-squircle-grid">
              {tiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  className="settings-squircle"
                  onClick={() => setActiveTile(tile.id)}
                  style={{
                    position: "relative",
                    textAlign: "left",
                    background: "#ffffff",
                    border: "1px solid #dbeafe",
                    borderRadius: "26px",
                    padding: "24px",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minHeight: "225px",
                    boxShadow: "0 4px 18px rgba(37, 99, 235, 0.06)",
                    transition: "transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div
                      className={`tile-icon-box ${tile.alert ? "is-alert" : ""}`}
                      style={{
                        width: "52px",
                        height: "52px",
                        borderRadius: "18px",
                        background: tile.alert ? "#fef2f2" : "#eff6ff",
                        color: tile.alert ? "#dc2626" : "#2563eb",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      {tile.icon}
                    </div>
                    {tile.alert ? (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "24px",
                          height: "24px",
                          borderRadius: "50%",
                          background: "#dc2626",
                          color: "#fff",
                          fontSize: "13px",
                          fontWeight: 800
                        }}
                      >
                        !
                      </span>
                    ) : (
                      <ChevronRight size={18} color="#94a3b8" />
                    )}
                  </div>

                  <div style={{ marginTop: "18px" }}>
                    <div className="tile-title" style={{ fontSize: "16.5px", fontWeight: 700, color: "#0f172a" }}>
                      {tile.title}
                    </div>
                    <div
                      className="tile-sub"
                      style={{
                        fontSize: "13px",
                        color: tile.alert ? "#dc2626" : "#475569",
                        marginTop: "5px",
                        fontWeight: 500,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {tile.subtitle}
                    </div>
                  </div>

                  <div
                    className={`tile-pill ${tile.alert ? "is-alert" : ""}`}
                    style={{
                      marginTop: "14px",
                      display: "inline-block",
                      alignSelf: "flex-start",
                      padding: "5px 11px",
                      borderRadius: "999px",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      background: tile.alert ? "#fef2f2" : "#eff6ff",
                      color: tile.alert ? "#dc2626" : "#2563eb"
                    }}
                  >
                    {tile.badge}
                  </div>
                </button>
              ))}
            </div>
          )}

        {/* ── Settings Detail Popup Modal ── */}
        {activeTile && (
          <div
            onClick={() => setActiveTile(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.55)",
              backdropFilter: "blur(5px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: "20px"
            }}
          >
            <div
              className="settings-modal-card"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "460px",
                background: "#ffffff",
                borderRadius: "24px",
                border: "1px solid #dbeafe",
                boxShadow: "0 24px 60px rgba(15, 23, 42, 0.25)",
                overflow: "hidden"
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "18px 22px",
                  borderBottom: "1px solid #e2e8f0"
                }}
              >
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>
                  {tiles.find((t) => t.id === activeTile)?.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTile(null)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#64748b",
                    cursor: "pointer",
                    display: "flex",
                    padding: "4px"
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={activeTile === "restore" ? handleRestoreDb : handleSave} style={{ padding: "22px" }}>
                {modalError && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      marginBottom: "14px",
                      fontSize: "12.5px",
                      fontWeight: 600,
                      background: "#fef2f2",
                      color: "#dc2626",
                      border: "1px solid #fecaca"
                    }}
                  >
                    <AlertCircle size={15} />
                    <span>{modalError}</span>
                  </div>
                )}

                {activeTile === "business" && (
                  <div style={{ display: "grid", gap: "12px" }}>
                    <div>
                      <label style={labelStyle}>Company / Shop Name</label>
                      <input style={inputStyle} value={form.companyName} onChange={(e) => handleChange("companyName", e.target.value)} placeholder="Apex Retail & Supplies LLC" />
                    </div>
                    <div>
                      <label style={labelStyle}>Business Address</label>
                      <input style={inputStyle} value={form.address} onChange={(e) => handleChange("address", e.target.value)} placeholder="123 Commerce Street, Business Bay" />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                      <div>
                        <label style={labelStyle}>Phone Number</label>
                        <input style={inputStyle} value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} placeholder="+971 50 000 0000" />
                      </div>
                      <div>
                        <label style={labelStyle}>TRN</label>
                        <input style={inputStyle} value={form.trn} onChange={(e) => handleChange("trn", e.target.value)} placeholder="100000000000001" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTile === "vat" && (
                  <div>
                    <label style={labelStyle}>Default VAT Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      style={inputStyle}
                      value={form.vatRate}
                      onChange={(e) => handleChange("vatRate", e.target.value)}
                    />
                    <p style={{ margin: "10px 0 0", fontSize: "12px", color: "#64748b" }}>
                      Applied as the default VAT rate for newly created products and tax summaries.
                    </p>
                  </div>
                )}

                {activeTile === "onedrive" && (
                  <div>
                    <label style={labelStyle}>OneDrive / Sync Folder Path</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        style={inputStyle}
                        value={form.onedrivePath}
                        onChange={(e) => handleChange("onedrivePath", e.target.value)}
                        placeholder="C:\Users\...\OneDrive\POS-Backups"
                      />
                      {window.electronAPI?.selectFolder && (
                        <button
                          type="button"
                          onClick={handleBrowseFolder}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "0 14px",
                            background: "#eff6ff",
                            color: "#2563eb",
                            border: "1px solid #bfdbfe",
                            borderRadius: "10px",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            whiteSpace: "nowrap"
                          }}
                        >
                          <FolderOpen size={14} /> Browse
                        </button>
                      )}
                    </div>
                    <p style={{ margin: "10px 0 0", fontSize: "12px", color: "#64748b" }}>
                      Excel workbooks and PDF sales reports dual-write to this folder automatically.
                    </p>
                  </div>
                )}

                {activeTile === "schedule" && (
                  <div style={{ display: "grid", gap: "14px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={form.autoBackupEnabled}
                        onChange={(e) => handleChange("autoBackupEnabled", e.target.checked)}
                      />
                      Enable Scheduled Automatic Backups
                    </label>
                    <div>
                      <label style={labelStyle}>Backup Frequency</label>
                      <select
                        style={inputStyle}
                        value={form.autoBackupFrequency}
                        onChange={(e) => handleChange("autoBackupFrequency", e.target.value)}
                        disabled={!form.autoBackupEnabled}
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeTile === "appearance" && (
                  <div style={{ display: "grid", gap: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: 700 }}>Dark Mode</div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>Switch between Light Blue and Dark Slate</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={darkMode}
                        onClick={handleToggleDarkMode}
                        className={`ios-switch ${darkMode ? "is-dark" : "is-light"}`}
                      >
                        <span className="ios-switch-thumb">
                          {darkMode ? <Moon size={14} /> : <Sun size={14} />}
                        </span>
                      </button>
                    </div>
                    <div>
                      <label style={labelStyle}>Sidebar Clock Format</label>
                      <select
                        style={inputStyle}
                        value={is24Hour ? "24" : "12"}
                        onChange={(e) => setIs24Hour(e.target.value === "24")}
                      >
                        <option value="12">12-Hour (AM / PM)</option>
                        <option value="24">24-Hour (Military)</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeTile === "password" && (
                  <div style={{ display: "grid", gap: "12px" }}>
                    <div>
                      <label style={labelStyle}>Current Password</label>
                      <input
                        type="password"
                        style={inputStyle}
                        value={pwForm.currentPassword}
                        onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                        placeholder="Enter current password"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>New Password (min 6 chars)</label>
                      <input
                        type="password"
                        style={inputStyle}
                        value={pwForm.newPassword}
                        onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                        placeholder="Enter new password"
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Confirm New Password</label>
                      <input
                        type="password"
                        style={inputStyle}
                        value={pwForm.confirmPassword}
                        onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                        placeholder="Re-enter new password"
                      />
                    </div>
                  </div>
                )}

                {activeTile === "database" && (
                  <div>
                    <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b", lineHeight: 1.5 }}>
                      Download a consistent hot snapshot of your SQLite database (<code>pos.db</code>) for safekeeping or migration.
                    </p>
                    <button
                      type="button"
                      onClick={handleExportDb}
                      disabled={exporting}
                      style={{
                        width: "100%",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        padding: "11px 16px",
                        background: "#2563eb",
                        color: "#fff",
                        border: "none",
                        borderRadius: "10px",
                        fontWeight: 600,
                        fontSize: "13px",
                        cursor: exporting ? "wait" : "pointer"
                      }}
                    >
                      <Download size={15} />
                      {exporting ? "Exporting..." : "Download SQLite Backup (.db)"}
                    </button>
                  </div>
                )}

                {activeTile === "restore" && (
                  <div style={{ display: "grid", gap: "14px" }}>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b", lineHeight: 1.5 }}>
                      Select a previously exported <code>.db</code> snapshot to overwrite the current database. The integrity of the SQLite file is checked before restoring.
                    </p>
                    <div>
                      <label style={labelStyle}>SQLite Backup File (.db)</label>
                      <input
                        type="file"
                        accept=".db,.sqlite,.sqlite3"
                        onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                        style={{ ...inputStyle, padding: "8px" }}
                      />
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                      <button
                        type="button"
                        onClick={() => setActiveTile(null)}
                        style={{
                          padding: "9px 16px",
                          borderRadius: "10px",
                          border: "1px solid #cbd5e1",
                          background: "transparent",
                          color: "#64748b",
                          fontWeight: 600,
                          fontSize: "13px",
                          cursor: "pointer"
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={restoring || !restoreFile}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          padding: "9px 18px",
                          borderRadius: "10px",
                          border: "none",
                          background: restoreFile ? "#2563eb" : "#94a3b8",
                          color: "#fff",
                          fontWeight: 600,
                          fontSize: "13px",
                          cursor: restoring || !restoreFile ? "not-allowed" : "pointer"
                        }}
                      >
                        <UploadCloud size={15} />
                        {restoring ? "Restoring..." : "Restore Database"}
                      </button>
                    </div>
                  </div>
                )}

                {activeTile !== "database" && activeTile !== "restore" && (
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "22px" }}>
                    <button
                      type="button"
                      onClick={() => setActiveTile(null)}
                      style={{
                        padding: "9px 16px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        background: "transparent",
                        color: "#64748b",
                        fontWeight: 600,
                        fontSize: "13px",
                        cursor: "pointer"
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        padding: "9px 18px",
                        borderRadius: "10px",
                        border: "none",
                        background: "#2563eb",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: "13px",
                        cursor: saving ? "wait" : "pointer"
                      }}
                    >
                      <Save size={15} />
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
