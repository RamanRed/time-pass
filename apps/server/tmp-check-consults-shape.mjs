const base = "http://localhost:3001";

async function parse(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return txt; }
}

(async () => {
  let r = await fetch(base + "/api/auth/aadhaar/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111" }),
  });

  r = await fetch(base + "/api/auth/aadhaar/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111", otp: "123456" }),
  });
  const auth = await parse(r);
  const token = auth.token;

  r = await fetch(base + "/api/consults", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const doctorConsults = await parse(r);
  const firstDoctor = Array.isArray(doctorConsults) ? doctorConsults[0] : null;
  console.log("doctor consults", r.status, Array.isArray(firstDoctor?.icdCodes), firstDoctor?.icdCodes);

  r = await fetch(base + "/api/patients", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const patients = await parse(r);
  const patientId = Array.isArray(patients) && patients[0]?.id;

  r = await fetch(base + `/api/patients/${patientId}/consults`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const patientConsults = await parse(r);
  const firstPatientConsult = Array.isArray(patientConsults) ? patientConsults[0] : null;
  console.log("patient consults", r.status, Array.isArray(firstPatientConsult?.icdCodes), firstPatientConsult?.icdCodes);
})();
