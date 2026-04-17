const base = "http://localhost:3001";

async function parse(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return txt; }
}

(async () => {
  let r = await fetch(base + "/api/auth/aadhaar/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "222222222222" }),
  });
  console.log("send otp", r.status);

  r = await fetch(base + "/api/auth/aadhaar/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "222222222222", otp: "123456" }),
  });
  const auth = await parse(r);
  console.log("verify", r.status, auth.user?.id, auth.user?.role);

  const token = auth.token;
  const userId = auth.user?.id;

  r = await fetch(base + `/api/patients/${userId}/consults`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const byUserId = await parse(r);
  console.log("consults by userId", r.status, Array.isArray(byUserId), byUserId?.length ?? byUserId);

  r = await fetch(base + `/api/patients/not-a-patient-id/consults`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const byWrongId = await parse(r);
  console.log("consults by wrong id", r.status, Array.isArray(byWrongId), byWrongId?.length ?? byWrongId);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
