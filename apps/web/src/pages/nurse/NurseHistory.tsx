import { useNurseHistory } from "@/hooks/useNurseHistory";
import { getAge } from "@/lib/utils";

const statusColors: Record<string, string> = {
  WAITING: "bg-amber-100 text-amber-700",
  IN_CONSULT: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  EMERGENCY: "bg-red-100 text-red-700",
};

export default function NurseHistory() {
  const { patients, loading, error } = useNurseHistory();

  if (loading) {
    return <div className="p-6 text-muted-foreground">Loading history...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Patient Registration History</h1>

      {patients.length === 0 ? (
        <p className="text-muted-foreground">No patients registered yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Patient Name</th>
                <th className="px-4 py-3 font-medium">Age</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Registered</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{getAge(p.dob)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusColors[p.status] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {p.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
