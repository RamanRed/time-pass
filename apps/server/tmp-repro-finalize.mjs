const base = "http://localhost:3001";

async function json(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { raw: txt }; }
}

(async () => {
  let r = await fetch(base + "/api/auth/aadhaar/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111" }),
  });
  console.log("send otp", r.status);

  r = await fetch(base + "/api/auth/aadhaar/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111", otp: "123456" }),
  });
  const auth = await json(r);
  console.log("verify otp", r.status, !!auth.token);
  const token = auth.token;

  r = await fetch(base + "/api/patients", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const patients = await json(r);
  if (!Array.isArray(patients) || !patients.length) {
    console.log("no patients to test", patients);
    process.exit(1);
  }

  const patientId = patients[0].id;
  console.log("using patient", patientId);

  r = await fetch(base + "/api/consults", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ patientId, transcript: "Patient with recurring headache" }),
  });
  const consult = await json(r);
  console.log("create consult", r.status, consult.id);

  r = await fetch(base + `/api/consults/${consult.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      transcript: "Patient with recurring headache and mild fever",
      soapSubjective: "Headache for 2 days",
      soapObjective: "Vitals stable",
      soapAssessment: "Likely viral fever",
      soapPlan: "Hydration and rest",
      icdCodes: [{ code: "R51", description: "Headache" }],
      patientSummary: "Likely viral illness with headache",
      finalized: true,
    }),
  });
  const finalize = await json(r);
  console.log("finalize consult", r.status, finalize);
})();
