import { useEffect, useState, useCallback } from "react";
import { BrowserProvider, Contract, isAddress } from "ethers";
import { CONTRACT_ADDRESS, REQUIRED_CHAIN_ID, ABI } from "./contract";

const fmt = (ts) => new Date(Number(ts) * 1000).toLocaleString();
const short = (a) => a.slice(0, 6) + "..." + a.slice(-4);

function errText(e) {
  return (
    e?.reason ||
    e?.revert?.args?.[0] ||
    e?.shortMessage ||
    e?.info?.error?.message ||
    e?.message ||
    "Something went wrong"
  );
}

export default function App() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [role, setRole] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  // Runs a transaction, waits for it, shows a message.
  const run = useCallback(async (label, fn) => {
    setBusy(true);
    setMsg({ type: "info", text: label + " - confirm in MetaMask..." });
    try {
      const tx = await fn();
      setMsg({ type: "info", text: "Transaction sent, waiting for the block..." });
      await tx.wait();
      setMsg({ type: "ok", text: label + " - done" });
      return true;
    } catch (e) {
      setMsg({ type: "err", text: errText(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  async function connect() {
    try {
      if (!window.ethereum) {
        setMsg({ type: "err", text: "MetaMask not found. Install the extension first." });
        return;
      }
      const provider = new BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const addr = await signer.getAddress();
      const net = await provider.getNetwork();
      setChainId(Number(net.chainId));

      const code = await provider.getCode(CONTRACT_ADDRESS);
      if (code === "0x") {
        setMsg({
          type: "err",
          text:
            "No contract at " +
            CONTRACT_ADDRESS +
            " on this network. Check that Ganache is running, MetaMask is on 'Ganache Local', and the address in src/contract.js is correct.",
        });
        return;
      }

      const c = new Contract(CONTRACT_ADDRESS, ABI, signer);
      const admin = await c.admin();
      let r = "patient";
      let d = null;
      if (admin.toLowerCase() === addr.toLowerCase()) {
        r = "admin";
      } else {
        const info = await c.doctors(addr);
        if (info.verified) {
          r = "doctor";
          d = { name: info.name, hospital: info.hospital, specialty: info.specialty };
        }
      }
      setAccount(addr);
      setContract(c);
      setDoctor(d);
      setRole(r);
      setMsg(null);
    } catch (e) {
      setMsg({ type: "err", text: errText(e) });
    }
  }

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on?.("accountsChanged", () => window.location.reload());
      window.ethereum.on?.("chainChanged", () => window.location.reload());
    }
  }, []);

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">+</span> HealthChain
          <small>Patient-controlled medical records on blockchain</small>
        </div>
        {account && (
          <div className="who">
            <span className={"badge " + role}>{role}</span>
            <span className="addr">{short(account)}</span>
            {chainId !== REQUIRED_CHAIN_ID && (
              <span className="badge warn">wrong network ({chainId})</span>
            )}
          </div>
        )}
      </header>

      {msg && <div className={"msg " + msg.type}>{msg.text}</div>}

      {!account && (
        <div className="card center">
          <h2>Welcome to HealthChain</h2>
          <p>
            Connect your MetaMask wallet. The site will detect automatically if you are the
            Admin, a verified Doctor or a Patient.
          </p>
          <button className="primary" onClick={connect}>
            Connect MetaMask
          </button>
        </div>
      )}

      {account && role === "admin" && <Admin contract={contract} run={run} busy={busy} />}
      {account && role === "doctor" && (
        <DoctorView contract={contract} run={run} busy={busy} doctor={doctor} setMsg={setMsg} />
      )}
      {account && role === "patient" && (
        <PatientView contract={contract} account={account} run={run} busy={busy} />
      )}

      <footer>
        React + Ethers.js + Solidity + MetaMask + Ganache &middot; demo with dummy data only
      </footer>
    </div>
  );
}

/* ----------------------------- ADMIN ----------------------------- */
function Admin({ contract, run, busy }) {
  const [f, setF] = useState({ addr: "", name: "", hospital: "", specialty: "" });
  const [checkAddr, setCheckAddr] = useState("");
  const [checked, setChecked] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function add() {
    if (!isAddress(f.addr)) return alert("Enter a valid doctor wallet address");
    if (!f.name || !f.hospital || !f.specialty) return alert("Fill all fields");
    const ok = await run("Add doctor", () =>
      contract.addDoctor(f.addr, f.name, f.hospital, f.specialty)
    );
    if (ok) setF({ addr: "", name: "", hospital: "", specialty: "" });
  }

  async function check() {
    if (!isAddress(checkAddr)) return alert("Enter a valid address");
    const d = await contract.doctors(checkAddr);
    setChecked({ name: d.name, hospital: d.hospital, specialty: d.specialty, verified: d.verified });
  }

  return (
    <div className="grid">
      <div className="card">
        <h2>Verify a doctor</h2>
        <p className="hint">Only the admin can add doctors. Doctors are copied from MetaMask.</p>
        <label>Doctor wallet address</label>
        <input value={f.addr} onChange={set("addr")} placeholder="0x..." />
        <label>Name</label>
        <input value={f.name} onChange={set("name")} placeholder="Dr Ali" />
        <label>Hospital</label>
        <input value={f.hospital} onChange={set("hospital")} placeholder="Agha Khan Hospital" />
        <label>Specialty</label>
        <input value={f.specialty} onChange={set("specialty")} placeholder="Cardiologist" />
        <button className="primary" disabled={busy} onClick={add}>
          Add doctor
        </button>
      </div>

      <div className="card">
        <h2>Check a doctor</h2>
        <label>Doctor wallet address</label>
        <input value={checkAddr} onChange={(e) => setCheckAddr(e.target.value)} placeholder="0x..." />
        <button onClick={check}>Check</button>
        {checked && (
          <div className="result">
            {checked.verified ? (
              <>
                <b className="okc">Verified</b>
                <div>{checked.name}</div>
                <div>
                  {checked.hospital} &middot; {checked.specialty}
                </div>
              </>
            ) : (
              <b className="errc">Not a verified doctor</b>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- DOCTOR ----------------------------- */
function DoctorView({ contract, run, busy, doctor, setMsg }) {
  const [code, setCode] = useState("");
  const [canWrite, setCanWrite] = useState(true);
  const [patient, setPatient] = useState("");
  const [info, setInfo] = useState(null);
  const [records, setRecords] = useState(null);
  const [disease, setDisease] = useState("");
  const [medicine, setMedicine] = useState("");

  async function request() {
    if (!code.startsWith("0x") || code.length !== 66) return alert("Health Code must be 0x + 64 characters");
    await run("Request access", () => contract.requestAccess(code, canWrite));
  }

  async function view() {
    if (!isAddress(patient)) return alert("Enter the patient's wallet address");
    try {
      const [name, blood, allergies] = await contract.getPatientInfo(patient);
      const recs = await contract.getRecords(patient);
      setInfo({ name, blood, allergies });
      setRecords([...recs].reverse());
      setMsg(null);
    } catch (e) {
      setInfo(null);
      setRecords(null);
      setMsg({
        type: "err",
        text:
          errText(e).includes("No access") || errText(e).includes("revert")
            ? "No access. The patient has not approved yet, or the time has expired."
            : errText(e),
      });
    }
  }

  async function save() {
    if (!isAddress(patient)) return alert("Enter the patient's wallet address");
    if (!disease || !medicine) return alert("Enter diagnosis and medicine");
    const ok = await run("Save record", () => contract.addRecord(patient, disease, medicine));
    if (ok) {
      setDisease("");
      setMedicine("");
      view();
    }
  }

  return (
    <>
      <div className="card profile">
        <h2>{doctor.name}</h2>
        <div>
          {doctor.hospital} &middot; {doctor.specialty}
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>1. Ask patient for access</h2>
          <p className="hint">The patient gives you their Health Code. They then approve it from their own dashboard.</p>
          <label>Patient Health Code</label>
          <input value={code} onChange={(e) => setCode(e.target.value.trim())} placeholder="0x..." />
          <label className="row">
            <input type="checkbox" checked={canWrite} onChange={(e) => setCanWrite(e.target.checked)} />
            Also ask permission to write a new record
          </label>
          <button className="primary" disabled={busy} onClick={request}>
            Send request
          </button>
        </div>

        <div className="card">
          <h2>2. Open patient file</h2>
          <label>Patient wallet address</label>
          <input value={patient} onChange={(e) => setPatient(e.target.value.trim())} placeholder="0x..." />
          <button onClick={view}>View history</button>
        </div>
      </div>

      {info && (
        <div className="card">
          {info.allergies && info.allergies.toLowerCase() !== "none" && (
            <div className="alert">ALLERGY: {info.allergies}</div>
          )}
          <h2>{info.name}</h2>
          <div className="chips">
            <span className="chip">Blood group: {info.blood}</span>
            <span className="chip">Allergies: {info.allergies}</span>
          </div>

          <h3>Medical timeline</h3>
          <Timeline records={records} />

          <h3>Add new record</h3>
          <p className="hint">Needs write access approved by the patient.</p>
          <label>Diagnosis / disease</label>
          <input value={disease} onChange={(e) => setDisease(e.target.value)} placeholder="Flu" />
          <label>Medicine / prescription</label>
          <input value={medicine} onChange={(e) => setMedicine(e.target.value)} placeholder="Panadol" />
          <button className="primary" disabled={busy} onClick={save}>
            Save to blockchain
          </button>
        </div>
      )}
    </>
  );
}

/* ----------------------------- PATIENT ----------------------------- */
function PatientView({ contract, account, run, busy }) {
  const [loaded, setLoaded] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [code, setCode] = useState("");
  const [info, setInfo] = useState(null);
  const [records, setRecords] = useState([]);
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [minutes, setMinutes] = useState(60);
  const [f, setF] = useState({ name: "", blood: "", allergies: "" });

  const load = useCallback(async () => {
    try {
      const c = await contract.getMyCode();
      const [name, blood, allergies] = await contract.getPatientInfo(account);
      setCode(c);
      setInfo({ name, blood, allergies });
      setRecords([...(await contract.getRecords(account))].reverse());
      setRequests([...(await contract.getMyRequests())]);
      setLogs([...(await contract.getMyLogs())].reverse());
      setRegistered(true);
    } catch {
      setRegistered(false);
    }
    setLoaded(true);
  }, [contract, account]);

  useEffect(() => {
    load();
  }, [load]);

  async function register() {
    if (!f.name || !f.blood) return alert("Enter name and blood group");
    const ok = await run("Register", () =>
      contract.registerPatient(f.name, f.blood, f.allergies || "None")
    );
    if (ok) load();
  }

  async function approve(i) {
    const ok = await run("Approve access", () => contract.approveAccess(i, minutes));
    if (ok) load();
  }

  async function revoke(i) {
    const ok = await run("Revoke access", () => contract.revokeAccess(i));
    if (ok) load();
  }

  if (!loaded) return <div className="card center">Loading...</div>;

  if (!registered) {
    return (
      <div className="card">
        <h2>Create your patient profile</h2>
        <p className="hint">You get a unique Health Code that you can share with your doctor.</p>
        <label>Full name</label>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Hadi" />
        <label>Blood group</label>
        <input value={f.blood} onChange={(e) => setF({ ...f, blood: e.target.value })} placeholder="B+" />
        <label>Allergies</label>
        <input value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} placeholder="Penicillin or None" />
        <button className="primary" disabled={busy} onClick={register}>
          Register
        </button>
      </div>
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const status = (r) => {
    if (r.approved && Number(r.expiry) > now) return "active";
    if (r.approved) return "expired";
    return "pending";
  };

  return (
    <>
      {info.allergies && info.allergies.toLowerCase() !== "none" && (
        <div className="alert">ALLERGY: {info.allergies}</div>
      )}

      <div className="grid">
        <div className="card">
          <h2>{info.name}</h2>
          <div className="chips">
            <span className="chip">Blood group: {info.blood}</span>
            <span className="chip">Allergies: {info.allergies}</span>
          </div>
          <label>Your wallet address (give to doctor)</label>
          <div className="mono copy" onClick={() => navigator.clipboard?.writeText(account)}>
            {account}
          </div>
          <label>Your Health Code (give to doctor)</label>
          <div className="mono copy" onClick={() => navigator.clipboard?.writeText(code)}>
            {code}
          </div>
          <small className="hint">Click a value to copy it.</small>
        </div>

        <div className="card">
          <h2>Access requests</h2>
          <label>Approve for how many minutes?</label>
          <input
            type="number"
            min="1"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value) || 1)}
          />
          {requests.length === 0 && <p className="hint">No requests yet.</p>}
          {requests.map((r, i) => {
            const s = status(r);
            return (
              <div className="req" key={i}>
                <div>
                  <div className="mono">{short(r.doctor)}</div>
                  <small>{r.canWrite ? "read + write" : "read only"}</small>
                </div>
                <span className={"badge " + s}>{s}</span>
                <div className="btns">
                  {s !== "active" && (
                    <button className="primary" disabled={busy} onClick={() => approve(i)}>
                      Approve
                    </button>
                  )}
                  {s === "active" && (
                    <button className="danger" disabled={busy} onClick={() => revoke(i)}>
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>My medical timeline</h2>
        <Timeline records={records} />
      </div>

      <div className="card">
        <h2>Access log</h2>
        {logs.length === 0 && <p className="hint">Nothing yet.</p>}
        {logs.map((l, i) => (
          <div className="logline" key={i}>
            <span>{fmt(l.timestamp)}</span>
            <span className="mono">{short(l.doctor)}</span>
            <b>{l.action}</b>
          </div>
        ))}
      </div>
    </>
  );
}

/* ----------------------------- SHARED ----------------------------- */
function Timeline({ records }) {
  if (!records || records.length === 0) return <p className="hint">No records yet.</p>;
  return (
    <div className="timeline">
      {records.map((r, i) => (
        <div className="tl" key={i}>
          <div className="dot" />
          <div className="tlbody">
            <div className="tltime">{fmt(r.timestamp)}</div>
            <div className="tltitle">{r.disease}</div>
            <div>Medicine: {r.medicine}</div>
            <div className="tlmeta">
              {r.doctorName} &middot; {r.specialty} &middot; {r.hospital}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
